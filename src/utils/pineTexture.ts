import * as THREE from 'three';

let cachedPineTexture: THREE.CanvasTexture | null = null;

/**
 * Generates a realistic, feathery spruce/pine bough texture with transparent alpha
 * and hundreds of individual needles + subtle frosty tips.
 */
export function getPineBoughTexture(): THREE.CanvasTexture {
  if (cachedPineTexture) return cachedPineTexture;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawSprig = (
    startX: number,
    startY: number,
    length: number,
    angle: number,
    needleCount: number,
    needleLen: number,
    frostChance: number
  ) => {
    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(angle);

    // Woody dark-brown central twig
    ctx.strokeStyle = '#2b1b10';
    ctx.lineWidth = Math.max(2, needleLen * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -length);
    ctx.stroke();

    // Individual feathery pine needles along both sides of the twig
    for (let i = 0; i < needleCount; i++) {
      const t = i / (needleCount - 1);
      const y = -t * length;
      // Taper needle length toward tip and base
      const taper = Math.sin(t * Math.PI * 0.85 + 0.15);
      const len = needleLen * (0.55 + 0.55 * taper);

      for (const side of [-1, 1]) {
        const spread = side * (0.48 + (1 - t) * 0.42 + ((i * 7) % 10 - 5) * 0.025);
        const nx = Math.sin(spread) * len;
        const ny = y - Math.cos(spread) * len;

        // Rich evergreen needle gradient (darker near stem, brighter pine at tip)
        const grad = ctx.createLinearGradient(0, y, nx, ny);
        grad.addColorStop(0, '#072414');
        grad.addColorStop(0.55, (i + (side > 0 ? 1 : 0)) % 2 === 0 ? '#114d2c' : '#186339');
        if (t > 0.62 && ((i * 13) % 100) / 100 < frostChance) {
          grad.addColorStop(1, '#c9e2d8'); // delicate frosty tip
        } else {
          grad.addColorStop(1, '#267d4c');
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6 + (1 - t) * 1.6;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // Main central pine bough
  drawSprig(size * 0.5, size * 0.96, size * 0.86, 0, 56, 78, 0.25);
  // Left & right secondary side shoots for a full, feathery evergreen fan
  drawSprig(size * 0.5, size * 0.82, size * 0.58, -0.52, 36, 56, 0.3);
  drawSprig(size * 0.5, size * 0.82, size * 0.58, 0.52, 36, 56, 0.3);
  drawSprig(size * 0.5, size * 0.62, size * 0.46, -0.44, 30, 48, 0.35);
  drawSprig(size * 0.5, size * 0.62, size * 0.46, 0.44, 30, 48, 0.35);
  drawSprig(size * 0.5, size * 0.42, size * 0.32, -0.36, 22, 38, 0.4);
  drawSprig(size * 0.5, size * 0.42, size * 0.32, 0.36, 22, 38, 0.4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  cachedPineTexture = tex;
  return tex;
}
