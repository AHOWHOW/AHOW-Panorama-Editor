/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { LibraryItem, HotspotType, Scene } from '../types';
import { extractYoutubeId } from './HotspotEditor';
import {
  X,
  StickyNote,
  Info,
  Youtube,
  Navigation,
  Plus,
  Pencil,
  Trash,
  Save,
  Search,
  ChevronLeft,
  ChevronRight,
  Library,
  MousePointerClick,
  AlertTriangle,
  Download,
  Upload,
} from 'lucide-react';

interface ContentLibraryProps {
  items: LibraryItem[];
  scenes: Scene[];
  /** 'manage' = full CRUD manager; 'pick' = selection mode returning the chosen item */
  mode: 'manage' | 'pick';
  /** Initial type tab to show (pick mode usually locks to hotspot type being edited) */
  initialType?: HotspotType;
  onClose: () => void;
  onPick?: (item: LibraryItem) => void;
  onSaveItem: (item: LibraryItem) => void;
  onDeleteItem: (id: string) => void;
  onBatchSaveItems?: (items: LibraryItem[]) => void;
}

const PAGE_SIZE = 5;

const TYPE_META: Record<HotspotType, { label: string; icon: React.ReactNode; accent: string }> = {
  note: { label: '純文字', icon: <StickyNote size={13} />, accent: 'text-amber-400' },
  card: { label: '資訊卡', icon: <Info size={13} />, accent: 'text-indigo-400' },
  youtube: { label: '影片', icon: <Youtube size={13} />, accent: 'text-red-400' },
  link: { label: '傳送門', icon: <Navigation size={13} className="rotate-45" />, accent: 'text-emerald-400' },
};

interface ItemFormState {
  id?: string;
  type: HotspotType;
  category: string;
  title: string;
  content: string;
  imageUrl: string;
  youtubeUrl: string;
  targetSceneId: string;
}

export default function ContentLibrary({
  items,
  scenes,
  mode,
  initialType,
  onClose,
  onPick,
  onSaveItem,
  onDeleteItem,
  onBatchSaveItems,
}: ContentLibraryProps) {
  const [activeType, setActiveType] = useState<HotspotType>(initialType || 'note');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<ItemFormState | null>(null);
  const [formError, setFormError] = useState('');

  // Categories available under the current type tab
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.filter((i) => i.type === activeType).forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set).sort();
  }, [items, activeType]);

  // Filtered + paged list
  const filtered = useMemo(() => {
    return items
      .filter((i) => i.type === activeType)
      .filter((i) => (categoryFilter ? i.category === categoryFilter : true))
      .filter((i) =>
        keyword.trim()
          ? (i.title + i.content + i.category).toLowerCase().includes(keyword.trim().toLowerCase())
          : true
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [items, activeType, categoryFilter, keyword]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const switchType = (t: HotspotType) => {
    setActiveType(t);
    setCategoryFilter('');
    setPage(1);
    setForm(null);
    setFormError('');
  };

  const openCreateForm = () => {
    setFormError('');
    setForm({
      type: activeType,
      category: categoryFilter || '',
      title: '',
      content: '',
      imageUrl: '',
      youtubeUrl: '',
      targetSceneId: '',
    });
  };

  const openEditForm = (item: LibraryItem) => {
    setFormError('');
    setForm({
      id: item.id,
      type: item.type,
      category: item.category,
      title: item.title,
      content: item.content,
      imageUrl: item.imageUrl || '',
      youtubeUrl: item.youtubeId ? `https://www.youtube.com/watch?v=${item.youtubeId}` : '',
      targetSceneId: item.targetSceneId || '',
    });
  };

  const handleFormSave = () => {
    if (!form) return;
    if (!form.title.trim()) {
      setFormError('請輸入項目標題');
      return;
    }
    let youtubeId: string | undefined;
    if (form.type === 'youtube') {
      youtubeId = extractYoutubeId(form.youtubeUrl) || undefined;
      if (!youtubeId) {
        setFormError('無法辨識 YouTube 連結，請提供標準網址');
        return;
      }
    }
    if (form.type === 'link' && !form.targetSceneId) {
      setFormError('請選擇傳送目標場景');
      return;
    }

    onSaveItem({
      id: form.id || `lib_${Date.now()}`,
      type: form.type,
      category: form.category.trim(),
      title: form.title.trim(),
      content: form.content.trim(),
      imageUrl: form.type === 'card' ? form.imageUrl.trim() || undefined : undefined,
      youtubeId: form.type === 'youtube' ? youtubeId : undefined,
      targetSceneId: form.type === 'link' ? form.targetSceneId : undefined,
      updatedAt: Date.now(),
    });
    setForm(null);
    setFormError('');
  };

  const handleDelete = (item: LibraryItem) => {
    if (window.confirm(`確定刪除資料庫項目「${item.title}」嗎？\n所有引用此項目的標註將回退為各自的本地內容。`)) {
      onDeleteItem(item.id);
    }
  };

  const handleDownloadTemplate = () => {
    // WHY: 提供結構正確的內建 JSON 範例，供使用者下載後填寫批次匯入
    const templateData = [
      {
        type: 'note',
        category: '導覽說明',
        title: '大廳迎賓說明範例',
        content: '歡迎光臨虛擬展間！此內容為批次匯入之純文字範例項目。'
      },
      {
        type: 'card',
        category: '展品介紹',
        title: '藝術品畫作範例',
        content: '這是一幅極具美學價值的山水水墨畫作。',
        imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop'
      },
      {
        type: 'youtube',
        category: '影音宣導',
        title: '介紹影片範例',
        content: '請觀看此處的 YouTube 介紹影音。',
        youtubeId: 'dQw4w9WgXcQ'
      },
      {
        type: 'link',
        category: '路徑指引',
        title: '傳送門範本',
        content: '傳送至其他場景。請在匯入後或編輯器內自行指定 targetSceneId',
        targetSceneId: ''
      }
    ];

    const dataStr = JSON.stringify(templateData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'content_library_import_template.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 150);
  };

  const handleBatchImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    // WHY: 批次匯入採用「All-or-Nothing（全有或全無）」原子校驗。若有任何一筆格式錯誤或隨機無效資料，則立即退回整份檔案，避免垃圾資料污染資料庫。
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          alert('匯入失敗：JSON 必須是包含項目且不為空的陣列格式！');
          return;
        }

        const validItems: LibraryItem[] = [];
        const errors: string[] = [];

        parsed.forEach((item: any, index: number) => {
          const itemNum = index + 1;
          if (!item || typeof item !== 'object') {
            errors.push(`第 ${itemNum} 筆：項目必須是物件格式`);
            return;
          }
          if (!item.type) {
            errors.push(`第 ${itemNum} 筆：缺少標註類型 (type)`);
            return;
          }
          const validTypes = ['note', 'card', 'youtube', 'link'];
          if (!validTypes.includes(item.type)) {
            errors.push(`第 ${itemNum} 筆：不支援的標註類型 "${item.type}"`);
            return;
          }
          if (!item.title || !item.title.trim()) {
            errors.push(`第 ${itemNum} 筆：缺少項目標題 (title)`);
            return;
          }

          validItems.push({
            id: item.id || `lib_imported_${Date.now()}_${index}_${Math.floor(Math.random() * 1000)}`,
            type: item.type,
            category: (item.category || '').trim(),
            title: item.title.trim(),
            content: (item.content || '').trim(),
            imageUrl: item.type === 'card' ? (item.imageUrl || '').trim() || undefined : undefined,
            youtubeId: item.type === 'youtube' ? (item.youtubeId || '').trim() || undefined : undefined,
            targetSceneId: item.type === 'link' ? (item.targetSceneId || '').trim() || undefined : undefined,
            updatedAt: Date.now(),
          });
        });

        if (errors.length > 0) {
          alert(`匯入失敗：檔案內含有不符合格式的項目，已終止匯入以保障資料庫整潔。\n\n錯誤清單：\n${errors.slice(0, 5).join('\n')}${errors.length > 5 ? `\n...以及其他 ${errors.length - 5} 筆錯誤` : ''}`);
          return;
        }

        if (onBatchSaveItems) {
          onBatchSaveItems(validItems);
        } else {
          validItems.forEach((item) => {
            onSaveItem(item);
          });
        }

        alert(`成功匯入 ${validItems.length} 筆項目！`);
        setPage(1);
      } catch (err) {
        alert('解析檔案失敗：此檔案毀損、非合法 JSON 格式或不符合資料庫要求。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const sceneName = (id?: string) => scenes.find((s) => s.id === id)?.name || '（未指定）';

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
    >
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Library size={16} />
            </span>
            <div>
              <h3 className="text-white font-bold text-sm">
                {mode === 'pick' ? '從內容資料庫選取' : '內容資料庫管理 (Content Library)'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {mode === 'pick'
                  ? '點選任一項目即可引用至目前標註；資料庫更新後所有引用同步生效'
                  : '集中維護文字 / 圖卡 / 影片 / 傳送門內容，供所有場景標註引用'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Type Tabs */}
        <div className="flex items-center gap-1.5 px-4 pt-3 shrink-0">
          {(Object.keys(TYPE_META) as HotspotType[]).map((t) => {
            const count = items.filter((i) => i.type === t).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => switchType(t)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-[11px] font-bold border border-b-0 transition-all cursor-pointer ${
                  activeType === t
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-900 border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                <span className={TYPE_META[t].accent}>{TYPE_META[t].icon}</span>
                <span>{TYPE_META[t].label}</span>
                <span className="text-[9px] font-mono bg-slate-800 px-1.5 py-0.5 rounded-full text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="bg-slate-950 border-t border-slate-700 flex-1 overflow-y-auto p-4 space-y-3">
          {/* Filter row */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-2.5 top-2 text-slate-500" size={13} />
              <input
                type="text"
                value={keyword}
                onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
                placeholder="搜尋標題 / 內容 / 分類..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="">全部分類</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer border border-slate-700/60"
              title="下載資料庫批次匯入 JSON 範例範本"
            >
              <Download size={13} />
              <span>下載範例檔</span>
            </button>
            <label className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer border border-slate-700/60">
              <Upload size={13} />
              <span>批次匯入</span>
              <input
                type="file"
                accept=".json"
                onChange={handleBatchImport}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={openCreateForm}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus size={13} />
              <span>新增項目</span>
            </button>
          </div>

          {/* Inline Item Form (create / edit) */}
          {form && (
            <div className="bg-slate-900 border border-blue-500/40 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-blue-400">
                {form.id ? '✏️ 編輯資料庫項目' : '➕ 新增資料庫項目'}（{TYPE_META[form.type].label}）
              </h4>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">標題 *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">分類（可自訂，用於篩選）</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="例如: 導覽說明 / 設備介紹..."
                    list="library-categories"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                  <datalist id="library-categories">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              {(form.type === 'note' || form.type === 'card') && (
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">內容說明</label>
                  <textarea
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              )}

              {form.type === 'card' && (
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">圖片 URL</label>
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {form.type === 'youtube' && (
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">YouTube 連結 *</label>
                  <input
                    type="text"
                    value={form.youtubeUrl}
                    onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {form.type === 'link' && (
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">傳送目標場景 *</label>
                  <select
                    value={form.targetSceneId}
                    onChange={(e) => setForm({ ...form, targetSceneId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="">-- 請選擇目標場景 --</option>
                    {scenes.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {formError && (
                <div className="flex items-center gap-1.5 bg-red-950/30 border border-red-500/20 text-red-400 px-3 py-2 rounded-lg text-[11px] font-medium">
                  <AlertTriangle size={13} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setForm(null); setFormError(''); }}
                  className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs font-semibold border border-slate-800 transition-colors cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleFormSave}
                  className="flex items-center gap-1 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Save size={12} />
                  <span>儲存項目</span>
                </button>
              </div>
            </div>
          )}

          {/* Item list */}
          {pageItems.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              <Library size={26} className="mx-auto mb-2 text-slate-700" />
              此分類下尚無「{TYPE_META[activeType].label}」項目，點選「新增項目」開始建立共用內容。
            </div>
          ) : (
            <div className="space-y-2">
              {pageItems.map((item) => (
                <div
                  key={item.id}
                  className={`group flex items-start gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3 transition-colors ${
                    mode === 'pick' ? 'hover:border-blue-500 cursor-pointer' : 'hover:border-slate-700'
                  }`}
                  onClick={mode === 'pick' ? () => onPick?.(item) : undefined}
                >
                  {item.type === 'card' && item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-14 h-12 object-cover rounded-lg border border-slate-700 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : item.type === 'youtube' && item.youtubeId ? (
                    <img
                      src={`https://img.youtube.com/vi/${item.youtubeId}/default.jpg`}
                      alt={item.title}
                      className="w-14 h-12 object-cover rounded-lg border border-slate-700 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className={`p-2.5 rounded-lg bg-slate-950 border border-slate-800 shrink-0 ${TYPE_META[item.type].accent}`}>
                      {TYPE_META[item.type].icon}
                    </span>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-white truncate">{item.title}</p>
                      {item.category && (
                        <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                          {item.category}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 whitespace-pre-wrap">
                      {item.type === 'link' ? `傳送至：${sceneName(item.targetSceneId)}` : item.content || '（無內容說明）'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {mode === 'pick' && (
                      <span className="hidden group-hover:flex items-center gap-1 text-[10px] text-blue-400 font-bold mr-1">
                        <MousePointerClick size={11} /> 選取
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); openEditForm(item); }}
                      className="p-1.5 text-slate-500 hover:text-blue-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                      title="編輯項目"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDelete(item); }}
                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                      title="刪除項目"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-[11px] font-mono text-slate-400">
                第 {safePage} / {totalPages} 頁（共 {filtered.length} 筆）
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
