/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Hotspot, Scene, LibraryItem } from '../types';
import ContentLibrary from './ContentLibrary';
import { 
  X, 
  StickyNote, 
  Info, 
  Youtube, 
  Navigation,
  Save, 
  Link as LinkIcon,
  Image as ImageIcon,
  Upload,
  AlertTriangle,
  Library,
  Unlink,
  DatabaseZap,
  Trash
} from 'lucide-react';

interface HotspotEditorProps {
  key?: string;
  hotspot: Partial<Hotspot>;
  scenes: Scene[];
  currentSceneId: string;
  libraryItems: LibraryItem[];
  onSaveLibraryItem: (item: LibraryItem) => void;
  onDeleteLibraryItem: (id: string) => void;
  onSave: (hotspot: Hotspot) => void;
  onCancel: () => void;
  onBatchSaveItems?: (items: LibraryItem[]) => void;
}

// Utility to parse YouTube link and extract 11-char Video ID
export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

export default function HotspotEditor({
  hotspot,
  scenes,
  currentSceneId,
  libraryItems,
  onSaveLibraryItem,
  onDeleteLibraryItem,
  onSave,
  onCancel,
  onBatchSaveItems,
}: HotspotEditorProps) {
  const [title, setTitle] = useState(hotspot.title || '');
  const [type, setType] = useState<'note' | 'card' | 'youtube' | 'link'>(hotspot.type || 'note');
  const [content, setContent] = useState(hotspot.content || '');
  const [imageUrl, setImageUrl] = useState(hotspot.imageUrl || '');
  const [youtubeUrl, setYoutubeUrl] = useState(
    hotspot.youtubeId ? `https://www.youtube.com/watch?v=${hotspot.youtubeId}` : ''
  );
  const [targetSceneId, setTargetSceneId] = useState(hotspot.targetSceneId || '');
  const [dragOver, setDragOver] = useState(false);
  const [errorText, setErrorText] = useState('');
  // Reference binding to a shared library item (live-resolved at display time)
  const [libraryItemId, setLibraryItemId] = useState<string | undefined>(hotspot.libraryItemId);
  const [pickerOpen, setPickerOpen] = useState(false);

  const linkedItem = libraryItemId ? libraryItems.find((i) => i.id === libraryItemId) : undefined;

  // Validate fields when type or parameters change
  useEffect(() => {
    setErrorText('');
  }, [type, title, targetSceneId, youtubeUrl]);

  // Handle Card Image File upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorText('請上傳有效的圖片檔案(PNG/JPG)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImageUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handlePickLibraryItem = (item: LibraryItem) => {
    // Bind reference and mirror fields locally as a fallback snapshot
    setLibraryItemId(item.id);
    setType(item.type);
    setTitle(item.title);
    setContent(item.content);
    setImageUrl(item.imageUrl || '');
    setYoutubeUrl(item.youtubeId ? `https://www.youtube.com/watch?v=${item.youtubeId}` : '');
    setTargetSceneId(item.targetSceneId || '');
    setPickerOpen(false);
  };

  const handleDetachLibrary = () => {
    // Keep current mirrored values as editable local content
    setLibraryItemId(undefined);
  };

  const handleClearLibraryLink = () => {
    // WHY: 清除選取需斷開資料庫引用，並把編輯器的所有欄位狀態清空
    setLibraryItemId(undefined);
    setTitle('');
    setContent('');
    setImageUrl('');
    setYoutubeUrl('');
    setTargetSceneId('');
  };

  const handleSaveToLibrary = () => {
    if (!title.trim()) {
      setErrorText('請先輸入標註標題，再存入資料庫');
      return;
    }
    let ytId: string | undefined;
    if (type === 'youtube') {
      ytId = extractYoutubeId(youtubeUrl) || undefined;
      if (!ytId) {
        setErrorText('請先提供有效的 YouTube 連結，再存入資料庫');
        return;
      }
    }
    const newItem: LibraryItem = {
      id: `lib_${Date.now()}`,
      type,
      category: '',
      title: title.trim(),
      content: content.trim(),
      imageUrl: type === 'card' ? imageUrl.trim() || undefined : undefined,
      youtubeId: type === 'youtube' ? ytId : undefined,
      targetSceneId: type === 'link' ? targetSceneId || undefined : undefined,
      updatedAt: Date.now(),
    };
    onSaveLibraryItem(newItem);
    setLibraryItemId(newItem.id);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setErrorText('請輸入標註標題');
      return;
    }

    let parsedYoutubeId: string | undefined = undefined;
    if (type === 'youtube') {
      if (!youtubeUrl.trim()) {
        setErrorText('請輸入 YouTube 影片網址');
        return;
      }
      const ytId = extractYoutubeId(youtubeUrl);
      if (!ytId) {
        setErrorText('無法辨識此 YouTube 連結，請提供標準連結如: https://www.youtube.com/watch?v=xxxxxx');
        return;
      }
      parsedYoutubeId = ytId;
    }

    if (type === 'link') {
      if (!targetSceneId) {
        setErrorText('請指定傳送的目標場景');
        return;
      }
    }

    // Call save with complete/updated hotspot details
    onSave({
      id: hotspot.id || `hs_${Date.now()}`,
      type,
      yaw: hotspot.yaw ?? 0,
      pitch: hotspot.pitch ?? 0,
      title: title.trim(),
      content: content.trim(),
      imageUrl: type === 'card' ? imageUrl.trim() : undefined,
      youtubeId: type === 'youtube' ? parsedYoutubeId : undefined,
      targetSceneId: type === 'link' ? targetSceneId : undefined,
      libraryItemId,
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col h-full max-h-[580px] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
        <div>
          <h3 className="text-white font-bold text-sm">
            {hotspot.id ? '編輯互動標註 (Edit Hotspot)' : '新增互動標註 (Create Hotspot)'}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            於特定 360 視角座標固定多媒體物件
          </p>
        </div>
        <button 
          onClick={onCancel}
          className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-4 mt-4 flex-1">
        {/* Content Library reference block */}
        <div className={`rounded-xl border p-3 space-y-2 ${
          linkedItem ? 'bg-blue-950/30 border-blue-500/40' : 'bg-slate-950 border-slate-800'
        }`}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
              <Library size={12} className="text-blue-400" />
              內容資料庫引用
            </span>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1 bg-blue-600/15 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
            >
              <Library size={11} />
              <span>{linkedItem ? '更換引用' : '從資料庫選取'}</span>
            </button>
          </div>
          {linkedItem ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] text-blue-300 flex-1 min-w-0 truncate">
                🔗 已引用：<strong>{linkedItem.title}</strong>
                {linkedItem.category && <span className="ml-1 text-slate-400">（{linkedItem.category}）</span>}
                ，資料庫更新時所有引用同步生效
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleDetachLibrary}
                  className="flex items-center gap-1 px-2 py-1 text-[10px] text-amber-400 hover:text-amber-300 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                  title="解除引用，轉為可獨立編輯的本地內容"
                >
                  <Unlink size={11} />
                  解除引用
                </button>
                <button
                  type="button"
                  onClick={handleClearLibraryLink}
                  className="flex items-center gap-1 px-2 py-1 text-[10px] text-red-400 hover:text-red-300 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                  title="清除引用，並將此標註重置為空白本地內容"
                >
                  <Trash size={11} />
                  清除選取
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[10px] text-slate-500">
              可從共用資料庫選取既有內容（跨場景同步更新），或直接在下方填寫本地內容。
            </p>
          )}
        </div>

        {linkedItem && (
          <p className="text-[10px] text-amber-500/90 flex items-center gap-1">
            <AlertTriangle size={11} className="shrink-0" />
            引用模式下欄位已鎖定，請至「內容資料庫」編輯原始項目，或解除引用後本地修改。
          </p>
        )}

        <fieldset disabled={!!linkedItem} className={`space-y-4 ${linkedItem ? 'opacity-60 pointer-events-none' : ''}`}>
        {/* Title Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            標註標題(Title) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如: 迎賓接待櫃檯 / 俯瞰美景..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        {/* Hotspot Type Switcher */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            標註類型 (Type)
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: 'note', label: '純文字', icon: <StickyNote size={14} />, color: 'hover:text-amber-400 active-amber' },
              { id: 'card', label: '資訊卡', icon: <Info size={14} />, color: 'hover:text-indigo-400 active-indigo' },
              { id: 'youtube', label: '影片', icon: <Youtube size={14} />, color: 'hover:text-red-400 active-red' },
              { id: 'link', label: '傳送門', icon: <Navigation size={14} />, color: 'hover:text-emerald-400 active-emerald' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id as any)}
                className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                  type === t.id
                    ? 'bg-blue-600/15 border-blue-500 text-blue-400 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Note Type specific fields (Title & Textarea content) */}
        {(type === 'note' || type === 'card') && (
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              說明的內容 (Content)
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="輸入詳盡的導覽說明或標註細節，支援換行..."
              rows={3}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
            />
          </div>
        )}

        {/* Card Type Image uploading and input URL */}
        {type === 'card' && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              圖卡圖片 (Card Illustration)
            </label>
            
            {/* File Drag And Drop */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors flex flex-col items-center justify-center cursor-pointer ${
                dragOver 
                  ? 'border-blue-500 bg-blue-500/10' 
                  : imageUrl 
                    ? 'border-emerald-600/50 bg-emerald-950/10' 
                    : 'border-slate-800 bg-slate-950 hover:border-slate-700'
              }`}
            >
              <input
                type="file"
                id="card-img-file-upload"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <label htmlFor="card-img-file-upload" className="w-full h-full cursor-pointer flex flex-col items-center justify-center">
                {imageUrl ? (
                  <div className="space-y-2 w-full">
                    <img 
                      src={imageUrl} 
                      alt="Thumbnail preview" 
                      className="h-16 w-auto mx-auto rounded object-cover border border-slate-700" 
                      referrerPolicy="no-referrer"
                    />
                    <p className="text-[10px] text-emerald-400 font-medium">✨ 圖片已附加成功！可在上方更換</p>
                  </div>
                ) : (
                  <div className="space-y-1 text-slate-500">
                    <Upload size={18} className="mx-auto text-slate-400 animate-pulse" />
                    <p className="text-[11px] text-slate-300 font-medium">
                      拖曳圖片至此處，或 <span className="text-blue-400 underline">點擊上傳</span>
                    </p>
                    <p className="text-[9px]">支援 PNG, JPG, GIF 等主流影像</p>
                  </div>
                )}
              </label>
            </div>

            {/* Alternately provide Web URL */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500">或</span>
              <div className="h-px bg-slate-800 flex-1"></div>
            </div>

            <div className="relative">
              <ImageIcon className="absolute left-2.5 top-2.5 text-slate-500" size={14} />
              <input
                type="text"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="輸入網路圖片 URL (例如 https://images.unsplash.com/...)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                disabled={imageUrl.startsWith('data:')}
              />
              {imageUrl.startsWith('data:') && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute right-2 top-2.5 text-[10px] text-red-400 hover:underline hover:text-red-300 cursor-pointer"
                >
                  清除已上傳
                </button>
              )}
            </div>
          </div>
        )}

        {/* YouTube Video URL inputs */}
        {type === 'youtube' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              YouTube 影片連結 (Link) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Youtube className="absolute left-2.5 top-2.5 text-red-500" size={14} />
              <input
                type="text"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="貼上 YouTube 影片網址 (例如: https://youtu.be/...)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            {youtubeUrl && extractYoutubeId(youtubeUrl) && (
              <div className="mt-2 bg-slate-950 rounded-lg p-2 border border-slate-800 flex items-center gap-2">
                <img 
                  src={`https://img.youtube.com/vi/${extractYoutubeId(youtubeUrl)}/hqdefault.jpg`} 
                  alt="YouTube thumbnail" 
                  className="w-14 h-10 object-cover rounded opacity-80" 
                  referrerPolicy="no-referrer"
                />
                <span className="text-[10px] text-green-400 font-medium">✓ 已成功辨識 YouTube 影片 ID！</span>
              </div>
            )}
          </div>
        )}

        {/* Portal target scene selection dropdown */}
        {type === 'link' && (
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              傳送目標場景 (Target Scene) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <LinkIcon className="absolute left-2.5 top-2.5 text-slate-500" size={14} />
              <select
                value={targetSceneId}
                onChange={(e) => setTargetSceneId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
              >
                <option value="">-- 請選擇目標場景 --</option>
                {scenes
                  .filter((s) => s.id !== currentSceneId) // Cannot teleport to self!
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </div>
            {scenes.length <= 1 && (
              <p className="text-[10px] text-amber-500 mt-1 flex items-center gap-1.5">
                <AlertTriangle size={11} /> 目前只有 1 個場景。請先從左側列表「新增更多場景」，才能建立傳送門進行雙向跳轉！
              </p>
            )}
          </div>
        )}
        </fieldset>

        {/* Error Block */}
        {errorText && (
          <div className="flex items-center gap-1.5 bg-red-950/30 border border-red-500/20 text-red-400 px-3 py-2 rounded-lg text-[11px] font-medium">
            <AlertTriangle size={13} className="shrink-0" />
            <span>{errorText}</span>
          </div>
        )}

        {/* Form controls submit/dismiss */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
          {!linkedItem ? (
            <button
              type="button"
              onClick={handleSaveToLibrary}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-blue-400 rounded-lg text-[10px] font-semibold transition-colors border border-slate-800 cursor-pointer"
              title="將目前填寫的內容存為資料庫共用項目，並建立引用"
            >
              <DatabaseZap size={12} />
              <span>存入資料庫</span>
            </button>
          ) : <span />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs font-semibold transition-colors border border-slate-800 cursor-pointer"
            >
              取消
            </button>
            
            <button
              type="submit"
              className="flex items-center gap-1 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-lg cursor-pointer"
            >
              <Save size={13} />
              <span>儲存標註</span>
            </button>
          </div>
        </div>
      </form>

      {/* Library picker modal (selection mode) */}
      {pickerOpen && (
        <ContentLibrary
          items={libraryItems}
          scenes={scenes}
          mode="pick"
          initialType={type}
          onClose={() => setPickerOpen(false)}
          onPick={handlePickLibraryItem}
          onSaveItem={onSaveLibraryItem}
          onDeleteItem={onDeleteLibraryItem}
          onBatchSaveItems={onBatchSaveItems}
        />
      )}
    </div>
  );
}
