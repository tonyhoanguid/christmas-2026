import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { PhotoMemory } from '../types/memory';
import { PhotoRibbon } from './PhotoRibbon';
import { getPineBoughTexture } from '../utils/pineTexture';
import { TeddyBear } from './ChristmasDecorModels';

interface ChristmasTreeSceneProps {
  memories: PhotoMemory[];
  transitionProgress: number; // 0 = full tree, 1 = full universe
  onEnterUniverse: () => void;
  onSelectPhoto: (memory: PhotoMemory) => void;
}

const treeSparkleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  attribute float aPhase;
  attribute float aSize;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float twinkle = 0.45 + 0.55 * sin(uTime * 3.0 + aPhase);
    gl_PointSize = aSize * (0.75 + 0.5 * twinkle) * (250.0 / max(-mvPosition.z, 2.0));
    gl_PointSize = clamp(gl_PointSize, 2.0, 22.0);
    vAlpha = twinkle * uOpacity;
  }
`;

const treeSparkleFragment = /* glsl */ `
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.45, 0.0, d);
    float glow = pow(core, 1.7);
    vec3 col = mix(vec3(1.0, 0.74, 0.22), vec3(1.0, 0.98, 0.88), core);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

/**
 * Detailed 3D sculpted 5-pointed faceted golden star facing the camera
 */
const GlowingStarTopper: React.FC<{ opacity: number }> = ({ opacity }) => {
  const starRef = useRef<THREE.Group>(null);

  const starGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const outerR = 0.68;
    const innerR = 0.28;
    const depth = 0.24;
    const points = 5;

    const vertices: number[] = [];
    const ring: [number, number][] = [];

    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points + Math.PI / 2;
      ring.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }

    const frontCenter: [number, number, number] = [0, 0, depth];
    const backCenter: [number, number, number] = [0, 0, -depth];

    for (let i = 0; i < ring.length; i++) {
      const curr = ring[i];
      const next = ring[(i + 1) % ring.length];

      // Front facet
      vertices.push(
        frontCenter[0], frontCenter[1], frontCenter[2],
        curr[0], curr[1], 0,
        next[0], next[1], 0
      );

      // Back facet
      vertices.push(
        backCenter[0], backCenter[1], backCenter[2],
        next[0], next[1], 0,
        curr[0], curr[1], 0
      );
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame(({ clock }) => {
    if (starRef.current) {
      // Gentle sway facing the camera (never edge-on)
      starRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.9) * 0.28;
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 2.6) * 0.05;
      starRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group ref={starRef} position={[0, 4.75, 0]}>
      <mesh geometry={starGeo}>
        <meshStandardMaterial
          color="#ffe999"
          emissive="#ffbe33"
          emissiveIntensity={2.6 * opacity}
          metalness={0.88}
          roughness={0.14}
          transparent
          opacity={opacity}
        />
      </mesh>
      <pointLight color="#ffd666" intensity={6.5 * opacity} distance={14} decay={2} />
    </group>
  );
};

export const ChristmasTreeScene: React.FC<ChristmasTreeSceneProps> = ({
  memories,
  transitionProgress,
  onEnterUniverse,
  onSelectPhoto,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const foliageMeshRef = useRef<THREE.InstancedMesh>(null);
  const glossyOrnamentRef = useRef<THREE.InstancedMesh>(null);
  const matteOrnamentRef = useRef<THREE.InstancedMesh>(null);
  const glitterOrnamentRef = useRef<THREE.InstancedMesh>(null);
  const pineconeRef = useRef<THREE.InstancedMesh>(null);
  const sparkleMatRef = useRef<THREE.ShaderMaterial>(null);

  const opacity = Math.max(0, 1 - transitionProgress * 1.45);
  const pineBoughTex = useMemo(() => getPineBoughTexture(), []);

  // 3,400 feathery alpha-cutout pine boughs radiating outward and drooping naturally
  const foliageCount = 3400;
  const foliageData = useMemo(() => {
    const arr: { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; color: THREE.Color }[] = [];
    const tints = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#d8f0e2'),
      new THREE.Color('#b8dec9'),
      new THREE.Color('#e8f7ee'),
      new THREE.Color('#9ec9b2'),
    ];

    for (let i = 0; i < foliageCount; i++) {
      const u = Math.random();
      const h = 1 - Math.sqrt(u); // 0 bottom -> 1 top
      const y = -4.2 + h * 8.65;

      // Natural tiered evergreen silhouette
      const boughWave = 1 + 0.09 * Math.sin(h * Math.PI * 16);
      const maxR = (3.45 * (1 - h) + 0.16 * h) * boughWave;
      const r = maxR * (0.28 + 0.72 * Math.pow(Math.random(), 0.52));
      const angle = Math.random() * Math.PI * 2;

      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      // Orient bough radiating outward from trunk and drooping gracefully downward
      const outwardYaw = Math.atan2(x, z);
      const droopPitch = 0.85 + (1 - h) * 0.35 + (Math.random() - 0.5) * 0.35;
      const roll = (Math.random() - 0.5) * 0.9;
      const rot = new THREE.Euler(droopPitch, outwardYaw, roll, 'YXZ');

      const baseScale = (1.15 + Math.random() * 0.65) * (1.08 - h * 0.56);
      const scale = new THREE.Vector3(baseScale, baseScale * 1.15, 1);

      const color = tints[Math.floor(Math.random() * tints.length)].clone();
      // Slightly darker deeper inside the tree for realistic ambient occlusion
      const depthShade = 0.52 + 0.48 * (r / Math.max(maxR, 0.2));
      color.multiplyScalar(depthShade);

      arr.push({ pos: new THREE.Vector3(x, y, z), rot, scale, color });
    }
    return arr;
  }, []);

  useEffect(() => {
    if (!foliageMeshRef.current) return;
    const dummy = new THREE.Object3D();
    foliageData.forEach((item, i) => {
      dummy.position.copy(item.pos);
      dummy.rotation.copy(item.rot);
      dummy.scale.copy(item.scale);
      dummy.updateMatrix();
      foliageMeshRef.current!.setMatrixAt(i, dummy.matrix);
      foliageMeshRef.current!.setColorAt(i, item.color);
    });
    foliageMeshRef.current.instanceMatrix.needsUpdate = true;
    if (foliageMeshRef.current.instanceColor) {
      foliageMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [foliageData]);

  // 700 twinkling warm golden fairy lights embedded in the branches
  const sparkleGeo = useMemo(() => {
    const count = 700;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = -3.95 + t * 8.2;
      const r = (3.68 * (1 - t) + 0.26 * t) + 0.08 + (Math.random() - 0.5) * 0.14;
      const angle = t * Math.PI * 2 * 14.5 + (Math.random() - 0.5) * 0.4;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * r;
      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 0.7 + Math.random() * 1.1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, []);

  const sparkleUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    }),
    []
  );

  // Premium ornaments split into 3 finishes: Glossy (60), Matte (45), Glitter (45)
  const { glossyOrnaments, matteOrnaments, glitterOrnaments } = useMemo(() => {
    const glossy: { pos: THREE.Vector3; scale: number; color: THREE.Color }[] = [];
    const matte: { pos: THREE.Vector3; scale: number; color: THREE.Color }[] = [];
    const glitter: { pos: THREE.Vector3; scale: number; color: THREE.Color }[] = [];

    const glossyColors = [new THREE.Color('#d91c28'), new THREE.Color('#f7cc54'), new THREE.Color('#e8eef5')];
    const matteColors = [new THREE.Color('#a61722'), new THREE.Color('#d9a94e'), new THREE.Color('#c2ccd6')];
    const glitterColors = [new THREE.Color('#ffe07a'), new THREE.Color('#f2f5f8'), new THREE.Color('#e63946')];

    const total = 150;
    for (let i = 0; i < total; i++) {
      const t = (i + 0.5) / total;
      const y = -3.7 + t * 7.6;
      const r = (3.55 * (1 - t) + 0.34 * t) + 0.12;
      const angle = i * 2.39996;
      const pos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      // Larger baubles on lower boughs, smaller delicate ones near the top
      const scale = (0.14 + (i % 4) * 0.038) * (1.08 - t * 0.38);

      if (i % 3 === 0) {
        glossy.push({ pos, scale, color: glossyColors[glossy.length % glossyColors.length] });
      } else if (i % 3 === 1) {
        matte.push({ pos, scale, color: matteColors[matte.length % matteColors.length] });
      } else {
        glitter.push({ pos, scale, color: glitterColors[glitter.length % glitterColors.length] });
      }
    }
    return { glossyOrnaments: glossy, matteOrnaments: matte, glitterOrnaments: glitter };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const populate = (
      mesh: THREE.InstancedMesh | null,
      list: { pos: THREE.Vector3; scale: number; color: THREE.Color }[]
    ) => {
      if (!mesh) return;
      list.forEach((item, i) => {
        dummy.position.copy(item.pos);
        dummy.scale.setScalar(item.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, item.color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    populate(glossyOrnamentRef.current, glossyOrnaments);
    populate(matteOrnamentRef.current, matteOrnaments);
    populate(glitterOrnamentRef.current, glitterOrnaments);
  }, [glossyOrnaments, matteOrnaments, glitterOrnaments]);

  // 48 realistic pinecones nestled on the branches
  const pineconeCount = 48;
  useEffect(() => {
    if (!pineconeRef.current) return;
    const dummy = new THREE.Object3D();
    const brown1 = new THREE.Color('#5c381e');
    const brown2 = new THREE.Color('#734828');
    for (let i = 0; i < pineconeCount; i++) {
      const t = (i + 0.5) / pineconeCount;
      const y = -3.75 + t * 7.5;
      const r = (3.45 * (1 - t) + 0.35 * t) + 0.08;
      const angle = i * 2.39996 + 1.1;
      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      dummy.rotation.set(0.35, -angle, (i % 2 === 0 ? 1 : -1) * 0.2);
      const s = (0.14 + (i % 3) * 0.03) * (1.05 - t * 0.35);
      dummy.scale.set(s * 0.85, s * 1.45, s * 0.85);
      dummy.updateMatrix();
      pineconeRef.current.setMatrixAt(i, dummy.matrix);
      pineconeRef.current.setColorAt(i, i % 2 === 0 ? brown1 : brown2);
    }
    pineconeRef.current.instanceMatrix.needsUpdate = true;
    if (pineconeRef.current.instanceColor) pineconeRef.current.instanceColor.needsUpdate = true;
  }, []);

  // 10 cute teddy bears nestled around the tree
  const treeTeddies = useMemo(() => {
    const list: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const t = (i + 0.5) / 10;
      const y = -3.3 + t * 6.4;
      const r = (3.35 * (1 - t) + 0.55 * t) + 0.18;
      const angle = i * 2.15 + 0.4;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      list.push({
        pos: [x, y, z],
        rot: [-0.1, Math.atan2(x, z), (i % 2 === 0 ? 1 : -1) * 0.12],
        scale: 0.42 - t * 0.12,
      });
    }
    return list;
  }, []);

  // Gift boxes around the base
  const giftBoxes = useMemo(
    () => [
      { pos: [-2.15, -4.48, 1.65] as [number, number, number], size: [0.92, 0.72, 0.92] as [number, number, number], color: '#b81d27', rot: 0.32 },
      { pos: [1.95, -4.44, 1.85] as [number, number, number], size: [1.0, 0.82, 0.78] as [number, number, number], color: '#dba634', rot: -0.42 },
      { pos: [0.15, -4.54, 2.5] as [number, number, number], size: [0.78, 0.62, 0.78] as [number, number, number], color: '#115432', rot: 0.18 },
      { pos: [-1.45, -4.52, -2.05] as [number, number, number], size: [0.94, 0.68, 0.94] as [number, number, number], color: '#9c1922', rot: 0.82 },
      { pos: [2.25, -4.5, -1.35] as [number, number, number], size: [0.82, 0.7, 0.82] as [number, number, number], color: '#cfa032', rot: -0.24 },
    ],
    []
  );

  useFrame(({ clock }, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.11;
      const s = 1 + transitionProgress * 0.65;
      groupRef.current.scale.setScalar(s);
    }
    if (sparkleMatRef.current) {
      sparkleMatRef.current.uniforms.uTime.value = clock.getElapsedTime();
      sparkleMatRef.current.uniforms.uOpacity.value = opacity;
    }
  });

  if (opacity <= 0.01) return null;

  return (
    <group
      ref={groupRef}
      position={[0, -1.05, 0]}
      onClick={(e) => {
        if (transitionProgress > 0.1) return;
        e.stopPropagation();
        onEnterUniverse();
      }}
      onPointerOver={() => {
        if (transitionProgress < 0.1) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Inner dark evergreen core */}
      <mesh position={[0, 0.1, 0]}>
        <coneGeometry args={[2.95, 8.2, 24]} />
        <meshStandardMaterial color="#051c10" roughness={0.95} transparent opacity={opacity * 0.98} />
      </mesh>

      {/* Tree trunk */}
      <mesh position={[0, -4.3, 0]}>
        <cylinderGeometry args={[0.42, 0.56, 1.4, 16]} />
        <meshStandardMaterial color="#361e10" roughness={0.9} transparent opacity={opacity} />
      </mesh>

      {/* 3,400 realistic feathery pine-needle boughs */}
      <instancedMesh ref={foliageMeshRef} args={[undefined, undefined, foliageCount]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={pineBoughTex}
          alphaTest={0.32}
          side={THREE.DoubleSide}
          roughness={0.85}
          metalness={0.04}
          transparent
          opacity={opacity}
        />
      </instancedMesh>

      {/* 700 twinkling warm golden fairy lights */}
      <points geometry={sparkleGeo}>
        <shaderMaterial
          ref={sparkleMatRef}
          vertexShader={treeSparkleVertex}
          fragmentShader={treeSparkleFragment}
          uniforms={sparkleUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Glossy mirror-finish ornaments */}
      <instancedMesh ref={glossyOrnamentRef} args={[undefined, undefined, glossyOrnaments.length]}>
        <sphereGeometry args={[1, 22, 22]} />
        <meshStandardMaterial metalness={0.96} roughness={0.08} transparent opacity={opacity} />
      </instancedMesh>

      {/* Matte velvet-finish ornaments */}
      <instancedMesh ref={matteOrnamentRef} args={[undefined, undefined, matteOrnaments.length]}>
        <sphereGeometry args={[1, 18, 18]} />
        <meshStandardMaterial metalness={0.14} roughness={0.72} transparent opacity={opacity} />
      </instancedMesh>

      {/* Sparkling glitter-finish ornaments */}
      <instancedMesh ref={glitterOrnamentRef} args={[undefined, undefined, glitterOrnaments.length]}>
        <sphereGeometry args={[1, 18, 18]} />
        <meshStandardMaterial
          metalness={0.7}
          roughness={0.28}
          emissive="#a67c22"
          emissiveIntensity={0.35 * opacity}
          transparent
          opacity={opacity}
        />
      </instancedMesh>

      {/* Pinecones nestled among the pine boughs */}
      <instancedMesh ref={pineconeRef} args={[undefined, undefined, pineconeCount]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.85} metalness={0.08} transparent opacity={opacity} />
      </instancedMesh>

      {/* Cute teddy bears tucked into the tree */}
      {treeTeddies.map((teddy, idx) => (
        <TeddyBear
          key={idx}
          position={teddy.pos}
          rotation={teddy.rot}
          scale={teddy.scale}
          opacity={opacity}
        />
      ))}

      {/* Warm cozy point lights inside tree casting reflections on glossy baubles */}
      <pointLight position={[2.2, -1.5, 2.5]} color="#ffcf6b" intensity={3.2 * opacity} distance={10} decay={2} />
      <pointLight position={[-2.2, 1.0, 2.2]} color="#ffe299" intensity={2.6 * opacity} distance={10} decay={2} />

      {/* Gift boxes around the base */}
      {giftBoxes.map((box, idx) => (
        <group key={idx} position={box.pos} rotation={[0, box.rot, 0]}>
          <mesh>
            <boxGeometry args={box.size} />
            <meshStandardMaterial color={box.color} roughness={0.38} metalness={0.28} transparent opacity={opacity} />
          </mesh>
          <mesh>
            <boxGeometry args={[box.size[0] + 0.03, box.size[1] + 0.03, 0.13]} />
            <meshStandardMaterial color="#f5cf64" metalness={0.85} roughness={0.2} transparent opacity={opacity} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.13, box.size[1] + 0.03, box.size[2] + 0.03]} />
            <meshStandardMaterial color="#f5cf64" metalness={0.85} roughness={0.2} transparent opacity={opacity} />
          </mesh>
        </group>
      ))}

      {/* Sculpted 3D 5-pointed golden star facing the camera */}
      <GlowingStarTopper opacity={opacity} />

      {/* Draped fairy-light garland & 68 Polaroid memories */}
      <PhotoRibbon memories={memories} opacity={opacity} onSelectPhoto={onSelectPhoto} />
    </group>
  );
};
