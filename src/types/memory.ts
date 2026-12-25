export type SceneMode = 'tree' | 'transitioning-to-universe' | 'universe' | 'transitioning-to-tree';

export type PhotoOrientation = 'portrait' | 'landscape';

export type MemorySceneType =
  | 'cabin'
  | 'fireplace'
  | 'pineForest'
  | 'starryNight'
  | 'market'
  | 'cocoa'
  | 'gifts'
  | 'skating';

export interface PhotoMemory {
  id: number;
  title: string;
  caption: string;
  date: string;
  mediaType?: 'image' | 'video';
  orientation: PhotoOrientation;
  aspectRatio: number; // width / height
  sceneType: MemorySceneType;
  seed: number;
  palette: [string, string, string, string];
  /** Thumbnail image/video URL for 3D scene cards */
  thumbUrl?: string;
  /** Full-resolution image/video URL for PhotoViewer */
  imageUrl?: string;
  /** Precomputed Scene 1 helical ribbon transform */
  treePosition: [number, number, number];
  treeRotation: [number, number, number];
  /** Precomputed Scene 2 universe transform */
  universePosition: [number, number, number];
  universeRotation: [number, number, number];
  driftSpeed: number;
  driftPhase: number;
  driftAmplitude: number;
}
