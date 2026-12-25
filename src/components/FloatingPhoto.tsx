import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { PhotoMemory } from '../types/memory';
import { getMemoryTexture } from '../utils/photoTextureCache';

interface FloatingPhotoProps {
  memory: PhotoMemory;
  transitionProgress: number; // 0 = tree, 1 = universe
  isSelected: boolean;
  onSelect: (memory: PhotoMemory) => void;
}

export const FloatingPhoto: React.FC<FloatingPhotoProps> = React.memo(
  ({ memory, transitionProgress, isSelected, onSelect }) => {
    const groupRef = useRef<THREE.Group>(null);
    const [hovered, setHovered] = useState(false);

    const texture = useMemo(() => getMemoryTexture(memory), [memory]);

    const baseSize = 1.65;
    const width = memory.orientation === 'landscape' ? baseSize * 1.25 : baseSize * 0.85;
    const height = memory.orientation === 'landscape' ? baseSize * 0.94 : baseSize * 1.13;

    // Fade in smoothly as we enter the universe
    const visibility = THREE.MathUtils.smoothstep(transitionProgress, 0.22, 0.95);

    useFrame(({ clock }) => {
      if (!groupRef.current || visibility <= 0.01) return;
      const t = clock.getElapsedTime();

      // Interpolate from tree position outward to universe position
      const ease = THREE.MathUtils.smoothstep(transitionProgress, 0.15, 1.0);
      const x = THREE.MathUtils.lerp(memory.treePosition[0], memory.universePosition[0], ease);
      const y = THREE.MathUtils.lerp(memory.treePosition[1], memory.universePosition[1], ease);
      const z = THREE.MathUtils.lerp(memory.treePosition[2], memory.universePosition[2], ease);

      // Gentle organic floating motion
      const driftY = Math.sin(t * memory.driftSpeed + memory.driftPhase) * memory.driftAmplitude;
      const driftX =
        Math.cos(t * memory.driftSpeed * 0.7 + memory.driftPhase) * (memory.driftAmplitude * 0.45);

      groupRef.current.position.set(x + driftX, y + driftY, z);

      // Subtle independent rotation
      groupRef.current.rotation.set(
        memory.universeRotation[0] + Math.sin(t * memory.driftSpeed * 0.5 + memory.driftPhase) * 0.07,
        memory.universeRotation[1] + Math.cos(t * memory.driftSpeed * 0.4 + memory.driftPhase) * 0.12,
        memory.universeRotation[2] + Math.sin(t * memory.driftSpeed * 0.35 + memory.driftPhase) * 0.05
      );

      // Hover / selection scale feedback
      const targetScale = (hovered || isSelected ? 1.14 : 1.0) * (0.45 + 0.55 * visibility);
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    });

    if (visibility <= 0.01) return null;

    return (
      <group
        ref={groupRef}
        onClick={(e) => {
          if (visibility < 0.5) return;
          e.stopPropagation();
          onSelect(memory);
        }}
        onPointerOver={(e) => {
          if (visibility < 0.5) return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Elegant Polaroid / gallery frame with subtle golden glow */}
        <mesh position={[0, -0.04, -0.025]}>
          <boxGeometry args={[width + 0.2, height + 0.32, 0.035]} />
          <meshStandardMaterial
            color="#faf2e1"
            roughness={0.38}
            metalness={0.22}
            emissive={hovered || isSelected ? '#ffcf5c' : '#c99738'}
            emissiveIntensity={hovered || isSelected ? 0.75 : 0.22}
            transparent
            opacity={visibility}
          />
        </mesh>

        {/* Front photograph */}
        <mesh position={[0, 0.03, 0]}>
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial
            map={texture}
            roughness={0.3}
            metalness={0.05}
            transparent
            opacity={visibility}
          />
        </mesh>

        {/* Back decorative gold plate so card looks finished from every 3D angle */}
        <mesh position={[0, -0.04, -0.046]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[width + 0.14, height + 0.26]} />
          <meshStandardMaterial
            color="#103622"
            metalness={0.5}
            roughness={0.4}
            emissive="#8a621c"
            emissiveIntensity={0.18}
            transparent
            opacity={visibility}
          />
        </mesh>
      </group>
    );
  }
);
