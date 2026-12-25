import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';

interface ChristmasLightingProps {
  transitionProgress: number;
}

const backdropVertex = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Rich winter night gradient: dark midnight blue at top -> deep forest emerald at bottom
const backdropFragment = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec3 dir = normalize(vWorldPos);
    float yNorm = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 midnightBlue = vec3(0.012, 0.032, 0.088);
    vec3 deepForest = vec3(0.016, 0.095, 0.058);
    vec3 horizonEmerald = vec3(0.035, 0.155, 0.095);

    vec3 col = mix(deepForest, midnightBlue, smoothstep(0.32, 0.88, yNorm));
    float horizonBand = exp(-pow((dir.y + 0.08) * 3.2, 2.0));
    col += horizonEmerald * horizonBand * 0.35;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const bokehVertex = /* glsl */ `
  uniform float uTime;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.2 + aPhase) * 0.8;
    pos.x += cos(uTime * 0.16 + aPhase) * 0.6;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aSize * (340.0 / max(-mvPos.z, 10.0));
    gl_PointSize = clamp(gl_PointSize, 8.0, 95.0);
    vColor = aColor;
    vAlpha = 0.14 + 0.12 * sin(uTime * 0.9 + aPhase);
  }
`;

const bokehFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    // Soft out-of-focus bokeh disc with gentle edge ring
    float disc = smoothstep(0.5, 0.28, d);
    float softCore = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, (disc * 0.65 + softCore * 0.35) * vAlpha);
  }
`;

export const ChristmasLighting: React.FC<ChristmasLightingProps> = ({
  transitionProgress,
}) => {
  const backdropUniforms = useMemo(() => ({}), []);
  const bokehMatRef = useRef<THREE.ShaderMaterial>(null);

  const bokehUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  // 70 soft distant bokeh orbs for cinematic depth
  const bokehGeo = useMemo(() => {
    const count = 70;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#ffd875'), // warm gold
      new THREE.Color('#ffecc2'), // champagne
      new THREE.Color('#7ec8e3'), // winter ice blue
      new THREE.Color('#52b788'), // emerald mist
    ];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 34 + Math.random() * 26;
      positions[i * 3] = Math.cos(angle) * dist;
      positions[i * 3 + 1] = (Math.random() - 0.45) * 28;
      positions[i * 3 + 2] = Math.sin(angle) * dist;
      sizes[i] = 4.5 + Math.random() * 7.5;
      phases[i] = Math.random() * Math.PI * 2;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useFrame(({ clock }) => {
    if (bokehMatRef.current) {
      bokehMatRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <>
      <color attach="background" args={['#041218']} />
      <fogExp2 attach="fog" args={['#051918', 0.015 - transitionProgress * 0.004]} />

      {/* Rich winter night gradient sky dome (midnight blue -> deep forest green) */}
      <mesh scale={95}>
        <sphereGeometry args={[1, 32, 32]} />
        <shaderMaterial
          vertexShader={backdropVertex}
          fragmentShader={backdropFragment}
          uniforms={backdropUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Soft distant bokeh lights for atmospheric depth */}
      <points geometry={bokehGeo} frustumCulled={false}>
        <shaderMaterial
          ref={bokehMatRef}
          vertexShader={bokehVertex}
          fragmentShader={bokehFragment}
          uniforms={bokehUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 100% local procedural studio reflections */}
      <Environment resolution={256}>
        <Lightformer
          form="ring"
          intensity={2.6}
          color="#ffe6a3"
          scale={12}
          position={[0, 10, 6]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={2.2}
          color="#ffd166"
          scale={6}
          position={[10, 4, 8]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#52b788"
          scale={[14, 8, 1]}
          position={[-10, 2, -6]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.3}
          color="#ff6b6b"
          scale={5}
          position={[-8, -5, 8]}
          target={[0, 0, 0]}
        />
      </Environment>

      <ambientLight intensity={0.62 + transitionProgress * 0.22} color="#c4e0eb" />
      <directionalLight position={[10, 14, 14]} intensity={2.1} color="#ffe9b3" />
      <directionalLight position={[-12, 8, -10]} intensity={1.1} color="#64c7a0" />

      <pointLight
        position={[0, 1.0, 5]}
        intensity={3.0 + transitionProgress * 1.5}
        distance={38}
        decay={1.7}
        color="#ffd478"
      />
    </>
  );
};
