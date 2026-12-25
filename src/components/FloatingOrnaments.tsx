import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getPineBoughTexture } from '../utils/pineTexture';
import { TeddyBear } from './ChristmasDecorModels';

interface FloatingOrnamentsProps {
  transitionProgress: number;
}

interface FloatingItem {
  pos: THREE.Vector3;
  scale: number;
  speed: number;
  phase: number;
  rotSpeed: [number, number, number];
}

function generateItems(count: number, minScale: number, maxScale: number, seedOffset: number): FloatingItem[] {
  const items: FloatingItem[] = [];
  for (let i = 0; i < count; i++) {
    const theta = (i * 2.39996 + seedOffset) % (Math.PI * 2);
    const u = ((i * 0.6180339 + seedOffset * 0.13) % 1) * 2 - 1;
    const phi = Math.acos(Math.max(-0.98, Math.min(0.98, u)));
    const radius = 5.5 + ((i * 17.31 + seedOffset * 3.7) % 24.5);

    const x = Math.sin(phi) * Math.cos(theta) * radius * 1.4;
    const y = Math.cos(phi) * radius * 0.85;
    const z = Math.sin(phi) * Math.sin(theta) * radius * 1.2 - 2.0;

    items.push({
      pos: new THREE.Vector3(x, y, z),
      scale: minScale + (((i * 7.13 + seedOffset) % 100) / 100) * (maxScale - minScale),
      speed: 0.25 + (((i * 3.17) % 100) / 100) * 0.55,
      phase: (i * 1.9 + seedOffset) % (Math.PI * 2),
      rotSpeed: [
        0.15 + (i % 5) * 0.08,
        0.2 + (i % 7) * 0.07,
        0.1 + (i % 3) * 0.06,
      ],
    });
  }
  return items;
}

const FloatingTeddy: React.FC<{ item: FloatingItem; visibility: number }> = React.memo(
  ({ item, visibility }) => {
    const ref = useRef<THREE.Group>(null);
    useFrame(({ clock }) => {
      if (!ref.current) return;
      const t = clock.getElapsedTime();
      ref.current.position.set(
        item.pos.x + Math.cos(t * item.speed * 0.55 + item.phase) * 0.4,
        item.pos.y + Math.sin(t * item.speed + item.phase) * 0.55,
        item.pos.z
      );
      ref.current.rotation.set(
        Math.sin(t * item.rotSpeed[0] + item.phase) * 0.35,
        t * item.rotSpeed[1] * 0.5 + item.phase,
        Math.cos(t * item.rotSpeed[2] + item.phase) * 0.25
      );
      ref.current.scale.setScalar(item.scale * visibility);
    });

    return (
      <group ref={ref}>
        <TeddyBear opacity={visibility} />
      </group>
    );
  }
);

export const FloatingOrnaments: React.FC<FloatingOrnamentsProps> = ({
  transitionProgress,
}) => {
  const goldBallsRef = useRef<THREE.InstancedMesh>(null);
  const redBallsRef = useRef<THREE.InstancedMesh>(null);
  const giftBoxesRef = useRef<THREE.InstancedMesh>(null);
  const starsRef = useRef<THREE.InstancedMesh>(null);
  const bellsRef = useRef<THREE.InstancedMesh>(null);
  const pineconesRef = useRef<THREE.InstancedMesh>(null);
  const pineLeavesRef = useRef<THREE.InstancedMesh>(null);

  const pineBoughTex = useMemo(() => getPineBoughTexture(), []);
  const visibility = THREE.MathUtils.smoothstep(transitionProgress, 0.18, 0.92);

  const goldBalls = useMemo(() => generateItems(95, 0.18, 0.68, 1.1), []);
  const redBalls = useMemo(() => generateItems(75, 0.16, 0.58, 2.7), []);
  const giftBoxes = useMemo(() => generateItems(45, 0.28, 0.62, 4.3), []);
  const stars = useMemo(() => generateItems(65, 0.14, 0.42, 6.9), []);
  const bells = useMemo(() => generateItems(28, 0.22, 0.44, 9.2), []);
  const pinecones = useMemo(() => generateItems(55, 0.22, 0.45, 11.4), []);
  const pineLeaves = useMemo(() => generateItems(130, 0.85, 1.75, 14.8), []);
  const teddies = useMemo(() => generateItems(16, 0.55, 0.95, 18.3), []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (visibility <= 0.01) return;
    const t = clock.getElapsedTime();

    const updateMesh = (
      mesh: THREE.InstancedMesh | null,
      items: FloatingItem[],
      scaleX = 1,
      scaleY = 1,
      scaleZ = 1
    ) => {
      if (!mesh) return;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(
          it.pos.x + Math.cos(t * it.speed * 0.6 + it.phase) * 0.35,
          it.pos.y + Math.sin(t * it.speed + it.phase) * 0.55,
          it.pos.z
        );
        dummy.rotation.set(
          t * it.rotSpeed[0] + it.phase,
          t * it.rotSpeed[1] + it.phase,
          t * it.rotSpeed[2]
        );
        dummy.scale.set(
          it.scale * scaleX * visibility,
          it.scale * scaleY * visibility,
          it.scale * scaleZ * visibility
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateMesh(goldBallsRef.current, goldBalls);
    updateMesh(redBallsRef.current, redBalls);
    updateMesh(giftBoxesRef.current, giftBoxes);
    updateMesh(starsRef.current, stars);
    updateMesh(bellsRef.current, bells);
    updateMesh(pineconesRef.current, pinecones, 0.82, 1.42, 0.82);
    updateMesh(pineLeavesRef.current, pineLeaves, 1, 1.15, 1);
  });

  if (visibility <= 0.01) return null;

  return (
    <group>
      {/* Large and small golden Christmas balls */}
      <instancedMesh ref={goldBallsRef} args={[undefined, undefined, goldBalls.length]}>
        <sphereGeometry args={[1, 20, 20]} />
        <meshStandardMaterial
          color="#f4c852"
          metalness={0.92}
          roughness={0.14}
          emissive="#a66e14"
          emissiveIntensity={0.28}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Red Christmas baubles */}
      <instancedMesh ref={redBallsRef} args={[undefined, undefined, redBalls.length]}>
        <sphereGeometry args={[1, 20, 20]} />
        <meshStandardMaterial
          color="#cf1f2c"
          metalness={0.78}
          roughness={0.18}
          emissive="#5c0910"
          emissiveIntensity={0.32}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Small golden gift boxes */}
      <instancedMesh ref={giftBoxesRef} args={[undefined, undefined, giftBoxes.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#e5b342"
          metalness={0.68}
          roughness={0.26}
          emissive="#8c5a10"
          emissiveIntensity={0.22}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Glowing floating stars */}
      <instancedMesh ref={starsRef} args={[undefined, undefined, stars.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#fff0a6"
          emissive="#ffca45"
          emissiveIntensity={2.1 * visibility}
          metalness={0.85}
          roughness={0.15}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Christmas bells */}
      <instancedMesh ref={bellsRef} args={[undefined, undefined, bells.length]}>
        <coneGeometry args={[0.7, 1.15, 16]} />
        <meshStandardMaterial
          color="#f0c44d"
          metalness={0.9}
          roughness={0.18}
          emissive="#8c6112"
          emissiveIntensity={0.25}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Floating pinecones */}
      <instancedMesh ref={pineconesRef} args={[undefined, undefined, pinecones.length]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#6e4425"
          roughness={0.84}
          metalness={0.08}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Floating feathery pine leaves / evergreen boughs */}
      <instancedMesh ref={pineLeavesRef} args={[undefined, undefined, pineLeaves.length]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={pineBoughTex}
          alphaTest={0.32}
          side={THREE.DoubleSide}
          roughness={0.85}
          transparent
          opacity={visibility}
        />
      </instancedMesh>

      {/* Floating teddy bears */}
      {teddies.map((item, idx) => (
        <FloatingTeddy key={idx} item={item} visibility={visibility} />
      ))}
    </group>
  );
};
