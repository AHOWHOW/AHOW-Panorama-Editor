/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ProceduralType } from '../types';

export function generateProceduralTexture(type: ProceduralType): string {
  const width = 2048;
  const height = 1024;
  
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) return '';

  // Clear background
  ctx.fillStyle = '#0f172a'; // slate-900
  ctx.fillRect(0, 0, width, height);

  // Define colors based on room type
  let floorColorStart = '#1e293b'; // slate-800
  let floorColorEnd = '#0f172a'; // slate-900
  let wallColor = '#1e293b';
  let accentColor = '#3b82f6'; // blue-500
  let accentGlow = 'rgba(59, 130, 246, 0.4)';

  if (type === 'conference') {
    floorColorStart = '#27272a'; // zinc-800
    floorColorEnd = '#0d0d0e'; // zinc-950
    wallColor = '#18181b';
    accentColor = '#f59e0b'; // amber-500
    accentGlow = 'rgba(245, 158, 11, 0.4)';
  } else if (type === 'tech-lab') {
    floorColorStart = '#111827'; // gray-900
    floorColorEnd = '#030712'; // gray-950
    wallColor = '#0b0f19';
    accentColor = '#10b981'; // emerald-500
    accentGlow = 'rgba(16, 185, 129, 0.4)';
  }

  // Draw Ceiling area (Y: 0% to 30%)
  const ceilingGrad = ctx.createLinearGradient(0, 0, 0, height * 0.3);
  ceilingGrad.addColorStop(0, '#111827');
  ceilingGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = ceilingGrad;
  ctx.fillRect(0, 0, width, height * 0.3);

  // Draw Floor area (Y: 70% to 100%)
  const floorGrad = ctx.createLinearGradient(0, height * 0.7, 0, height);
  if (type === 'lobby') {
    floorGrad.addColorStop(0, '#334155');
    floorGrad.addColorStop(1, '#0f172a');
  } else if (type === 'conference') {
    floorGrad.addColorStop(0, '#451a03'); // wood tone start
    floorGrad.addColorStop(1, '#1c0a00'); // wood tone end
  } else {
    floorGrad.addColorStop(0, '#061512'); // tech floor start
    floorGrad.addColorStop(1, '#02120e');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, height * 0.7, width, height * 0.3);

  // Draw Floors Grid
  ctx.strokeStyle = accentGlow;
  ctx.lineWidth = 1;
  const numGridLines = 36;
  // Floor perspective lines radiating down
  for (let i = 0; i < numGridLines; i++) {
    const x = (i / numGridLines) * width;
    ctx.beginPath();
    ctx.moveTo(x, height * 0.7);
    // Radiate outward slightly
    const targetX = x + (x - width / 2) * 0.5;
    ctx.lineTo(targetX, height);
    ctx.stroke();
  }
  // Floor horizontal grid lines
  for (let y = height * 0.75; y <= height; y += (height * 0.05)) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Draw Ceiling grid or skylights
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  for (let i = 0; i < numGridLines; i++) {
    const x = (i / numGridLines) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height * 0.3);
    ctx.stroke();
  }

  // Draw Walls base structure (Y: 30% to 70%)
  const wallGrad = ctx.createLinearGradient(0, height * 0.3, 0, height * 0.7);
  wallGrad.addColorStop(0, wallColor);
  wallGrad.addColorStop(0.5, '#020617');
  wallGrad.addColorStop(1, wallColor);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, height * 0.3, width, height * 0.4);

  // Draw Horizontal Dividers (Molding / Trims)
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.shadowBlur = 10;
  ctx.shadowColor = accentColor;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.3);
  ctx.lineTo(width, height * 0.3);
  ctx.moveTo(0, height * 0.7);
  ctx.lineTo(width, height * 0.7);
  ctx.stroke();
  ctx.shadowBlur = 0; // reset shadow

  // Let's divide walls into 4 quadrants (North, East, South, West)
  const drawPanelBorder = (x: number) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, height * 0.3);
    ctx.lineTo(x, height * 0.7);
    ctx.stroke();
  };

  for (let i = 0; i <= 4; i++) {
    drawPanelBorder(i * 512);
  }

  // Add compass headings to each wall panel
  const headings = [
    { text: 'NORTH (北方)', x: 256 },
    { text: 'EAST (東方)', x: 768 },
    { text: 'SOUTH (南方)', x: 1280 },
    { text: 'WEST (西方)', x: 1792 }
  ];

  headings.forEach(h => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = 'bold 16px "JetBrains Mono", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(h.text, h.x, height * 0.34);
  });

  // DRAW SPECIFIC ROOM THEMES
  if (type === 'lobby') {
    // === LOBBY ===
    // NORTH Panel: Beautiful modern wooden reception desk
    ctx.fillStyle = '#475569';
    ctx.fillRect(100, height * 0.48, 312, height * 0.22); // Desk block
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#3b82f6';
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(100, height * 0.48, 312, 12); // Desk neon top rim
    ctx.shadowBlur = 0;

    // Text on Desk
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Inter", sans-serif';
    ctx.fillText('RECEPTION (接待台)', 256, height * 0.58);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px "Inter", sans-serif';
    ctx.fillText('👈 左方前往會議室 | 右方前往科技實驗室 👉', 256, height * 0.63);

    // EAST Panel: A large art canvas with mountain scenery
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 8;
    ctx.strokeRect(612, height * 0.38, 312, height * 0.25); // Frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(612, height * 0.38, 312, height * 0.25); // Canvas
    // Scenery inside frame
    const paintScenery = () => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(616, height * 0.39, 304, height * 0.24);
      // Mountains
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(616, height * 0.63);
      ctx.lineTo(700, height * 0.45);
      ctx.lineTo(780, height * 0.63);
      ctx.fill();
      
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(730, height * 0.63);
      ctx.lineTo(840, height * 0.42);
      ctx.lineTo(920, height * 0.63);
      ctx.fill();
      
      // Sun/Moon
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(880, height * 0.47, 18, 0, Math.PI * 2);
      ctx.fill();
    };
    paintScenery();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Inter", sans-serif';
    ctx.fillText('智慧展示畫廊 (Gallery)', 768, height * 0.67);

    // SOUTH Panel: Elevator doors with floor numbers
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1156, height * 0.4, 248, height * 0.3); // Outer frame
    ctx.fillStyle = '#64748b';
    ctx.fillRect(1166, height * 0.41, 110, height * 0.29); // Left Door
    ctx.fillRect(1284, height * 0.41, 108, height * 0.29); // Right Door
    // Door trim
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(1166, height * 0.41, 110, height * 0.29);
    ctx.strokeRect(1284, height * 0.41, 108, height * 0.29);
    
    // Floor indicators
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ef4444';
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('▼ G  360° Lobby', 1280, height * 0.38);
    ctx.shadowBlur = 0;

    // WEST Panel: Exit door looking out to trees
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6;
    ctx.strokeRect(1692, height * 0.38, 200, height * 0.32);
    // Drawing sky outside door
    ctx.fillStyle = '#075985';
    ctx.fillRect(1695, height * 0.385, 194, height * 0.315);
    // Draw minimalist green mountain/hill
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.arc(1792, height * 0.8, 120, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px "Inter", sans-serif';
    ctx.fillText('雙擊場景空白處可新增自訂標註！', 1792, height * 0.67);

  } else if (type === 'conference') {
    // === CONFERENCE ===
    // NORTH Panel: Interactive screen for presentation slides
    ctx.fillStyle = '#18181b';
    ctx.fillRect(70, height * 0.38, 372, height * 0.26);
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 8;
    ctx.strokeRect(70, height * 0.38, 372, height * 0.26);

    // Neon accent under screen
    ctx.shadowBlur = 10;
    ctx.shadowColor = accentColor;
    ctx.fillStyle = accentColor;
    ctx.fillRect(70, height * 0.38 + height * 0.26, 372, 6);
    ctx.shadowBlur = 0;

    // Slide mock data
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Inter", sans-serif';
    ctx.fillText('會議簡報 (Presentation)', 256, height * 0.44);
    ctx.fillStyle = '#10b981';
    ctx.font = '15px "JetBrains Mono", monospace';
    ctx.fillText('● Q3 PROJECT TIMELINE - ON SCHEDULE', 256, height * 0.5);
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '13px "Inter", sans-serif';
    ctx.fillText('- UI Prototype: DONE', 256, height * 0.55);
    ctx.fillText('- 360 SDK & Hotspots integration: TESTING', 256, height * 0.59);

    // EAST Panel: Window overlooking Skyline
    ctx.fillStyle = '#09090b';
    ctx.fillRect(576, height * 0.36, 384, height * 0.32);
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 4;
    ctx.strokeRect(576, height * 0.36, 384, height * 0.32);

    // Draw skyscrapers
    ctx.fillStyle = '#18181b';
    ctx.fillRect(600, height * 0.48, 50, height * 0.2);
    ctx.fillRect(660, height * 0.42, 70, height * 0.26);
    ctx.fillRect(740, height * 0.46, 60, height * 0.22);
    ctx.fillRect(820, height * 0.39, 80, height * 0.29);
    ctx.fillRect(910, height * 0.52, 40, height * 0.16);
    
    // Draw window grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(576 + 128, height * 0.36);
    ctx.lineTo(576 + 128, height * 0.68);
    ctx.moveTo(576 + 256, height * 0.36);
    ctx.lineTo(576 + 256, height * 0.68);
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillText('智慧城市之窗', 768, height * 0.66);

    // SOUTH Panel: Whiteboard and Marker Drawings
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(1124, height * 0.38, 312, height * 0.24);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 6;
    ctx.strokeRect(1124, height * 0.38, 312, height * 0.24);

    // Blueprint/Mindmap drawing
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1200, height * 0.5, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(1230, height * 0.5);
    ctx.lineTo(1280, height * 0.45);
    ctx.lineTo(1280, height * 0.55);
    ctx.lineTo(1230, height * 0.5);
    ctx.stroke();
    // Label
    ctx.fillStyle = '#09090b';
    ctx.font = '13px "Inter", sans-serif';
    ctx.fillText('思考腦力激盪板', 1280, height * 0.6);

    // WEST Panel: Panel walls and ambient potted plant
    ctx.fillStyle = '#27272a';
    ctx.fillRect(1636, height * 0.38, 312, height * 0.3); // wall decor
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.arc(1792, height * 0.65, 30, 0, Math.PI, true); // plant leaves
    ctx.fill();
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(1777, height * 0.65, 30, 20); // pot

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '13px "Inter", sans-serif';
    ctx.fillText('木質典雅商務會議室', 1792, height * 0.38);

  } else if (type === 'tech-lab') {
    // === TECH LAB ===
    // NORTH Panel: Server Racks and glowing neon blinking lines
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(72, height * 0.38, 368, height * 0.28);
    ctx.strokeStyle = '#312e81';
    ctx.lineWidth = 4;
    ctx.strokeRect(72, height * 0.38, 368, height * 0.28);

    // Server units details
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#10b981';
    for (let sy = height * 0.4; sy < height * 0.63; sy += 18) {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(92, sy, 328, 12);
      // Blinking light indicators
      ctx.fillStyle = Math.random() > 0.4 ? '#10b981' : '#047857';
      ctx.beginPath();
      ctx.arc(112, sy + 6, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = Math.random() > 0.4 ? '#3b82f6' : '#1d4ed8';
      ctx.beginPath();
      ctx.arc(122, sy + 6, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = Math.random() > 0.7 ? '#ef4444' : '#b91c1c';
      ctx.beginPath();
      ctx.arc(132, sy + 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px "JetBrains Mono", monospace';
    ctx.fillText('CORE SERVER UNIT-01 (主伺服器機櫃)', 256, height * 0.36);

    // EAST Panel: Interactive satellite tracking grid
    ctx.fillStyle = '#020617';
    ctx.fillRect(576, height * 0.38, 384, height * 0.26);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(576, height * 0.38, 384, height * 0.26);
    // Grid coordinate lines
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)';
    ctx.lineWidth = 1;
    for (let gx = 576; gx <= 960; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, height * 0.38);
      ctx.lineTo(gx, height * 0.64);
      ctx.stroke();
    }
    for (let gy = height * 0.38; gy <= height * 0.64; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(576, gy);
      ctx.lineTo(960, gy);
      ctx.stroke();
    }
    // Radar swipe / circle
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(768, height * 0.51, 60, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(768, height * 0.51, 100, 0, Math.PI * 2);
    ctx.stroke();
    // Pulsing target
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(740, height * 0.46, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText('TARGET DETECTED', 740, height * 0.43);

    ctx.fillStyle = '#10b981';
    ctx.fillText('RADAR SCANNER (雷達監控面板)', 768, height * 0.35);

    // SOUTH Panel: Lab workstation with holograms
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1112, height * 0.45, 336, height * 0.22); // table
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1122, height * 0.43, 316, 8); // metallic table top
    
    // Floating hologram
    ctx.strokeStyle = '#a855f7'; // Purple-500
    ctx.lineWidth = 2;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#a855f7';
    ctx.beginPath();
    // Draw 3D wireframe cube
    ctx.strokeRect(1230, height * 0.37, 50, 40);
    ctx.strokeRect(1240, height * 0.34, 50, 40);
    ctx.beginPath();
    ctx.moveTo(1230, height * 0.37); ctx.lineTo(1240, height * 0.34);
    ctx.moveTo(1280, height * 0.37); ctx.lineTo(1290, height * 0.34);
    ctx.moveTo(1230, height * 0.41); ctx.lineTo(1240, height * 0.38);
    ctx.moveTo(1280, height * 0.41); ctx.lineTo(1290, height * 0.38);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillText('3D HOLOGRAM INJECTOR (全像投影機)', 1280, height * 0.65);

    // WEST Panel: Airtight safety door
    ctx.fillStyle = '#334155';
    ctx.fillRect(1692, height * 0.36, 200, height * 0.34); // Frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1702, height * 0.37, 180, height * 0.32); // Door
    
    // Safety hazard yellow and black stripes
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    for (let sx = 1702; sx < 1882; sx += 30) {
      ctx.beginPath();
      ctx.moveTo(sx, height * 0.37);
      ctx.lineTo(sx + 15, height * 0.4);
      ctx.stroke();
    }

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText('HAZARD ZONE - LEVEL 04 (高度危險管制區)', 1792, height * 0.35);
  }

  // Draw HUD overlays/Border/Lines in Canvas to look super gorgeous and cinematic!
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  // Let's draw some horizontal lines across the entire 360 degree scene
  ctx.beginPath();
  ctx.moveTo(0, height * 0.5);
  ctx.lineTo(width, height * 0.5);
  ctx.stroke();

  // Return the JPEG base64 DataURL
  return canvas.toDataURL('image/jpeg', 0.9);
}
