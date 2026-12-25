import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PhotoMemory } from '../types/memory';
import { getMemoryTexture } from '../utils/photoTextureCache';

interface PhotoRibbonProps {
  memories: PhotoMemory[];
  opacity: number;
  onSelectPhoto?: (memory: PhotoMemory) => void;
}

const RibbonPhotoCard: React.FC<{
  memory: PhotoMemory;
  index: number;
  total: number;
  opacity: number;
  onSelectPhoto?: (memory: PhotoMemory) => void;
}> = React.memo(({ memory, index, total, opacity, onSelectPhoto }) => {
  const texture = useMemo(() => getMemoryTexture(memory), [memory]);
  const t = index / Math.max(1, total - 1);
  // Progressive scale reduction toward the peak so photos wrap cleanly all the way to the top
  const scaleFactor = 1.0 - t * 0.42;
  const baseH = 0.54 * scaleFactor;
  const w = memory.orientation === 'landscape' ? baseH * 1.26 : baseH * 0.84;
  const h = memory.orientation === 'landscape' ? baseH * 0.94 : baseH * 1.08;

  return (
    <group
      position={memory.treePosition}
      rotation={memory.treeRotation}
      onClick={(e) => {
        if (opacity < 0.2) return;
        e.stopPropagation();
        onSelectPhoto?.(memory);
      }}
      onPointerOver={(e) => {
        if (opacity < 0.2) return;
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle drop-shadow backing plate */}
      <mesh position={[0.015, -0.02, -0.022]}>
        <planeGeometry args={[w + 0.1, h + 0.16]} />
        <meshBasicMaterial color="#020c07" transparent opacity={opacity * 0.45} />
      </mesh>

      {/* Crisp archival Polaroid frame (thicker bottom chin) */}
      <mesh position={[0, -0.02, -0.01]}>
        <boxGeometry args={[w + 0.08, h + 0.14, 0.016]} />
        <meshStandardMaterial
          color="#fcf7ec"
          metalness={0.08}
          roughness={0.55}
          emissive="#d4a74a"
          emissiveIntensity={0.08}
          transparent
          opacity={opacity}
        />
      </mesh>

      {/* Tiny golden clip attaching Polaroid to the garland */}
      <mesh position={[0, h / 2 + 0.055, 0.004]}>
        <boxGeometry args={[0.045, 0.07, 0.025]} />
        <meshStandardMaterial
          color="#f0c453"
          metalness={0.85}
          roughness={0.2}
          transparent
          opacity={opacity}
        />
      </mesh>

      {/* Photograph plane */}
      <mesh position={[0, 0.015, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.32}
          metalness={0.04}
          transparent
          opacity={opacity}
        />
      </mesh>
    </group>
  );
});

export const PhotoRibbon: React.FC<PhotoRibbonProps> = ({
  memories,
  opacity,
  onSelectPhoto,
}) => {
  const bulbsRef = useRef<THREE.InstancedMesh>(null);
  const bulbCount = 240;

  // Gracefully draped fairy-light garland curve with gentle scalloped sag
  const { garlandCurve, garlandGeo } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 240;
    const treeHeight = 8.4;
    const treeBaseY = -4.1;
    const baseRadius = 3.65;
    const topRadius = 0.28;
    const spiralTurns = 5.6;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const heightProgress = 1 - Math.sqrt(1 - t * 0.992);
      const sag = Math.sin(t * Math.PI * 2 * spiralTurns * 3.0) * 0.1 * (1 - heightProgress * 0.65);
      const y = treeBaseY + 0.52 + heightProgress * (treeHeight - 0.55) + sag;
      const radius = baseRadius * (1 - heightProgress) + topRadius * heightProgress + 0.3;
      const angle = t * Math.PI * 2 * spiralTurns;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    // Subtle dark-green/gold braided fairy-light cord (not a thick stiff yellow wire)
    const geo = new THREE.TubeGeometry(curve, 260, 0.018, 6, false);
    return { garlandCurve: curve, garlandGeo: geo };
  }, []);

  // Populate 240 warm-white & golden glowing fairy-light bulbs along the draped garland
  useEffect(() => {
    if (!bulbsRef.current) return;
    const dummy = new THREE.Object3D();
    const warmWhite = new THREE.Color('#fff5d6');
    const warmGold = new THREE.Color('#ffd059');

    for (let i = 0; i < bulbCount; i++) {
      const t = i / (bulbCount - 1);
      const p = garlandCurve.getPointAt(t);
      dummy.position.copy(p);
      dummy.position.y -= 0.035;
      dummy.scale.setScalar(i % 3 === 0 ? 0.055 : 0.042);
      dummy.updateMatrix();
      bulbsRef.current.setMatrixAt(i, dummy.matrix);
      bulbsRef.current.setColorAt(i, i % 2 === 0 ? warmWhite : warmGold);
    }
    bulbsRef.current.instanceMatrix.needsUpdate = true;
    if (bulbsRef.current.instanceColor) {
      bulbsRef.current.instanceColor.needsUpdate = true;
    }
  }, [garlandCurve]);

  if (opacity <= 0.01) return null;

  return (
    <group>
      {/* Delicate draped garland cord */}
      <mesh geometry={garlandGeo}>
        <meshStandardMaterial
          color="#2d4a36"
          metalness={0.4}
          roughness={0.5}
          transparent
          opacity={opacity * 0.85}
        />
      </mesh>

      {/* 240 glowing warm-white & golden fairy-light bulbs along the garland */}
      <instancedMesh ref={bulbsRef} args={[undefined, undefined, bulbCount]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial
          color="#fff4cc"
          emissive="#ffca45"
          emissiveIntensity={2.6 * opacity}
          transparent
          opacity={opacity}
        />
      </instancedMesh>

      {/* Photographs hanging naturally along the spiral garland */}
      {memories.map((memory, idx) => (
        <RibbonPhotoCard
          key={memory.id}
          memory={memory}
          index={idx}
          total={memories.length}
          opacity={opacity}
          onSelectPhoto={onSelectPhoto}
        />
      ))}
    </group>
  );
};
