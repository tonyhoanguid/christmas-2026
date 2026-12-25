import * as THREE from 'three';
import { PhotoMemory } from '../types/memory';

const loader = new THREE.TextureLoader();
const urlTextureCache = new Map<string, THREE.Texture>();

const BASE = import.meta.env.BASE_URL;

function withBase(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${BASE}${clean}`;
}

function getThumbPath(memory: PhotoMemory): string {
  if (memory.thumbUrl) return withBase(memory.thumbUrl);
  if (memory.imageUrl) return withBase(memory.imageUrl);
  const idx = ((memory.id - 1) % 12) + 1;
  return withBase(`photos/memory-${String(idx).padStart(2, '0')}.jpg`);
}

/**
 * Captures the first frame of a video URL into a Three.js CanvasTexture asynchronously.
 */
function createVideoFirstFrameTexture(videoUrl: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  // Warm dark emerald placeholder until first frame decodes
  ctx.fillStyle = '#0a2417';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  const video = document.createElement('video');
  video.src = videoUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.crossOrigin = 'anonymous';

  const drawFrame = () => {
    try {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = Math.min(480, video.videoWidth);
        canvas.height = Math.round(canvas.width * (video.videoHeight / video.videoWidth));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        texture.needsUpdate = true;
      }
    } catch {
      // Ignore cross-origin or decode errors
    } finally {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  };

  video.addEventListener('loadeddata', () => {
    if (video.currentTime < 0.05) {
      video.currentTime = 0.1;
    } else {
      drawFrame();
    }
  }, { once: true });

  video.addEventListener('seeked', drawFrame, { once: true });
  video.load();

  return texture;
}

/**
 * Loads and caches a crisp, shared Three.js texture for the memory's photograph or video first frame.
 */
export function getMemoryTexture(memory: PhotoMemory): THREE.Texture {
  const url = getThumbPath(memory);
  const existing = urlTextureCache.get(url);
  if (existing) return existing;

  if (memory.mediaType === 'video') {
    const vidTex = createVideoFirstFrameTexture(url);
    urlTextureCache.set(url, vidTex);
    return vidTex;
  }

  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  urlTextureCache.set(url, tex);
  return tex;
}

/**
 * Returns the full-resolution image or video URL for the PhotoViewer modal.
 */
export function getMemoryHighResUrl(memory: PhotoMemory): string {
  if (memory.imageUrl) return withBase(memory.imageUrl);
  return getThumbPath(memory);
}
