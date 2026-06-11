/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Hotspot {
  id: string;
  type: 'note' | 'card' | 'youtube' | 'link';
  yaw: number; // in radians
  pitch: number; // in radians
  title: string;
  content: string; // Used for notes, or card descriptions
  imageUrl?: string; // Optional for information cards
  youtubeId?: string; // Optional for YouTube video embedding
  targetSceneId?: string; // Optional for cross-scene transition
  libraryItemId?: string; // Optional reference to a shared content library item (live-resolved)
}

export type HotspotType = Hotspot['type'];

// Shared, reusable content entry maintained in the central content library.
// Hotspots across any scene can reference the same item; edits propagate live.
export interface LibraryItem {
  id: string;
  type: HotspotType;
  category: string; // user-defined grouping for filtering
  title: string;
  content: string;
  imageUrl?: string;
  youtubeId?: string;
  targetSceneId?: string;
  updatedAt: number;
}

export type ProceduralType = 'lobby' | 'conference' | 'tech-lab';

export interface Scene {
  id: string;
  name: string;
  imageUrl: string; // Raw web URL, data URL (loaded raw file), or custom "procedural" name
  isProcedural: boolean;
  proceduralType?: ProceduralType;
  hotspots: Hotspot[];
}
