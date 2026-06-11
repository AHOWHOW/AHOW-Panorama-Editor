/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Hotspot, Scene, LibraryItem } from '../types';
import HotspotContentViewer from './HotspotContentViewer';
import HotspotEditor from './HotspotEditor';
import { 
  Info, 
  MapPin, 
  Youtube, 
  StickyNote, 
  Navigation, 
  Rotate3d, 
  Plus, 
  MousePointerClick,
  Maximize2,
  Minimize2,
  Trash,
  Sun
} from 'lucide-react';

interface PanoramicViewerProps {
  scene: Scene;
  scenes: Scene[];
  isEditingMode: boolean;
  activeHotspotId: string | null;
  previewHotspot: { yaw: number; pitch: number } | null;
  onAddHotspotRequested: (yaw: number, pitch: number) => void;
  onHotspotClicked: (hotspot: Hotspot) => void;
  onRemoveHotspot?: (id: string) => void;
  onSceneChange: (sceneId: string) => void;
  onFullscreenChange?: (isFullscreen: boolean) => void;
  viewingHotspot: Hotspot | null;
  onCloseViewingHotspot: () => void;
  // 全螢幕編輯支援 props
  editingHotspot?: Partial<Hotspot> | null;
  libraryItems?: LibraryItem[];
  onSaveLibraryItem?: (item: LibraryItem) => void;
  onDeleteLibraryItem?: (id: string) => void;
  onSaveHotspot?: (hotspot: Hotspot) => void;
  onCancelEditingHotspot?: () => void;
  onBatchSaveItems?: (items: LibraryItem[]) => void;
}

interface ProjectedHotspot extends Hotspot {
  x: number;
  y: number;
  visible: boolean;
}

export default function PanoramicViewer({
  scene,
  scenes,
  isEditingMode,
  activeHotspotId,
  previewHotspot,
  onAddHotspotRequested,
  onHotspotClicked,
  onRemoveHotspot,
  onSceneChange,
  onFullscreenChange,
  viewingHotspot,
  onCloseViewingHotspot,
  editingHotspot,
  libraryItems,
  onSaveLibraryItem,
  onDeleteLibraryItem,
  onSaveHotspot,
  onCancelEditingHotspot,
  onBatchSaveItems,
}: PanoramicViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // ThreeJS core references
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const threeSceneRef = useRef<THREE.Scene | null>(null);
  const sphereMeshRef = useRef<THREE.Mesh | null>(null);
  const textureLoaderRef = useRef<THREE.TextureLoader>(new THREE.TextureLoader());
  const textureRef = useRef<THREE.Texture | null>(null);

  // Viewer state
  const [yaw, setYaw] = useState<number>(0); // Horizontal angle (radians)
  const [pitch, setPitch] = useState<number>(0); // Vertical angle (radians)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [projectedPreview, setProjectedPreview] = useState<{ x: number; y: number; visible: boolean } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorLoading, setErrorLoading] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [exposure, setExposure] = useState<number>(1.25); // Default exposure level (1.25 for a brighter look)
  const [isFullscreen, setIsFullscreen] = useState(false);

  // References for drag calculations (to avoid stale React state in event listeners)
  const isDraggingRef = useRef(false);
  // Holds the latest projection function so the render loop never calls a stale closure
  const projectRef = useRef<() => void>(() => {});
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const previousPointerPosition = useRef({ x: 0, y: 0 });
  const dragStartTime = useRef(0);
  const dragStartPos = useRef({ x: 0, y: 0 });

  // Update refs to synchronize with state
  useEffect(() => {
    yawRef.current = yaw;
    pitchRef.current = pitch;
  }, [yaw, pitch]);

  // Track fullscreen state (native fullscreen exit / Esc key both collapse)
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  // Notify parent so external panels (e.g. hotspot editor) can float above
  useEffect(() => {
    onFullscreenChange?.(isFullscreen);
  }, [isFullscreen]);

  const toggleFullscreen = () => {
    if (isFullscreen) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    } else {
      // CSS 滿版覆蓋為主，原生全螢幕為加分（部分嵌入環境會拒絕）
      setIsFullscreen(true);
      containerRef.current?.requestFullscreen?.()?.catch(() => {});
    }
  };

  // Update material color and exposure
  useEffect(() => {
    if (sphereMeshRef.current) {
      const mat = sphereMeshRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        if (mat.map) {
          mat.color.setRGB(exposure, exposure, exposure);
        } else {
          mat.color.setHex(0x1e293b);
        }
        mat.needsUpdate = true;
      }
    }
  }, [exposure, scene.id]);

  // Hook resize observer to keep canvas responsive
  useEffect(() => {
    if (!containerRef.current) return;

    const updateSize = () => {
      if (containerRef.current) {
        const { clientWidth, clientHeight } = containerRef.current;
        setContainerSize({ width: clientWidth, height: clientHeight });
        
        if (cameraRef.current && rendererRef.current) {
          cameraRef.current.aspect = clientWidth / clientHeight;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(clientWidth, clientHeight);
        }
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });
    
    resizeObserver.observe(containerRef.current);
    updateSize(); // initial call

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Initialize ThreeJS Scene
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 500;

    // Create scene
    const threeScene = new THREE.Scene();
    threeSceneRef.current = threeScene;

    // Create camera looking from the inside center (0,0,0)
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1200);
    camera.position.set(0, 0, 0);
    cameraRef.current = camera;

    // Create renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // Create inverted sphere geometry
    const geometry = new THREE.SphereGeometry(500, 64, 40);
    geometry.scale(-1, 1, 1); // Flip inside-out so texture maps onto internal sides

    // Placehold/Default material
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: false,
      opacity: 1.0
    });

    const sphereMesh = new THREE.Mesh(geometry, material);
    threeScene.add(sphereMesh);
    sphereMeshRef.current = sphereMesh;

    // Trigger texture loading initially for current scene
    loadCurrentSceneTexture();

    // Render loop helper
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (cameraRef.current && threeSceneRef.current && rendererRef.current) {
        // Calculate camera target orientation based on yaw and pitch
        const target = new THREE.Vector3();
        // Clamping vertical look limits to prevent gimbal lock at exact poles
        const clampedPitch = Math.max(-Math.PI / 2 + 0.02, Math.min(Math.PI / 2 - 0.02, pitchRef.current));
        
        target.x = 500 * Math.cos(clampedPitch) * Math.sin(yawRef.current);
        target.y = 500 * Math.sin(clampedPitch);
        target.z = 500 * Math.cos(clampedPitch) * Math.cos(yawRef.current);

        cameraRef.current.lookAt(target);
        rendererRef.current.render(threeSceneRef.current, cameraRef.current);

        // Project existing hotspots to 2D screen coordinates (via ref to avoid stale closure)
        projectRef.current();
      }
    };

    animate();

    // Cleanups
    return () => {
      cancelAnimationFrame(animationFrameId);
      geometry.dispose();
      material.dispose();
      if (textureRef.current) {
        textureRef.current.dispose();
      }
      renderer.dispose();
    };
  }, []);

  // Update texture when scene changes
  useEffect(() => {
    loadCurrentSceneTexture();
  }, [scene.imageUrl, scene.id]);

  const loadCurrentSceneTexture = () => {
    if (!sphereMeshRef.current) return;
    setLoading(true);
    setErrorLoading(null);

    const applyTexture = (texture: THREE.Texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;

      const mesh = sphereMeshRef.current;
      if (mesh) {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (mat.map) {
          mat.map.dispose();
        }
        mat.map = texture;
        mat.color.setRGB(exposure, exposure, exposure); // Set exposure multiplier
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.needsUpdate = true;
        textureRef.current = texture;
      }
      setLoading(false);
    };

    const url = scene.imageUrl;
    if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('http') || url.startsWith('https')) {
      textureLoaderRef.current.load(
        url,
        (texture) => {
          applyTexture(texture);
        },
        undefined,
        (err) => {
          console.error("Failed to load 360 texture", err);
          setErrorLoading("無法載入全景影像。請確保上傳的檔案格式正確，或檢查 URL 連結是否有效。");
          setLoading(false);
        }
      );
    } else {
      // Fallback color if something is weird
      const mesh = sphereMeshRef.current;
      if (mesh) {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.map = null;
        mat.color.setHex(0x1e293b);
        mat.transparent = true;
        mat.opacity = 0.95;
        mat.needsUpdate = true;
      }
      setLoading(false);
    }
  };

  // Projection logic helper (projects 3D sphere points into 2D screen absolute coords)
  const projectHotspotsAndPreview = () => {
    if (!cameraRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || containerSize.width;
    const height = containerRef.current.clientHeight || containerSize.height;
    
    if (width === 0 || height === 0) return;

    const tempV = new THREE.Vector3();

    // 1. Project scene hotspots
    const proj: ProjectedHotspot[] = scene.hotspots.map((h) => {
      // Calculate 3D sphere layout coordinates
      tempV.set(
        500 * Math.cos(h.pitch) * Math.sin(h.yaw),
        500 * Math.sin(h.pitch),
        500 * Math.cos(h.pitch) * Math.cos(h.yaw)
      );

      // Project into normalized device coordinates (NDC) [-1, 1] relative to camera
      tempV.project(cameraRef.current!);

      // check if point lies in front hemisphere (dot product can be checked via projection Z coordinate)
      // tempV.z <= 1 means it is positioned in front of the camera plane
      const isVisibleInFront = tempV.z <= 1;

      // Map NDC to 2D screen pixels
      const px = (tempV.x * 0.5 + 0.5) * width;
      const py = (-(tempV.y * 0.5) + 0.5) * height;

      return {
        ...h,
        x: px,
        y: py,
        visible: isVisibleInFront,
      };
    });

    setProjectedHotspots((prev) => {
      if (
        prev.length === proj.length &&
        prev.every((p, i) => {
          const n = proj[i];
          return (
            p.id === n.id &&
            p.visible === n.visible &&
            p.title === n.title &&
            p.type === n.type &&
            p.content === n.content &&
            p.imageUrl === n.imageUrl &&
            p.youtubeId === n.youtubeId &&
            p.targetSceneId === n.targetSceneId &&
            Math.abs(p.x - n.x) < 0.5 &&
            Math.abs(p.y - n.y) < 0.5
          );
        })
      ) {
        return prev; // unchanged — skip re-render
      }
      return proj;
    });

    // 2. Project preview hotspot (the unsaved cursor where user wants to add a bubble)
    if (previewHotspot) {
      tempV.set(
        500 * Math.cos(previewHotspot.pitch) * Math.sin(previewHotspot.yaw),
        500 * Math.sin(previewHotspot.pitch),
        500 * Math.cos(previewHotspot.pitch) * Math.cos(previewHotspot.yaw)
      );
      tempV.project(cameraRef.current);
      const isVisibleInFront = tempV.z <= 1;
      const px = (tempV.x * 0.5 + 0.5) * width;
      const py = (-(tempV.y * 0.5) + 0.5) * height;

      setProjectedPreview((prev) => {
        if (
          prev &&
          prev.visible === isVisibleInFront &&
          Math.abs(prev.x - px) < 0.5 &&
          Math.abs(prev.y - py) < 0.5
        ) {
          return prev;
        }
        return { x: px, y: py, visible: isVisibleInFront };
      });
    } else {
      setProjectedPreview((prev) => (prev === null ? prev : null));
    }
  };

  // Keep the render loop pointed at the freshest projection closure (scene, previewHotspot, size)
  projectRef.current = projectHotspotsAndPreview;

  // Handle Drag / Rotation controls (Pointer events supporting Desktop and Mobile)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (loading || !containerRef.current) return;
    
    setIsDragging(true);
    isDraggingRef.current = true;
    previousPointerPosition.current = { x: e.clientX, y: e.clientY };
    dragStartTime.current = Date.now();
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    
    try {
      containerRef.current.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture can fail for synthetic/secondary pointers; dragging still works without it
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;

    const deltaX = e.clientX - previousPointerPosition.current.x;
    const deltaY = e.clientY - previousPointerPosition.current.y;

    previousPointerPosition.current = { x: e.clientX, y: e.clientY };

    // Apply speed factor
    const speed = 0.003;
    setYaw((prev) => prev - deltaX * speed);
    setPitch((prev) => {
      const nextPitch = prev + deltaY * speed;
      // Clamp vertical camera angle so viewer can't flip upside down
      return Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, nextPitch));
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    setIsDragging(false);
    isDraggingRef.current = false;
    
    if (containerRef.current) {
      try {
        containerRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore: capture may not have been established
      }
    }

    // Determine if this was a quick click rather than a dragging motion
    const touchDeltaX = Math.abs(e.clientX - dragStartPos.current.x);
    const touchDeltaY = Math.abs(e.clientY - dragStartPos.current.y);
    const timeElapsed = Date.now() - dragStartTime.current;

    // If moved less than 5 pixels and quick, treat as a coordinate select click
    if (touchDeltaX < 6 && touchDeltaY < 6 && timeElapsed < 300) {
      // WHY: 避免點選已存在的標註針點、選單按鈕、或輸入表單元件時，誤觸底層 360 畫布的新增標註點事件
      const target = e.target as HTMLElement;
      if (
        target && 
        (target.closest('[id^="hotspot-"]') || 
         target.closest('button') || 
         target.closest('input') || 
         target.closest('select') || 
         target.closest('textarea'))
      ) {
        return;
      }
      handleCanvasClick(e);
    }
  };

  // Convert click coordinates on canvas to spherical (yaw, pitch) coordinates
  const handleCanvasClick = (e: React.PointerEvent) => {
    if (!rendererRef.current || !cameraRef.current || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Coordinates in Normalized Device Space [-1, 1]
    const xNDC = (mouseX / rect.width) * 2 - 1;
    const yNDC = -(mouseY / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(xNDC, yNDC), cameraRef.current);

    if (sphereMeshRef.current) {
      const intersects = raycaster.intersectObject(sphereMeshRef.current);
      if (intersects.length > 0) {
        // Point on mesh (vector length is radius 500)
        // Normalize coordinates to unit sphere
        const point = intersects[0].point.clone().normalize();

        // Calculate Yaw and Pitch from unit coordinates
        // y = sin(pitch) => pitch = asin(y)
        // x = cos(pitch)*sin(yaw), z = cos(pitch)*cos(yaw) => yaw = atan2(x, z)
        const clickedPitch = Math.asin(point.y);
        const clickedYaw = Math.atan2(point.x, point.z);

        onAddHotspotRequested(clickedYaw, clickedPitch);
      }
    }
  };

  // Handles mouse zoom
  const handleWheel = (e: React.WheelEvent) => {
    if (loading || !cameraRef.current) return;
    
    const zoomIntensity = 0.05;
    const camera = cameraRef.current;
    
    let fov = camera.fov + e.deltaY * zoomIntensity;
    fov = Math.max(30, Math.min(100, fov)); // clamp fov between 30 and 100 degrees
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };

  // Quick helper to fetch hotspot visual icons
  const getHotspotIcon = (type: string, isSelected: boolean) => {
    const size = isSelected ? 24 : 18;
    const color = isSelected ? 'text-white' : 'text-slate-100';
    
    switch (type) {
      case 'note':
        return <StickyNote size={size} className={color} />;
      case 'card':
        return <Info size={size} className={color} />;
      case 'youtube':
        return <Youtube size={size} className="text-red-500 fill-red-500" />;
      case 'link':
        return <Navigation size={size} className={`${color} rotate-45`} />;
      default:
        return <MapPin size={size} className={color} />;
    }
  };

  const getHotspotColorClass = (type: string, isSelected: boolean) => {
    if (isSelected) {
      return 'bg-blue-600 ring-4 ring-white animate-pulse border border-white';
    }
    
    switch (type) {
      case 'note':
        return 'bg-amber-500 hover:bg-amber-600 hover:scale-110 shadow-lg';
      case 'card':
        return 'bg-indigo-500 hover:bg-indigo-600 hover:scale-110 shadow-lg';
      case 'youtube':
        return 'bg-slate-900 border-2 border-red-500 hover:bg-black hover:scale-110 shadow-lg';
      case 'link':
        return 'bg-emerald-500 hover:bg-emerald-600 hover:scale-110 ring-2 ring-emerald-300 ring-offset-2 ring-offset-slate-900';
      default:
        return 'bg-blue-500 hover:bg-blue-600 hover:scale-110 shadow-lg';
    }
  };

  return (
    <div 
      id="panoramic-viewer-container"
      ref={containerRef}
      className={`bg-slate-950 overflow-hidden shadow-2xl select-none cursor-grab active:cursor-grabbing ${
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none'
          : 'relative w-full h-full min-h-[460px] md:min-h-[600px] rounded-xl border border-slate-800'
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* 360 Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm z-30 transition-all">
          <div className="relative w-16 h-16">
            <div className="absolute border-4 border-t-blue-500 border-r-transparent border-b-slate-800 border-l-transparent rounded-full w-full h-full animate-spin"></div>
            <Rotate3d className="absolute inset-0 m-auto text-blue-400 animate-pulse" size={28} />
          </div>
          <p className="mt-4 text-slate-200 font-medium text-sm animate-pulse tracking-wide">載入 360° 場景中...</p>
        </div>
      )}

      {/* Error Message Overlay */}
      {errorLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md z-30 p-6 text-center">
          <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-xl max-w-md">
            <h3 className="text-red-400 font-bold text-lg mb-2">載入錯誤</h3>
            <p className="text-slate-300 text-sm">{errorLoading}</p>
            <button 
              onClick={loadCurrentSceneTexture}
              className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              重新整理
            </button>
          </div>
        </div>
      )}

      {/* HTML Overlay Hotspots */}
      {!loading && !errorLoading && projectedHotspots.map((hs) => {
        if (!hs.visible) return null;

        const isSelected = activeHotspotId === hs.id;
        
        // Prevent clicking elements triggers drag events on the canvas
        const preventAndCallback = (e: React.MouseEvent) => {
          e.stopPropagation();
          onHotspotClicked(hs);
        };

        const deleteAndCallback = (e: React.MouseEvent) => {
          e.stopPropagation();
          if (onRemoveHotspot) {
            onRemoveHotspot(hs.id);
          }
        };

        return (
          <div
            key={hs.id}
            id={`hotspot-${hs.id}`}
            // WHY: 阻止所有指標與點擊事件氣泡傳遞，防止在標註針點上操作時誤觸全景容器的「新增標註點」流程
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              left: `${hs.x}px`,
              top: `${hs.y}px`,
              transform: 'translate(-50%, -50%)',
              zIndex: isSelected ? 20 : 10,
            }}
            className="group"
          >
            {/* Visual Icon Pin */}
            <button
              onClick={preventAndCallback}
              onPointerDown={(e) => e.stopPropagation()} // Stop propagation so canvas drag doesn't engage
              className={`flex items-center justify-center w-10 h-10 rounded-full transition-transform duration-200 cursor-pointer ${getHotspotColorClass(hs.type, isSelected)}`}
              title={hs.title}
            >
              {getHotspotIcon(hs.type, isSelected)}
            </button>

            {/* Quick delete button visible in editor mode on hover */}
            {isEditingMode && onRemoveHotspot && (
              <button
                onClick={deleteAndCallback}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute -top-3 -right-3 hidden group-hover:flex items-center justify-center w-5.5 h-5.5 bg-red-600 hover:bg-red-700 text-white rounded-full transition-colors opacity-0 group-hover:opacity-100 shadow border border-slate-800 cursor-pointer z-30"
                title="刪除標註"
              >
                <Trash size={12} />
              </button>
            )}

            {/* Label Hover Bubble preview */}
            <div 
              className={`absolute top-11 left-1/2 -translate-x-1/2 w-max max-w-[200px] pointer-events-none transition-all duration-200 bg-slate-900/95 text-xs text-white px-2.5 py-1.5 rounded-lg border border-slate-700/60 shadow-xl opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0`}
            >
              <p className="font-semibold truncate text-[13px]">{hs.title}</p>
              {hs.type === 'link' && hs.targetSceneId && (
                <p className="text-[11px] text-emerald-400 mt-0.5 truncate">
                  传送至: {scenes.find(s => s.id === hs.targetSceneId)?.name || '未指定場景'}
                </p>
              )}
              {hs.type === 'youtube' && (
                <p className="text-[11px] text-red-400 mt-0.5 flex items-center gap-1">
                  <Youtube size={10} /> 點擊播放影片
                </p>
              )}
            </div>
          </div>
        );
      })}

      {/* Hotspot Preview Cursor (Unsaved Placement) */}
      {/* WHY: 只有在新增標註（沒有 activeHotspotId）時才顯示「新增點」的虛線預覽指標，避免在編輯現有標註時出現重疊的「新增點」指標造成誤解 */}
      {!loading && !errorLoading && !activeHotspotId && projectedPreview && projectedPreview.visible && (
        <div
          id="hotspot-preview-marker"
          style={{
            position: 'absolute',
            left: `${projectedPreview.x}px`,
            top: `${projectedPreview.y}px`,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 15,
          }}
          className="flex flex-col items-center"
        >
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 border-2 border-dashed border-white animate-pulse">
            <Plus size={20} className="text-white" />
          </div>
          <span className="mt-1.5 px-2 py-0.5 bg-blue-600 text-[10px] font-bold text-white uppercase tracking-wider rounded shadow-md whitespace-nowrap">
            新增點
          </span>
        </div>
      )}

      {/* Ambient Compass UI controls */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none z-20">
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/80 backdrop-blur-md rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300">
          <Rotate3d size={13} className="text-blue-400 animate-spin-slow" />
          <span>Yaw: {Math.round((yaw * 180) / Math.PI) % 360}°</span>
          <span className="text-slate-600">|</span>
          <span>Pitch: {Math.round((pitch * 180) / Math.PI)}°</span>
        </div>
      </div>

      {/* Editor Instruction banner */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-md rounded-full border border-slate-800/80 px-4 py-2 flex items-center gap-2 pointer-events-none text-xs text-slate-300 shadow-xl z-20">
        <MousePointerClick size={14} className="text-blue-400" />
        {isEditingMode ? (
          <span>🖱️ 拖曳可環顧 | 點擊球面上任意位置可<strong>放置新標註</strong></span>
        ) : (
          <span>🖱️ 拖曳可環顧 | 滾輪縮放 | 點擊標註可進行互動</span>
        )}
      </div>

      {/* Scene Heading */}
      <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
        <button
          type="button"
          onClick={toggleFullscreen}
          onPointerDown={(e) => e.stopPropagation()}
          title={isFullscreen ? '離開全螢幕 (Esc)' : '全螢幕檢視 360 空間'}
          className="p-2 bg-slate-900/90 backdrop-blur-md rounded-lg border border-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800 shadow-xl cursor-pointer pointer-events-auto transition-colors"
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
        <div className="bg-slate-900/90 backdrop-blur-md rounded-lg border border-slate-800/80 px-4 py-2 pointer-events-auto text-xs text-white shadow-xl flex items-center gap-2 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="max-w-[150px] truncate">{scene.name}</span>
        </div>
      </div>

      {/* Exposure / Brightness Slider */}
      <div 
        className="absolute top-16 right-4 bg-slate-900/95 backdrop-blur-md rounded-xl border border-slate-800/80 p-3 shadow-xl z-20 flex flex-col gap-1.5 pointer-events-auto w-48 transition-all"
        onPointerDown={(e) => e.stopPropagation()} // Stop propagation so canvas drag doesn't engage
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
          <div className="flex items-center gap-1">
            <Sun size={12} className="text-amber-400 animate-pulse" />
            <span>畫質亮度補償</span>
          </div>
          <span className="font-mono text-[10px] text-blue-400">{Math.round(exposure * 100)}%</span>
        </div>
        <input 
          type="range"
          min="0.5"
          max="2.5"
          step="0.05"
          value={exposure}
          onChange={(e) => setExposure(parseFloat(e.target.value))}
          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <div className="flex justify-between text-[9px] text-slate-400 font-medium">
          <span>對比暗</span>
          <button 
            type="button"
            onClick={() => setExposure(1.25)}
            className="text-blue-500 hover:text-blue-400 font-bold transition-colors cursor-pointer"
          >
            重置(125%)
          </button>
          <span>高光亮</span>
        </div>
      </div>

      {/* POPUP: Floating detail multmedia modal for Notes, Cards or YouTube streams */}
      {/* WHY: 放置於全景容器內部，以確保瀏覽器切換為 Native Fullscreen 時，此彈窗依然能正常渲染在最上層 */}
      {viewingHotspot && (
        <HotspotContentViewer
          hotspot={viewingHotspot}
          scenes={scenes}
          previewMode={isEditingMode}
          onClose={onCloseViewingHotspot}
          onTeleport={onSceneChange}
        />
      )}

      {/* FLOATING EDITOR IN FULLSCREEN */}
      {/* WHY: 在全螢幕編輯模式下，將編輯器置於全景容器中浮動顯示，確保不被全螢幕遮蔽 */}
      {isFullscreen && editingHotspot && libraryItems && onSaveLibraryItem && onDeleteLibraryItem && onSaveHotspot && onCancelEditingHotspot && (
        <div 
          onPointerDown={(e) => e.stopPropagation()} // WHY: 阻止指標事件氣泡傳遞，防止點擊編輯器時觸發背景 360 畫面旋轉
          className="fixed top-4 right-4 bottom-4 w-[380px] max-w-[92vw] z-[60] overflow-y-auto p-3 flex flex-col gap-4 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl shadow-2xl pointer-events-auto"
        >
          <HotspotEditor
            key={editingHotspot.id || `new_${editingHotspot.yaw}_${editingHotspot.pitch}`}
            hotspot={editingHotspot}
            scenes={scenes}
            currentSceneId={scene.id}
            libraryItems={libraryItems}
            onSaveLibraryItem={onSaveLibraryItem}
            onDeleteLibraryItem={onDeleteLibraryItem}
            onSave={onSaveHotspot}
            onCancel={onCancelEditingHotspot}
            onBatchSaveItems={onBatchSaveItems}
          />
        </div>
      )}
    </div>
  );
}
