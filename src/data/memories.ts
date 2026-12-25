import { MemorySceneType, PhotoMemory } from '../types/memory';
import { MEDIA_MANIFEST } from './mediaManifest';

const MEMORY_COUNT = MEDIA_MANIFEST.length;

const TITLES: string[] = [
  'First Snowfall at Dusk',
  'Warmth by the Hearth',
  'Midnight Carols',
  'Golden Tree Lighting',
  'Hot Cocoa & Cinnamon',
  'Winter Market Lanterns',
  'Skating Under the Stars',
  'Wrapping Secret Gifts',
  'Pine Needles & Frost',
  'Christmas Eve Dinner',
  'Snowy Cabin Morning',
  'Bells on the Sleigh',
  'Sparkling Icicles',
  'Gingerbread Kitchen',
  'Twilight Walk Home',
  'Fireside Stories',
  'Starlight Over the Valley',
  'Red Ribbons & Holly',
  'Silent Night Glow',
  'Morning Coffee in Snow',
];

const CAPTIONS: string[] = [
  'The whole street hushed as soft snowflakes drifted past the warm streetlamps.',
  'Crackling embers, wool blankets, and laughter echoing late into December.',
  'Voices rising into the crisp night air beneath a canopy of golden lights.',
  'The moment the star at the top lit up and reflected in everyone’s eyes.',
  'Marshmallows melting slowly while frost painted ferns across the windowpane.',
  'Strolling through wooden stalls scented with roasted chestnuts and pine.',
  'Gliding across the frozen pond with fairy lights shimmering overhead.',
  'Crinkling paper, gold twine, and carefully handwritten holiday tags.',
  'Fresh evergreen branches dusted with silver powder after the storm.',
  'Candlelight dancing across the table surrounded by the people we love.',
  'Waking up to untouched snowdrifts and chimney smoke curling into the sky.',
  'A timeless melody ringing out through the quiet winter evening.',
  'Crystal icicles catching the last amber rays of the winter sun.',
  'Flour on the counter, warm spices, and frosting designs made together.',
  'Footprints trailing behind us as the neighborhood glowed in emerald and gold.',
  'Sharing favorite memories from years past while the snow kept falling.',
  'Clear winter skies filled with constellations and a bright December moon.',
  'Hand-tied velvet bows tucked between shimmering glass baubles.',
  'Peaceful stillness right before midnight on Christmas Eve.',
  'Steaming mugs on the porch watching the first light touch the evergreens.',
];

const SCENE_TYPES: MemorySceneType[] = [
  'cabin',
  'fireplace',
  'pineForest',
  'starryNight',
  'market',
  'cocoa',
  'gifts',
  'skating',
];

const PALETTES: [string, string, string, string][] = [
  ['#0b2239', '#1e425e', '#f5c76b', '#fff4d2'],
  ['#2a1111', '#6e231c', '#f2a444', '#ffe7b3'],
  ['#092118', '#174734', '#e8c468', '#f7f2dc'],
  ['#12162e', '#2d3766', '#f7d674', '#ffffff'],
  ['#241610', '#593320', '#f4b956', '#fff0cc'],
  ['#0e2626', '#1f524f', '#e5b85c', '#f8edd0'],
  ['#1f1224', '#4d2647', '#f5c469', '#ffeec9'],
  ['#102418', '#27573c', '#d9483b', '#ffe6a3'],
];

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateMemories(): PhotoMemory[] {
  const rand = seededRandom(20261225);
  const memories: PhotoMemory[] = [];
  const universePositions: [number, number, number][] = [];

  const treeHeight = 8.4;
  const treeBaseY = -4.1;
  const baseRadius = 3.65;
  const topRadius = 0.28;
  const spiralTurns = 5.6;

  for (let i = 0; i < MEMORY_COUNT; i++) {
    const media = MEDIA_MANIFEST[i];
    const t = i / (MEMORY_COUNT - 1);
    const orientation = media.orientation;
    const aspectRatio = media.aspectRatio;

    // Scene 1: Arc-length-weighted helical positioning extending all the way up to the peak
    const heightProgress = 1 - Math.sqrt(1 - t * 0.992);
    const y = treeBaseY + 0.5 + heightProgress * (treeHeight - 0.55);
    const radius = baseRadius * (1 - heightProgress) + topRadius * heightProgress + 0.38;
    const angle = t * Math.PI * 2 * spiralTurns;

    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;

    // Face outward along the radial normal, with a subtle natural hanging tilt
    const rotY = Math.atan2(tx, tz);
    const rotX = -0.14 + (rand() - 0.5) * 0.06;
    const rotZ = (rand() - 0.5) * 0.16;

    // Scene 2: Organic 3D universe distribution with minimum separation & clear central corridor
    let ux = 0;
    let uy = 0;
    let uz = 0;
    let placed = false;

    for (let attempt = 0; attempt < 60; attempt++) {
      // Distribute across a deep 3D ellipsoid shell around the viewer
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const dist = 7.5 + rand() * 21.0;

      const cx = Math.sin(phi) * Math.cos(theta) * dist * 1.35;
      const cy = Math.cos(phi) * dist * 0.78;
      const cz = Math.sin(phi) * Math.sin(theta) * dist * 1.15 - 3.0;

      // Keep central viewing area (near camera at z ~ 14 looking toward 0) uncluttered
      const distFromCenter = Math.hypot(cx, cy, cz - 12);
      if (distFromCenter < 5.5) continue;

      let tooClose = false;
      for (const pos of universePositions) {
        const d = Math.hypot(cx - pos[0], cy - pos[1], cz - pos[2]);
        if (d < 3.4) {
          tooClose = true;
          break;
        }
      }

      if (!tooClose) {
        ux = cx;
        uy = cy;
        uz = cz;
        placed = true;
        break;
      }
    }

    if (!placed) {
      const fallbackAngle = (i / MEMORY_COUNT) * Math.PI * 2;
      const fallbackDist = 10 + (i % 5) * 3.5;
      ux = Math.cos(fallbackAngle) * fallbackDist;
      uy = ((i % 7) - 3) * 2.8;
      uz = Math.sin(fallbackAngle) * fallbackDist - 4;
    }

    universePositions.push([ux, uy, uz]);

    const year = 2019 + (i % 8);
    const day = 1 + ((i * 3) % 25);
    const date = `Dec ${day}, ${year}`;

    memories.push({
      id: i + 1,
      title: TITLES[i % TITLES.length],
      caption: CAPTIONS[i % CAPTIONS.length],
      date,
      mediaType: media.mediaType,
      orientation,
      aspectRatio,
      sceneType: SCENE_TYPES[i % SCENE_TYPES.length],
      seed: 1000 + i * 73,
      palette: PALETTES[i % PALETTES.length],
      thumbUrl: media.thumbUrl,
      imageUrl: media.fullUrl,
      treePosition: [tx, y, tz],
      treeRotation: [rotX, rotY, rotZ],
      universePosition: [ux, uy, uz],
      universeRotation: [
        (rand() - 0.5) * 0.35,
        Math.atan2(-ux, 14 - uz) * 0.45 + (rand() - 0.5) * 0.45,
        (rand() - 0.5) * 0.18,
      ],
      driftSpeed: 0.25 + rand() * 0.45,
      driftPhase: rand() * Math.PI * 2,
      driftAmplitude: 0.25 + rand() * 0.45,
    });
  }

  return memories;
}

export const SHARED_MEMORIES: PhotoMemory[] = generateMemories();
