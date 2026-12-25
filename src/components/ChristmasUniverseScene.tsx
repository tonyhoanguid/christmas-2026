import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { PhotoMemory } from '../types/memory';
import { FloatingPhoto } from './FloatingPhoto';
import { FloatingOrnaments } from './FloatingOrnaments';

interface ChristmasUniverseSceneProps {
  memories: PhotoMemory[];
  transitionProgress: number;
  selectedMemoryId: number | null;
  onSelectPhoto: (memory: PhotoMemory) => void;
}

/**
 * Centerpiece Christmas greeting card revealed inside the Christmas Universe
 * after clicking/zooming into the tree.
 */
const UniverseCenterCard: React.FC<{
  transitionProgress: number;
  onSelectPhoto: (memory: PhotoMemory) => void;
}> = ({ transitionProgress, onSelectPhoto }) => {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef<THREE.Group>(null);
  const cardUrl = `${import.meta.env.BASE_URL}photos/christmas-card.webp`;
  const texture = useLoader(THREE.TextureLoader, cardUrl);

  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
  }, [texture]);

  const visibility = THREE.MathUtils.smoothstep(transitionProgress, 0.35, 0.95);

  const cardMemory: PhotoMemory = useMemo(
    () => ({
      id: 9999,
      title: 'Merry Christmas nhé, tình yêu của anh',
      caption: '',
      date: 'Christmas 2026',
      mediaType: 'image',
      orientation: 'portrait',
      aspectRatio: 3 / 4,
      sceneType: 'gifts',
      seed: 9999,
      palette: ['#092118', '#174734', '#e8c468', '#f7f2dc'],
      thumbUrl: '/photos/christmas-card.webp',
      imageUrl: '/photos/christmas-card.webp',
      treePosition: [0, 0, 0],
      treeRotation: [0, 0, 0],
      universePosition: [0, 0.1, 2.5],
      universeRotation: [0, 0, 0],
      driftSpeed: 0.3,
      driftPhase: 0,
      driftAmplitude: 0.2,
    }),
    []
  );

  useFrame(({ clock }) => {
    if (!cardRef.current || visibility <= 0.01) return;
    const t = clock.getElapsedTime();
    cardRef.current.position.y = 0.1 + Math.sin(t * 1.2) * 0.18;
    cardRef.current.rotation.y = Math.sin(t * 0.55) * 0.12;
    const baseScale = (hovered ? 1.07 : 1.0) * (0.4 + 0.6 * visibility);
    cardRef.current.scale.lerp(new THREE.Vector3(baseScale, baseScale, baseScale), 0.1);
  });

  if (visibility <= 0.01) return null;

  const w = 3.1;
  const h = 4.15;

  return (
    <group
      ref={cardRef}
      position={[0, 0.1, 2.5]}
      onClick={(e) => {
        if (visibility < 0.5) return;
        e.stopPropagation();
        onSelectPhoto(cardMemory);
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
      {/* Glowing golden ornate frame */}
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[w + 0.24, h + 0.24, 0.06]} />
        <meshStandardMaterial
          color="#f5d376"
          metalness={0.82}
          roughness={0.22}
          emissive="#e0a82e"
          emissiveIntensity={(hovered ? 0.95 : 0.45) * visibility}
          transparent
          opacity={visibility}
        />
      </mesh>

      {/* Greeting card front */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.28}
          metalness={0.04}
          transparent
          opacity={visibility}
        />
      </mesh>

      {/* Back emerald-gold plate */}
      <mesh position={[0, 0, -0.075]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[w + 0.16, h + 0.16]} />
        <meshStandardMaterial
          color="#0f3521"
          metalness={0.55}
          roughness={0.35}
          emissive="#8a621c"
          emissiveIntensity={0.22 * visibility}
          transparent
          opacity={visibility}
        />
      </mesh>

      {/* Warm halo light around the card */}
      <pointLight
        position={[0, 0, 1.4]}
        color="#ffe299"
        intensity={(hovered ? 3.2 : 1.9) * visibility}
        distance={8}
        decay={2}
      />
    </group>
  );
};

export const ChristmasUniverseScene: React.FC<ChristmasUniverseSceneProps> = ({
  memories,
  transitionProgress,
  selectedMemoryId,
  onSelectPhoto,
}) => {
  if (transitionProgress <= 0.12) return null;

  return (
    <group>
      <FloatingOrnaments transitionProgress={transitionProgress} />

      {/* Greeting card revealed at the center of the universe */}
      <UniverseCenterCard
        transitionProgress={transitionProgress}
        onSelectPhoto={onSelectPhoto}
      />

      {memories.map((memory) => (
        <FloatingPhoto
          key={memory.id}
          memory={memory}
          transitionProgress={transitionProgress}
          isSelected={selectedMemoryId === memory.id}
          onSelect={onSelectPhoto}
        />
      ))}
    </group>
  );
};
