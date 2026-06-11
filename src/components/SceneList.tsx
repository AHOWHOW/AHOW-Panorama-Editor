/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Scene, ProceduralType } from '../types';
import { 
  FolderOpen, 
  Plus, 
  Trash, 
  Edit3, 
  Upload, 
  Compass, 
  Eye, 
  Globe, 
  HelpCircle,
  AlertTriangle,
  Rotate3d
} from 'lucide-react';
import { generateProceduralTexture } from '../utils/proceduralTextures';

interface SceneListProps {
  scenes: Scene[];
  activeSceneId: string;
  onSceneSelected: (id: string) => void;
  onSceneAdded: (name: string, imageUrl: string, isProcedural: boolean, proceduralType?: ProceduralType) => void;
  onSceneDeleted: (id: string) => void;
  onSceneRenamed: (id: string, newName: string) => void;
}

export default function SceneList({
  scenes,
  activeSceneId,
  onSceneSelected,
  onSceneAdded,
  onSceneDeleted,
  onSceneRenamed,
}: SceneListProps) {
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  
  const [dragOver, setDragOver] = useState(false);
  const [errorText, setErrorText] = useState('');

  // Preset web locations for user to import instantly
  const presetOptions = [
    { 
      name: '綠茵景觀公園 (Park Sunset)', 
      url: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/2294472375_b9a84c7d35_k.jpg',
      desc: 'ThreeJS 經典夕陽湖畔公園' 
    },
    { 
      name: '寧靜高山湖水 (Mountain Lake)', 
      url: 'https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg',
      desc: '廣闊高山湖泊，水色如藍' 
    }
  ];

  const handleEditStart = (scene: Scene, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSceneId(scene.id);
    setEditName(scene.name);
  };

  const handleEditSave = (id: string, e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim()) {
      onSceneRenamed(id, editName.trim());
    }
    setEditingSceneId(null);
  };

  // Convert uploaded custom 360 photo to data URL
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      process360File(file);
    }
  };

  const process360File = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorText('請上傳正確的 360 圖片檔案 (JPG、PNG 等)');
      return;
    }
    setErrorText('');
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const base64Url = event.target.result as string;
        // Automatically fetch prefix or prompt scene name from file name
        const displayName = file.name.substring(0, file.name.lastIndexOf('.')) || '新場景';
        onSceneAdded(displayName, base64Url, false);
        setIsAddingCustom(false);
        setCustomName('');
        setCustomUrl('');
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
      process360File(file);
    }
  };

  const handleAddFromUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) {
      setErrorText('請提供圖片網址');
      return;
    }
    if (!customName.trim()) {
      setErrorText('請輸入場景名稱');
      return;
    }
    onSceneAdded(customName.trim(), customUrl.trim(), false);
    setIsAddingCustom(false);
    setCustomName('');
    setCustomUrl('');
    setErrorText('');
  };

  const handleAddProceduralRoom = (roomType: ProceduralType, titleName: string) => {
    const url = generateProceduralTexture(roomType);
    onSceneAdded(titleName, url, true, roomType);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4.5 shadow-xl flex flex-col h-full gap-4">
      {/* List Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <FolderOpen size={16} className="text-blue-400" />
          <h3 className="text-white font-bold text-sm">導覽場景管理 (Scenes)</h3>
        </div>
        <span className="text-[10px] bg-slate-800 px-2.5 py-0.5 font-semibold text-slate-400 rounded-full">
          {scenes.length} 個場景
        </span>
      </div>

      {/* Main Scenes List */}
      <div className="space-y-2 max-h-[220px] md:max-h-[350px] overflow-y-auto pr-1">
        {scenes.map((s) => {
          const isActive = s.id === activeSceneId;
          const isSelectedForRename = editingSceneId === s.id;

          return (
            <div
              key={s.id}
              onClick={() => onSceneSelected(s.id)}
              className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-blue-600/10 border-blue-500/70 text-white shadow-md'
                  : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/40 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {/* Scene Icon / Thumbnail */}
                <div className="relative w-10 h-10 rounded overflow-hidden bg-slate-900 border border-slate-800 shrink-0 flex items-center justify-center">
                  {s.isProcedural ? (
                    <Rotate3d size={16} className="text-purple-400 animate-pulse" />
                  ) : (
                    <Globe size={16} className="text-emerald-400" />
                  )}
                  {s.imageUrl.startsWith('data:') && (
                    <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                      <span className="text-[8px] bg-slate-900/90 text-slate-300 px-1 rounded scale-90">LOCAL</span>
                    </div>
                  )}
                </div>

                {/* Name / Rename Input */}
                <div className="min-w-0 flex-1">
                  {isSelectedForRename ? (
                    <form 
                      onSubmit={(e) => handleEditSave(s.id, e)} 
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="bg-slate-900 text-white text-xs px-2 py-1 rounded border border-blue-500 focus:outline-none w-full"
                        autoFocus
                      />
                      <button 
                        type="submit" 
                        className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded cursor-pointer"
                      >
                        儲存
                      </button>
                    </form>
                  ) : (
                    <div>
                      <p className="font-bold text-xs truncate">{s.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {s.hotspots.length} 個標註門 • {s.isProcedural ? '系統生成 3D' : '全景相片'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              {!isSelectedForRename && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleEditStart(s, e)}
                    className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
                    title="重新命名"
                  >
                    <Edit3 size={13} />
                  </button>
                  {scenes.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSceneDeleted(s.id);
                      }}
                      className="p-1 hover:bg-red-950/50 rounded text-slate-400 hover:text-red-400 cursor-pointer"
                      title="刪除場景"
                    >
                      <Trash size={13} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Scene Block */}
      <div className="pt-3 border-t border-slate-800">
        <label className="block text-xs font-bold text-slate-300 mb-2">
          👉 擴充新 360 度全景 (Expand Tour)
        </label>
        
        {/* Toggle Adding Panel */}
        {!isAddingCustom ? (
          <div className="space-y-2">
            <button
              onClick={() => setIsAddingCustom(true)}
              className="w-full bg-slate-950 hover:bg-slate-800/80 text-blue-400 hover:text-blue-300 font-semibold py-2 px-3 rounded-lg border border-slate-800 hover:border-slate-700 text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-inner"
            >
              <Plus size={14} />
              <span>上傳我自己的 360 照片 或 URL</span>
            </button>

            {/* Quick procedural Room anchors */}
            <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-800/50">
              <button
                onClick={() => handleAddProceduralRoom('lobby', `智慧接待大廳-${Date.now().toString().slice(-4)}`)}
                className="bg-slate-950 hover:bg-slate-800/50 text-slate-300 hover:text-white py-1.5 px-2 rounded-lg border border-slate-800 hover:border-slate-700 text-[10px] font-medium transition-all text-center cursor-pointer"
              >
                + 接待大廳
              </button>
              <button
                onClick={() => handleAddProceduralRoom('conference', `商務會議室-${Date.now().toString().slice(-4)}`)}
                className="bg-slate-900 hover:bg-slate-800/50 text-slate-300 hover:text-white py-1.5 px-2 rounded-lg border border-slate-850 hover:border-slate-700 text-[10px] font-medium transition-all text-center cursor-pointer"
              >
                + 會議大廳
              </button>
              <button
                onClick={() => handleAddProceduralRoom('tech-lab', `科技監控室-${Date.now().toString().slice(-4)}`)}
                className="bg-slate-950 hover:bg-slate-800/50 text-slate-300 hover:text-white py-1.5 px-2 rounded-lg border border-slate-800 hover:border-slate-700 text-[10px] font-medium transition-all text-center cursor-pointer"
              >
                + 科技機房
              </button>
            </div>
            <p className="text-[10px] text-slate-500 text-center select-none pt-0.5">
              一鍵生成自定義虛擬 3D 動態場景，方便即時標註串接！
            </p>
          </div>
        ) : (
          <div className="bg-slate-950/80 border border-slate-800/60 rounded-xl p-3 space-y-3.5">
            {/* Dragg and drop file area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-4 text-center transition-all flex flex-col items-center justify-center cursor-pointer ${
                dragOver 
                  ? 'border-blue-500 bg-blue-500/10' 
                  : 'border-slate-800 bg-slate-950 hover:border-slate-700'
              }`}
            >
              <input
                type="file"
                id="panorama-file-uploader"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <label 
                htmlFor="panorama-file-uploader" 
                className="w-full h-full cursor-pointer flex flex-col items-center justify-center space-y-1"
              >
                <Upload size={18} className="text-blue-400" />
                <p className="text-[11px] text-slate-300 font-bold">
                  拖放您的 360° 等距圓柱投影照片
                </p>
                <p className="text-[9px] text-slate-500">
                  或 <span className="text-blue-400 underline font-medium">點此上傳</span>
                </p>
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="h-px bg-slate-800 flex-1"></div>
              <span className="text-[9px] text-slate-500 uppercase font-semibold">或者貼上 URL 連結</span>
              <div className="h-px bg-slate-800 flex-1"></div>
            </div>

            {/* Direct URL import */}
            <form onSubmit={handleAddFromUrl} className="space-y-2">
              <div>
                <input
                  type="text"
                  placeholder="場景名稱 (例如: 首爾辦公室...)"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="以 http:// 開頭的 360 圖片網址"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Sample Preset URL chips */}
              <div className="space-y-1">
                <span className="text-[9px] text-slate-500 font-medium">✨ 免費開源 360 樣品:</span>
                <div className="flex flex-col gap-1">
                  {presetOptions.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setCustomName(opt.name);
                        setCustomUrl(opt.url);
                      }}
                      className="text-left py-1 px-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded text-[9px] text-slate-300 hover:text-white truncate cursor-pointer"
                      title={opt.desc}
                    >
                      💡 {opt.name}
                    </button>
                  ))}
                </div>
              </div>

              {errorText && (
                <p className="text-[10px] text-red-500 font-medium flex items-center gap-1">
                  <AlertTriangle size={10} /> {errorText}
                </p>
              )}

              <div className="flex items-center gap-1.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCustom(false);
                    setCustomName('');
                    setCustomUrl('');
                    setErrorText('');
                  }}
                  className="flex-1 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-400 font-semibold rounded-lg text-[10px] transition-colors cursor-pointer text-center"
                >
                  返回
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-[10px] transition-all cursor-pointer text-center"
                >
                  匯入場景
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
