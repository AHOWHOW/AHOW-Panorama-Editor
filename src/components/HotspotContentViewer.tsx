/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Hotspot, Scene } from '../types';
import { 
  X, 
  StickyNote, 
  Info, 
  Youtube, 
  Navigation,
  ExternalLink 
} from 'lucide-react';

interface HotspotContentViewerProps {
  hotspot: Hotspot;
  scenes: Scene[];
  /** Edit-mode preview: portals show target scene info instead of auto-teleporting */
  previewMode?: boolean;
  onClose: () => void;
  onTeleport: (sceneId: string) => void;
}

export default function HotspotContentViewer({
  hotspot,
  scenes,
  previewMode = false,
  onClose,
  onTeleport,
}: HotspotContentViewerProps) {
  
  const targetScene = hotspot.type === 'link'
    ? scenes.find((s) => s.id === hotspot.targetSceneId)
    : undefined;

  // Directly do teleport if it is a portal, just in case (skipped in preview mode)
  React.useEffect(() => {
    if (!previewMode && hotspot.type === 'link' && hotspot.targetSceneId) {
      onTeleport(hotspot.targetSceneId);
      onClose();
    }
  }, [hotspot]);

  if (hotspot.type === 'link' && !previewMode) {
    return null; // Teleport logic handled by useEffect
  }

  // Handle outside click to dismiss modal
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // State to hold explicit width/height when user resizes the window
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    direction: 'r' | 'b' | 'se';
  } | null>(null);

  const handleResizeStart = (direction: 'r' | 'b' | 'se') => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
      direction,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!resizeRef.current) return;
      const { startX, startY, startWidth, startHeight, direction: dir } = resizeRef.current;
      
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      
      let newWidth = startWidth;
      let newHeight = startHeight;
      
      if (dir === 'r' || dir === 'se') {
        // 在置中模式下，拉伸右邊會使視窗對稱變寬（dx * 2）
        // 在 previewMode（左下角浮動預覽）下，視窗主要向右單向拉伸（dx）
        newWidth = Math.max(280, startWidth + (previewMode ? dx : dx * 2));
      }
      
      if (dir === 'b' || dir === 'se') {
        // 在置中模式下，拉伸底邊會使視窗對稱變高（dy * 2）
        // 在 previewMode 下，視窗主要向上拉伸（CSS bottom 錨定，故 dy 增加高度）
        newHeight = Math.max(150, startHeight + (previewMode ? dy : dy * 2));
      }
      
      setSize({
        width: Math.min(window.innerWidth - 32, newWidth),
        height: Math.min(window.innerHeight - 32, newHeight),
      });
    };

    const handlePointerUp = () => {
      resizeRef.current = null;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // State to hold custom drag coordinates (X, Y) relative to the viewport
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startLeft: number;
    startTop: number;
  } | null>(null);

  const handleDragStart = (e: React.PointerEvent) => {
    // 僅允許滑鼠左鍵拖曳
    if (e.button !== 0) return;
    
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startLeft: rect.left,
      startTop: rect.top,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!dragRef.current) return;
      const { startX, startY, startLeft, startTop } = dragRef.current;
      
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      
      const newX = startLeft + dx;
      const newY = startTop + dy;
      
      // 限制拖曳範圍，防止視窗被拉出螢幕邊界而找不到
      const clampedX = Math.max(10, Math.min(window.innerWidth - 100, newX));
      const clampedY = Math.max(10, Math.min(window.innerHeight - 80, newY));
      
      setPosition({ x: clampedX, y: clampedY });
    };

    const handlePointerUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  return (
    <div 
      onClick={previewMode ? undefined : handleBackdropClick}
      // WHY: 阻止指標事件氣泡傳遞至外層全景容器，避免在互動視窗內點擊/拖曳時觸發 360 畫面的旋轉
      onPointerDown={(e) => e.stopPropagation()}
      className={previewMode
        ? 'fixed inset-0 z-[60] pointer-events-none flex items-end justify-start p-5 animate-fade-in'
        : 'fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-fade-in'}
    >
      <div 
        ref={containerRef}
        className={`bg-slate-900 border border-slate-800 rounded-xl w-full overflow-hidden shadow-2xl flex flex-col animate-scale-up relative ${
          previewMode ? 'pointer-events-auto' : ''
        }`}
        style={{
          width: size ? `${size.width}px` : undefined,
          height: size ? `${size.height}px` : undefined,
          maxWidth: size ? '100%' : (previewMode ? '384px' : '576px'), // max-w-sm is 384px, max-w-xl is 576px
          maxHeight: size ? '100%' : (previewMode ? '70vh' : '90vh'),
          // 拖曳定位覆蓋樣式
          position: position ? 'fixed' : undefined,
          left: position ? `${position.x}px` : undefined,
          top: position ? `${position.y}px` : undefined,
          transform: position ? 'none' : undefined,
          margin: position ? 0 : undefined,
        }}
      >
        {/* Header decoration bar */}
        <div className={`h-1.5 w-full ${
          hotspot.type === 'note' ? 'bg-amber-500' : 
          hotspot.type === 'card' ? 'bg-indigo-500' : 
          hotspot.type === 'link' ? 'bg-emerald-500' : 'bg-red-600'
        }`} />

        {/* Header content */}
        {/* WHY: 按住此標題列可拖曳移動整個視窗位置 */}
        <div 
          onPointerDown={handleDragStart}
          className="flex items-center justify-between p-4 border-b border-slate-800 cursor-grab active:cursor-grabbing select-none"
          title="按住拖曳移動視窗"
        >
          <div className="flex items-center gap-2.5 pointer-events-none">
            <span className={`p-1.5 rounded-lg ${
              hotspot.type === 'note' ? 'bg-amber-500/10 text-amber-400' : 
              hotspot.type === 'card' ? 'bg-indigo-500/10 text-indigo-400' : 
              hotspot.type === 'link' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-500'
            }`}>
              {hotspot.type === 'note' && <StickyNote size={16} />}
              {hotspot.type === 'card' && <Info size={16} />}
              {hotspot.type === 'youtube' && <Youtube size={16} />}
              {hotspot.type === 'link' && <Navigation size={16} className="rotate-45" />}
            </span>
            <h3 className="text-white font-bold text-sm truncate max-w-[280px] sm:max-w-[400px]">
              {hotspot.title}
            </h3>
          </div>
          <button 
            onClick={onClose}
            // WHY: 阻止指標按下事件氣泡傳遞，以免點擊關閉按鈕時觸發拖曳視窗行為
            onPointerDown={(e) => e.stopPropagation()}
            className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors cursor-pointer relative z-10"
          >
            <X size={16} />
          </button>
        </div>

        {/* Media or Card visuals */}
        {hotspot.type === 'card' && hotspot.imageUrl && (
          <div 
            className={`w-full overflow-hidden relative border-b border-slate-800/60 flex items-center justify-center bg-slate-950 shrink-0 ${
              size ? '' : (previewMode ? 'h-36' : 'h-48 sm:h-64')
            }`}
            style={{
              // WHY: 在拉大視窗時等比例縮放圖片，將高度設為寬度的比例（預覽模式 37.5%，一般模式 45%），並以總高度' 45% 作為最大值防止溢出
              height: size 
                ? `${Math.min(size.height * 0.45, size.width * (previewMode ? 0.375 : 0.45))}px`
                : undefined
            }}
          >
            <img 
              src={hotspot.imageUrl} 
              alt={hotspot.title} 
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        {/* YouTube Video Embed inside modal */}
        {hotspot.type === 'youtube' && hotspot.youtubeId && (
          <div className="aspect-video w-full bg-black border-b border-slate-800/60 relative">
            <iframe
              id="youtube-player"
              src={`https://www.youtube.com/embed/${hotspot.youtubeId}?autoplay=1`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            ></iframe>
          </div>
        )}

        {/* Portal preview (edit mode): show target scene info without teleporting */}
        {hotspot.type === 'link' && (
          <div className="p-5 space-y-3 border-b border-slate-800/60">
            {targetScene ? (
              <div className="flex items-center gap-3 bg-slate-950 border border-emerald-500/30 rounded-xl p-3">
                <img
                  src={targetScene.imageUrl}
                  alt={targetScene.name}
                  className="w-24 h-16 object-cover rounded-lg border border-slate-700 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wide">傳送目標場景</p>
                  <p className="text-sm text-white font-bold truncate mt-0.5">{targetScene.name}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{targetScene.hotspots.length} 個標註點</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-500">⚠️ 尚未指定目標場景，或目標場景已被刪除。</p>
            )}
            <button
              onClick={() => {
                if (hotspot.targetSceneId) {
                  onTeleport(hotspot.targetSceneId);
                  onClose();
                }
              }}
              disabled={!targetScene}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Navigation size={13} className="rotate-45" />
              立即前往該場景
            </button>
          </div>
        )}

        {/* Scrollable Description details */}
        {hotspot.content && (
          <div 
            className="p-5 overflow-y-auto shrink text-sm leading-relaxed text-slate-300 whitespace-pre-wrap flex-1"
            style={{
              maxHeight: size ? undefined : (previewMode ? '140px' : '250px')
            }}
          >
            {hotspot.content}
          </div>
        )}

        {/* Footer controls standard */}
        <div className="bg-slate-950 px-4 py-3 border-t border-slate-800/80 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 font-mono">
            {hotspot.type === 'note' && '純文字註釋標記'}
            {hotspot.type === 'card' && '精采圖卡導覽'}
            {hotspot.type === 'youtube' && 'YouTube 互動視訊'}
            {hotspot.type === 'link' && '傳送門預覽（編輯模式）'}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            關閉視窗
          </button>
        </div>

        {/* Resize Handles */}
        {/* Right border drag handle */}
        <div 
          onPointerDown={handleResizeStart('r')}
          className="absolute top-0 right-0 w-2.5 h-full cursor-col-resize z-50 bg-transparent select-none"
          title="左右拉伸"
        />
        {/* Bottom border drag handle */}
        <div 
          onPointerDown={handleResizeStart('b')}
          className="absolute bottom-0 left-0 w-full h-2.5 cursor-row-resize z-50 bg-transparent select-none"
          title="上下拉伸"
        />
        {/* Bottom-right corner drag handle and decorative visual grip */}
        <div 
          onPointerDown={handleResizeStart('se')}
          className="absolute bottom-0 right-0 w-5 h-5 cursor-se-resize z-50 bg-transparent select-none flex justify-end items-end p-0.5"
          title="對角拉伸"
        >
          {/* Subtle resize grip diagonal lines */}
          <svg width="8" height="8" viewBox="0 0 8 8" className="text-slate-500 pointer-events-none opacity-50 select-none">
            <line x1="8" y1="0" x2="0" y2="8" stroke="currentColor" strokeWidth="1" />
            <line x1="8" y1="3" x2="3" y2="8" stroke="currentColor" strokeWidth="1" />
            <line x1="8" y1="6" x2="6" y2="8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
      </div>
    </div>
  );
}
