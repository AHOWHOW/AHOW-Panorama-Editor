/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect, useRef } from 'react';
import { Scene, Hotspot, ProceduralType, LibraryItem } from './types';
import PanoramicViewer from './components/PanoramicViewer';
import SceneList from './components/SceneList';
import HotspotEditor from './components/HotspotEditor';
import ContentLibrary from './components/ContentLibrary';
import { generateProceduralTexture } from './utils/proceduralTextures';
import { 
  Compass, 
  Settings, 
  Eye, 
  Download, 
  Upload, 
  HelpCircle, 
  Sparkles,
  Info,
  Youtube,
  Navigation,
  StickyNote,
  AlertCircle,
  RotateCcw,
  Library
} from 'lucide-react';

// Pre-generate default connected virtual tour
const createDefaultTour = (): Scene[] => {
  const lobbyUrl = generateProceduralTexture('lobby');
  const conferenceUrl = generateProceduralTexture('conference');
  const techLabUrl = generateProceduralTexture('tech-lab');

  const lobbySceneId = 'scene_lobby';
  const conferenceSceneId = 'scene_conference';
  const techLabSceneId = 'scene_tech_lab';

  return [
    {
      id: lobbySceneId,
      name: '智慧導覽大廳 (Smart Lobby)',
      imageUrl: lobbyUrl,
      isProcedural: true,
      proceduralType: 'lobby',
      hotspots: [
        {
          id: 'lobby_welcome',
          type: 'note',
          yaw: 0.05, // near the North reception desk
          pitch: 0.1,
          title: '歡迎來到 360° 虛擬空間展間！',
          content: '這是一個結合 Three.js WebGL 虛擬成像的 360° 互動式導覽編輯平台。可以在任意球體視角標註「註釋、精美多媒體圖卡或 YouTube 影片」，並能將這些標示固定於球體相對位置！\n\n💡 操作提示：使用「滑鼠左鍵拖曳」或在手機螢幕直接拖曳即可環顧四周，並可使用滑鼠滾輪或捏合手勢縮放！',
        },
        {
          id: 'lobby_video_tutorial',
          type: 'youtube',
          yaw: -0.5,
          pitch: -0.15,
          title: '360° 全景拍攝工作流指南',
          content: '了解如何使用等距雙圓柱投影 (Equirectangular) 的專業 360 全景相機（例如 Ricoh Theta、GoPro Max、Insta360）拍攝理想的商業空間影像，並配合此編輯器製作生動的虛擬遊客體驗！',
          youtubeId: 'dQw4w9WgXcQ', // Classic template, will load perfectly
        },
        {
          id: 'lobby_art_card',
          type: 'card',
          yaw: 1.25, // on the East painting
          pitch: 0.05,
          title: '古典極簡山水畫藝術廊',
          content: '我們的大廳包含一個極簡美學畫廊。您可以在此上傳客製化影像資訊卡、並置放任何網路媒體 URL 進行品牌故事展示。\n\n「藝術是把生活提煉成不凡的媒介。」',
          imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop',
        },
        {
          id: 'lobby_to_conference',
          type: 'link',
          yaw: 2.35, // transition to East link
          pitch: -0.1,
          title: '👉 進入：古典典雅會議大廳',
          content: '傳送至相鄰的商務多功能會議廳場景',
          targetSceneId: conferenceSceneId,
        },
        {
          id: 'lobby_to_techlab',
          type: 'link',
          yaw: -2.35, // transition to West link
          pitch: -0.1,
          title: '👉 進入：科技監控與研發實驗室',
          content: '傳送至高科技機櫃與機房空間段',
          targetSceneId: techLabSceneId,
        }
      ]
    },
    {
      id: conferenceSceneId,
      name: '古典商務會議室 (Executive Boardroom)',
      imageUrl: conferenceUrl,
      isProcedural: true,
      proceduralType: 'conference',
      hotspots: [
        {
          id: 'conf_ whiteboard_tip',
          type: 'note',
          yaw: 2.2, // On the South whiteboard
          pitch: -0.05,
          title: '思考與願景牆 (Brainstorm Board)',
          content: '在會議室中，多層次的互動能有效提高專案效率：\n\n1. 點擊左下角「新增新場景」可匯入自己的 Ricoh Theta 產出之全景 360 相片。\n2. 當有複數個場景存在時，點擊右方標註工具，便能輕鬆設定場景門切換跳轉！',
        },
        {
          id: 'conf_skyline_card',
          type: 'card',
          yaw: 0.8, // Looking through East city window
          pitch: -0.08,
          title: '窗外景致：未來智慧綠能城市 🗼',
          content: '本會議廳擁有極佳的視野，可放眼望向未來的智慧科技低碳示範大都市。完美融合科技、自然與商業運作。',
          imageUrl: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&auto=format&fit=crop',
        },
        {
          id: 'conf_return_lobby',
          type: 'link',
          yaw: -1.8,
          pitch: -0.2,
          title: '👈 返回：智慧接待大廳',
          content: '傳送回導覽的主大廳入口',
          targetSceneId: lobbySceneId,
        }
      ]
    },
    {
      id: techLabSceneId,
      name: '高科技自動化實驗機房 (Mainframe Tech Lab)',
      imageUrl: techLabUrl,
      isProcedural: true,
      proceduralType: 'tech-lab',
      hotspots: [
        {
          id: 'tech_node_note',
          type: 'note',
          yaw: 0.05, // on the North Server racks
          pitch: 0.12,
          title: '主框架伺服器節點 A-12',
          content: '核心伺服器監測數值：\n\n🟢 系統運作：100% 正常\n🔥 散熱冷卻：38°C\n💾 儲存讀寫：25.4 TB/s\n🌐 內置 AI 引擎：Google Gemini Model active',
        },
        {
          id: 'tech_radar_video',
          type: 'youtube',
          yaw: 0.8, // on East radar
          pitch: -0.05,
          title: 'AI 雷達三維重建監控展示',
          content: '點擊此處播放展示雷達監控和 3D 地圖融合的交互概念影片。',
          youtubeId: 'S_A7r7_wKgw',
        },
        {
          id: 'tech_return_lobby',
          type: 'link',
          yaw: -1.8,
          pitch: -0.15,
          title: '👈 返回：智慧接待大廳',
          content: '傳送回主導覽大廳入口區',
          targetSceneId: lobbySceneId,
        }
      ]
    }
  ];
};

export default function App() {
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [activeSceneId, setActiveSceneId] = useState<string>('');
  const [isEditingMode, setIsEditingMode] = useState<boolean>(true);
  
  // Shared content library (reusable across all scenes)
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  
  // Hotspot placement coordinator states
  const [editingHotspot, setEditingHotspot] = useState<Partial<Hotspot> | null>(null);
  const [previewCoord, setPreviewCoord] = useState<{ yaw: number; pitch: number } | null>(null);
  const [viewingHotspot, setViewingHotspot] = useState<Hotspot | null>(null);
  const [viewerFullscreen, setViewerFullscreen] = useState(false);
  // Resizable 3-column layout (lg screens, edit mode): left/right width in %
  const [leftPct, setLeftPct] = useState(() => {
    const v = parseFloat(localStorage.getItem('360_layout_left_pct') || '');
    return v >= 12 && v <= 45 ? v : 25;
  });
  const [rightPct, setRightPct] = useState(() => {
    const v = parseFloat(localStorage.getItem('360_layout_right_pct') || '');
    return v >= 12 && v <= 45 ? v : 25;
  });
  const [isLgScreen, setIsLgScreen] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const mainRef = useRef<HTMLElement>(null);
  const [tourTitle, setTourTitle] = useState('我的 360 虛擬空間導覽');
  const [helpOpen, setHelpOpen] = useState(true);

  // Track lg breakpoint so resizable grid template only applies on desktop
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleMq = () => setIsLgScreen(mq.matches);
    mq.addEventListener('change', handleMq);
    return () => mq.removeEventListener('change', handleMq);
  }, []);

  // Drag divider to resize left/right columns (percentage of main width)
  const startColResize = (side: 'left' | 'right') => (e: React.PointerEvent) => {
    e.preventDefault();
    const main = mainRef.current;
    if (!main) return;
    const rect = main.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      if (side === 'left') {
        setLeftPct(Math.min(45, Math.max(12, pct)));
      } else {
        setRightPct(Math.min(45, Math.max(12, 100 - pct)));
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Persist column widths
  useEffect(() => {
    localStorage.setItem('360_layout_left_pct', String(leftPct));
    localStorage.setItem('360_layout_right_pct', String(rightPct));
  }, [leftPct, rightPct]);

  // Load default connected scenes once on mount or from localStorage
  useEffect(() => {
    try {
      const savedTour = localStorage.getItem('360_virtual_tour_data');
      if (savedTour) {
        const parsed = JSON.parse(savedTour);
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
          // WHY: 回載專案時，若為系統生成場景 (isProcedural)，則即時重新生成底圖貼圖，避免將巨大的 base64 存入 localStorage 導致 QuotaExceededError
          const loadedScenes = parsed.scenes.map((s: Scene) => {
            if (s.isProcedural && (!s.imageUrl || !s.imageUrl.startsWith('data:'))) {
              return {
                ...s,
                imageUrl: generateProceduralTexture(s.proceduralType || 'lobby')
              };
            }
            return s;
          });

          setScenes(loadedScenes);
          if (parsed.title) {
            setTourTitle(parsed.title);
          }
          if (Array.isArray(parsed.library)) {
            setLibraryItems(parsed.library);
          }
          setActiveSceneId(loadedScenes[0].id);
          return;
        }
      }
    } catch (e) {
      console.error('Failed to load saved tour', e);
    }

    const initialized = createDefaultTour();
    setScenes(initialized);
    setActiveSceneId(initialized[0].id);
  }, []);

  // Save scenes and tour title to localStorage when they change
  useEffect(() => {
    if (scenes.length > 0) {
      try {
        // WHY: 儲存至 localStorage 前，清除系統生成場景 (isProcedural) 的巨大 Base64 畫布貼圖，以節省存儲配額 (5MB 限制)
        const savedScenes = scenes.map(s => {
          if (s.isProcedural) {
            return { ...s, imageUrl: '' };
          }
          return s;
        });

        localStorage.setItem(
          '360_virtual_tour_data',
          JSON.stringify({ title: tourTitle, scenes: savedScenes, library: libraryItems })
        );
      } catch (e) {
        console.error('Failed to save tour', e);
      }
    }
  }, [scenes, tourTitle, libraryItems]);

  // Resolve a hotspot against the content library: referenced items override local fields live
  const resolveHotspot = (hs: Hotspot): Hotspot => {
    if (!hs.libraryItemId) return hs;
    const item = libraryItems.find((i) => i.id === hs.libraryItemId);
    if (!item) return hs; // item deleted — fall back to local copy
    return {
      ...hs,
      type: item.type,
      title: item.title,
      content: item.content,
      imageUrl: item.imageUrl,
      youtubeId: item.youtubeId,
      targetSceneId: item.targetSceneId,
    };
  };

  // Library CRUD
  const handleSaveLibraryItem = (item: LibraryItem) => {
    setLibraryItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      return exists ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item];
    });
  };

  const handleBatchSaveLibraryItems = (newItems: LibraryItem[]) => {
    // WHY: 批次寫入資料庫項目，優化 React 狀態更新與多重渲染效能
    setLibraryItems((prev) => {
      const updated = [...prev];
      newItems.forEach((item) => {
        const idx = updated.findIndex((i) => i.id === item.id);
        if (idx !== -1) {
          updated[idx] = item;
        } else {
          updated.push(item);
        }
      });
      return updated;
    });
  };

  const handleDeleteLibraryItem = (id: string) => {
    setLibraryItems((prev) => prev.filter((i) => i.id !== id));
    // Detach references so hotspots fall back to their local snapshot
    setScenes((prev) =>
      prev.map((s) => ({
        ...s,
        hotspots: s.hotspots.map((h) =>
          h.libraryItemId === id ? { ...h, libraryItemId: undefined } : h
        ),
      }))
    );
  };

  // Determine current active scene object
  const currentScene = scenes.find((s) => s.id === activeSceneId);

  // Scene Handler functions
  const handleSelectScene = (sceneId: string) => {
    setActiveSceneId(sceneId);
    // Dismiss active selections
    setEditingHotspot(null);
    setPreviewCoord(null);
    setViewingHotspot(null);
  };

  const handleAddScene = (
    name: string, 
    imageUrl: string, 
    isProcedural: boolean, 
    proceduralType?: ProceduralType
  ) => {
    const newSceneId = `scene_${Date.now()}`;
    const newScene: Scene = {
      id: newSceneId,
      name,
      imageUrl,
      isProcedural,
      proceduralType,
      hotspots: []
    };
    
    setScenes((prev) => [...prev, newScene]);
    setActiveSceneId(newSceneId); // switch immediately
  };

  const handleDeleteScene = (sceneId: string) => {
    if (scenes.length <= 1) return;
    
    // If we're deleting active scene, redirect first
    if (activeSceneId === sceneId) {
      const remaining = scenes.filter((s) => s.id !== sceneId);
      setActiveSceneId(remaining[0].id);
    }

    // Filter out target scene
    // Also, must scrub and disconnect other scenes' link portals pointing to the deleted scene to avoid broken links!
    setScenes((prev) => 
      prev
        .filter((s) => s.id !== sceneId)
        .map((s) => ({
          ...s,
          hotspots: s.hotspots.filter((hs) => !(hs.type === 'link' && hs.targetSceneId === sceneId))
        }))
    );
  };

  const handleRenameScene = (sceneId: string, newName: string) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, name: newName } : s))
    );
  };

  // Hotspot Operations
  const handleRequestAddHotspotCoords = (yaw: number, pitch: number) => {
    if (!isEditingMode) return;
    
    // Set viewport helper preview coordinate
    setPreviewCoord({ yaw, pitch });
    // Prepare temporary model to open HotspotEditor Panel
    setEditingHotspot({
      yaw,
      pitch,
      title: '',
      type: 'note',
      content: '',
    });
  };

  const handleSaveHotspot = (saved: Hotspot) => {
    if (!currentScene) return;

    setScenes((prev) =>
      prev.map((s) => {
        if (s.id !== currentScene.id) return s;

        // Either swap existing (editing) or append new
        const exists = s.hotspots.some((h) => h.id === saved.id);
        const updatedHotspots = exists
          ? s.hotspots.map((h) => (h.id === saved.id ? saved : h))
          : [...s.hotspots, saved];

        return { ...s, hotspots: updatedHotspots };
      })
    );

    // Close configuration drawer
    setEditingHotspot(null);
    setPreviewCoord(null);
  };

  const handleRemoveHotspot = (id: string) => {
    if (!currentScene) return;

    setScenes((prev) =>
      prev.map((s) => {
        if (s.id !== currentScene.id) return s;
        return {
          ...s,
          hotspots: s.hotspots.filter((h) => h.id !== id),
        };
      })
    );

    if (viewingHotspot?.id === id) {
      setViewingHotspot(null);
    }
  };

  const handleHotspotClickAction = (hs: Hotspot) => {
    const resolved = resolveHotspot(hs);
    // WHY: 只有在「編輯模式」且「非全螢幕」狀態下，點擊針點才開啟 HotspotEditor 面板
    if (isEditingMode && !viewerFullscreen) {
      setEditingHotspot(hs);
      setPreviewCoord({ yaw: hs.yaw, pitch: hs.pitch });
      // Also preview the hotspot content; portals show target scene info without teleporting.
      if (hs.id) {
        setViewingHotspot(resolved);
      } else {
        setViewingHotspot(null);
      }
    } else {
      // WHY: 模擬導覽模式或全螢幕模式下，點擊既有標註點不顯示編輯側欄，並重置新增/編輯的暫存狀態
      setEditingHotspot(null);
      setPreviewCoord(null);

      if (resolved.type === 'link') {
        // Portal: Directly teleport inside App
        if (resolved.targetSceneId) {
          handleSelectScene(resolved.targetSceneId);
        }
      } else {
        // Note/Card/YouTube: Open detail viewer modal
        setViewingHotspot(resolved);
      }
    }
  };

  const handleResetTourToDefault = () => {
    if (window.confirm('確定要將整個虛擬空間重置回預設示範大廳嗎？這將會覆蓋您目前編輯的所有標註與場景！')) {
      const initialized = createDefaultTour();
      setScenes(initialized);
      setTourTitle('我的 360 虛擬空間導覽');
      setActiveSceneId(initialized[0].id);
      setEditingHotspot(null);
      setPreviewCoord(null);
      setViewingHotspot(null);
      try {
        localStorage.removeItem('360_virtual_tour_data');
      } catch (e) {
        console.error('Failed to clean localStorage', e);
      }
    }
  };

  // Export full connected tour JSON format to local storage blob
  const handleExportTourJson = () => {
    try {
      // WHY: 匯出專案時，為避免 JSON 體積過大，清除系統生成場景 (isProcedural) 的畫布 base64，但保留使用者上傳的自訂 360 照片 (非 isProcedural)
      const exportedScenes = scenes.map(s => {
        if (s.isProcedural) {
          return { ...s, imageUrl: '' };
        }
        return s;
      });

      const dataStr = JSON.stringify({ title: tourTitle, scenes: exportedScenes, library: libraryItems }, null, 2);
      
      // WHY: 使用 Blob 與 URL.createObjectURL 代替 Data URI，可支援多張大圖（數十MB）匯出而不導致瀏覽器崩潰或 URL 長度超限
      const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
      const dataUri = URL.createObjectURL(blob);
      
      const exportFileDefaultName = `${tourTitle.trim().replace(/\s+/g, '_')}_virtual_tour.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      // 延遲釋放 Object URL
      setTimeout(() => URL.revokeObjectURL(dataUri), 150);
    } catch (err) {
      alert('匯出失敗，請檢查設定！');
    }
  };

  // Load imported connected tour setup
  const handleImportTourJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && Array.isArray(parsed.scenes)) {
          // WHY: 匯入場景時，若為系統生成場景 (isProcedural) 且 imageUrl 為空，則動態重新生成底圖貼圖
          const importedScenes = parsed.scenes.map((s: Scene) => {
            if (s.isProcedural && (!s.imageUrl || !s.imageUrl.startsWith('data:'))) {
              return {
                ...s,
                imageUrl: generateProceduralTexture(s.proceduralType || 'lobby')
              };
            }
            return s;
          });

          setScenes(importedScenes);
          if (parsed.title) {
            setTourTitle(parsed.title);
          }
          if (Array.isArray(parsed.library)) {
            setLibraryItems(parsed.library);
          }
          if (importedScenes.length > 0) {
            setActiveSceneId(importedScenes[0].id);
          }
          // Reset status
          setEditingHotspot(null);
          setPreviewCoord(null);
          setViewingHotspot(null);
        } else {
          alert('匯入失敗：JSON 結構不正確，未包含合格 scenes 欄位資訊！');
        }
      } catch (err) {
        alert('解析檔案時出錯，請確認上傳正確的專案 JSON 檔案！');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div id="virtual-tour-app-root" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      
      {/* Absolute Header Navigation */}
      <header className="sticky top-0 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 md:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 z-30 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 border border-blue-500/30 rounded-lg text-blue-400">
            <Compass className="animate-spin-slow" size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <input 
                type="text" 
                value={tourTitle}
                onChange={(e) => setTourTitle(e.target.value)}
                className="bg-transparent text-white font-bold text-[15px] hover:bg-slate-800/50 px-2 py-0.5 rounded border border-transparent focus:outline-none focus:border-blue-500 transition-all max-w-[280px]"
                title="點擊修改專案名稱"
              />
              <Sparkles size={14} className="text-blue-400 shrink-0" />
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 px-2">360° 等距長方投影影像導覽與多媒體交互工具</p>
          </div>
        </div>

        {/* Global Toolbar buttons */}
        <div className="flex items-center gap-2.5">
          {/* Mode Switch Panel */}
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center">
            <button
              onClick={() => {
                setIsEditingMode(true);
                setViewingHotspot(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isEditingMode
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings size={13} />
              <span>編輯場景</span>
            </button>
            <button
              onClick={() => {
                setIsEditingMode(false);
                setEditingHotspot(null);
                setPreviewCoord(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                !isEditingMode
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye size={13} />
              <span>模擬導覽</span>
            </button>
          </div>

          <div className="h-4 w-px bg-slate-800 hidden md:block"></div>

          {/* Import/Export Action Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setLibraryOpen(true)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="開啟內容資料庫，集中管理可跨場景引用的文字/圖卡/影片/傳送門"
            >
              <Library size={13} />
              <span className="hidden md:inline">內容資料庫</span>
            </button>

            <button
              onClick={handleExportTourJson}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="匯出專案架構 JSON"
            >
              <Download size={13} />
              <span className="hidden md:inline">匯出專案</span>
            </button>
            
            <label className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} />
              <span className="hidden md:inline">匯入專案</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportTourJson}
                className="hidden"
              />
            </label>

            <button
              onClick={handleResetTourToDefault}
              className="px-3 py-1.5 bg-red-950/40 border border-red-900/30 hover:bg-red-900/40 text-red-300 hover:text-red-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="重置專案為預設展示場景"
            >
              <RotateCcw size={13} />
              <span className="hidden md:inline">重置</span>
            </button>
            
            <button
              onClick={() => setHelpOpen(!helpOpen)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer border ${
                helpOpen ? 'bg-blue-600/10 text-blue-400 border-blue-500/20' : 'bg-slate-800 text-slate-400 border-transparent hover:text-white'
              }`}
              title="操作說明指南"
            >
              <HelpCircle size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main
        ref={mainRef}
        className="flex-1 grid grid-cols-1 p-3 md:p-5 gap-4 lg:gap-x-0 lg:gap-y-4 overflow-hidden"
        style={isLgScreen ? {
          gridTemplateColumns: isEditingMode
            ? `${leftPct}% 14px minmax(0,1fr) 14px ${rightPct}%`
            : 'minmax(0,1fr)',
        } : undefined}
      >
        
        {/* Help Banner Modal (Quick dismissal panel) */}
        {helpOpen && (
          <div className="lg:col-span-full bg-blue-600/5 border border-blue-500/20 rounded-xl p-4 flex items-start justify-between gap-3 shadow-inner">
            <div className="flex gap-2.5">
              <Sparkles className="text-blue-400 shrink-0 mt-0.5" size={18} />
              <div className="text-xs text-slate-300 space-y-1.5">
                <h4 className="text-white font-bold text-[13px]">💡 360° 互動導覽創作技巧：</h4>
                <p>
                  1. <strong>新增標註：</strong>在編輯模式下，<strong>在 360 球體畫面上任意點選</strong>即可放置代表性指標，右側會同時拉出設定面板，能任選文字、精美圖卡或嵌入 YouTube 直播影片！
                </p>
                <p>
                  2. <strong>串接不同場景（下一個場景）：</strong>左側可以一鍵建立多個客製化 3D 場景空間。在配置標註時，選取「傳送門」類型並為其連結目的地場景，即可製作雙向交互穿梭效果。
                </p>
                <p>
                  3. <strong>上傳照片：</strong>左側支援將您拍攝好的等距全景圖 (360 JPG)，直接拖入或是點選「上傳我自己的 360 照片」進行替換。
                </p>
              </div>
            </div>
            <button 
              onClick={() => setHelpOpen(false)}
              className="text-slate-400 hover:text-white text-xs font-bold hover:bg-slate-800 px-2 py-1 rounded cursor-pointer transition-colors"
            >
              我知道了 ✕
            </button>
          </div>
        )}

        {/* LEFT COLUMN: Sidebar Manager (Active in edit mode, hidden or compact in full-screen navigation Mode) */}
        {isEditingMode ? (
          <div className="flex flex-col gap-4 order-2 lg:order-1 min-w-0">
            <SceneList
              scenes={scenes}
              activeSceneId={activeSceneId}
              onSceneSelected={handleSelectScene}
              onSceneAdded={handleAddScene}
              onSceneDeleted={handleDeleteScene}
              onSceneRenamed={handleRenameScene}
            />

            {/* General stats block */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs space-y-2.5 shadow-md">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <Info size={13} className="text-blue-400" />
                <span>專案導覽狀態</span>
              </h4>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 font-mono">
                <div className="bg-slate-950 p-2 rounded border border-slate-800/40">
                  <p className="text-slate-500 font-semibold mb-0.5 text-[9px] uppercase">總場景數</p>
                  <p className="text-slate-200 text-sm font-bold">{scenes.length}</p>
                </div>
                <div className="bg-slate-950 p-2 rounded border border-slate-800/40">
                  <p className="text-slate-500 font-semibold mb-0.5 text-[9px] uppercase">標記數量</p>
                  <p className="text-slate-200 text-sm font-bold">
                    {scenes.reduce((sum, s) => sum + s.hotspots.length, 0)}
                  </p>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                專案支援儲存與離線下載，您可以設定完成後點點上方「匯出專案」儲存為專屬檔案。
              </p>
            </div>
          </div>
        ) : null}

        {/* DIVIDER: drag to resize left column */}
        {isEditingMode && (
          <div
            onPointerDown={startColResize('left')}
            className="hidden lg:flex lg:order-2 items-stretch justify-center cursor-col-resize group touch-none select-none"
            title="拖曳調整欄寬"
          >
            <div className="w-1 my-8 rounded-full bg-slate-800 group-hover:bg-blue-500 transition-colors" />
          </div>
        )}

        {/* CENTER COLUMN: The Panoramic ThreeJS Interactive Viewport */}
        <div className="order-1 lg:order-3 h-full flex flex-col gap-3 min-w-0">
          {currentScene ? (
            <div className="relative w-full h-[480px] md:h-full min-h-[500px] flex-1">
              <PanoramicViewer
                scene={{ ...currentScene, hotspots: currentScene.hotspots.map(resolveHotspot) }}
                scenes={scenes}
                isEditingMode={isEditingMode}
                activeHotspotId={editingHotspot?.id || null}
                previewHotspot={previewCoord}
                onAddHotspotRequested={handleRequestAddHotspotCoords}
                onHotspotClicked={handleHotspotClickAction}
                onRemoveHotspot={isEditingMode ? handleRemoveHotspot : undefined}
                onSceneChange={handleSelectScene}
                onFullscreenChange={setViewerFullscreen}
                viewingHotspot={viewingHotspot}
                onCloseViewingHotspot={() => setViewingHotspot(null)}
                editingHotspot={editingHotspot}
                libraryItems={libraryItems}
                onSaveLibraryItem={handleSaveLibraryItem}
                onDeleteLibraryItem={handleDeleteLibraryItem}
                onSaveHotspot={handleSaveHotspot}
                onCancelEditingHotspot={() => {
                  setEditingHotspot(null);
                  setPreviewCoord(null);
                }}
                onBatchSaveItems={handleBatchSaveLibraryItems}
              />
            </div>
          ) : (
            <div className="flex-1 bg-slate-900 border border-slate-800 rounded-xl flex flex-col items-center justify-center p-6 text-center text-slate-400 min-h-[400px]">
              <AlertCircle size={32} className="text-slate-600 mb-2.5 animate-pulse" />
              <p>查無目前的場景，請建立新場景！</p>
            </div>
          )}
        </div>

        {/* DIVIDER: drag to resize right column */}
        {isEditingMode && !viewerFullscreen && (
          <div
            onPointerDown={startColResize('right')}
            className="hidden lg:flex lg:order-4 items-stretch justify-center cursor-col-resize group touch-none select-none"
            title="拖曳調整欄寬"
          >
            <div className="w-1 my-8 rounded-full bg-slate-800 group-hover:bg-blue-500 transition-colors" />
          </div>
        )}

        {/* RIGHT COLUMN: Interactive Hotspot Form / Editor and Property customizer */}
        {isEditingMode && !viewerFullscreen ? (
          <div className="flex flex-col gap-4 order-3 lg:order-5 min-w-0">
            {editingHotspot ? (
              <HotspotEditor
                key={editingHotspot.id || `new_${editingHotspot.yaw}_${editingHotspot.pitch}`}
                hotspot={editingHotspot}
                scenes={scenes}
                currentSceneId={activeSceneId}
                libraryItems={libraryItems}
                onSaveLibraryItem={handleSaveLibraryItem}
                onDeleteLibraryItem={handleDeleteLibraryItem}
                onSave={handleSaveHotspot}
                onCancel={() => {
                  setEditingHotspot(null);
                  setPreviewCoord(null);
                }}
                onBatchSaveItems={handleBatchSaveLibraryItems}
              />
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col items-center justify-center text-center h-full min-h-[250px] md:min-h-0 text-slate-400 border-dashed">
                <Settings size={28} className="text-slate-600 mb-3 animate-spin-slow" />
                <h4 className="text-slate-200 font-bold text-xs mb-1.5">互動標註自訂器</h4>
                <p className="text-[11px] text-slate-500 max-w-[200px] leading-relaxed">
                  點擊中間 360 度球體畫面中的任一位置，即可啟動編輯。您能於特定視角角度中，綁定說明、多媒體圖卡或 YouTube 影片。
                </p>
                <div className="mt-4 flex flex-col gap-2.5 w-full text-left text-[11px] bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400 font-bold">🎯 指標類型說明：</span>
                  <p className="flex items-center gap-1.5 text-amber-500"><StickyNote size={11} className="shrink-0" /> 純文字：簡易快速說明字句</p>
                  <p className="flex items-center gap-1.5 text-indigo-400"><Info size={11} className="shrink-0" /> 資訊卡：圖片配合詳細說明圖卡</p>
                  <p className="flex items-center gap-1.5 text-red-500"><Youtube size={11} className="shrink-0" /> 影片：YouTube 格式影片彈窗</p>
                  <p className="flex items-center gap-1.5 text-emerald-400"><Navigation size={11} className="shrink-0 rotate-45" /> 傳送門：直接切換至不同 360 場景</p>
                </div>
              </div>
            )}
          </div>
        ) : null}

      </main>



      {/* POPUP: Central content library manager */}
      {libraryOpen && (
        <ContentLibrary
          items={libraryItems}
          scenes={scenes}
          mode="manage"
          onClose={() => setLibraryOpen(false)}
          onSaveItem={handleSaveLibraryItem}
          onDeleteItem={handleDeleteLibraryItem}
          onBatchSaveItems={handleBatchSaveLibraryItems}
        />
      )}
    </div>
  );
}
