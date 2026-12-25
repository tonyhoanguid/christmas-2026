import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface SnowParticleSystemProps {
  transitionProgress: number; // 0 = tree, 1 = universe
}

const snowVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uTransition;
  attribute float aScale;
  attribute float aSpeed;
  attribute float aPhase;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float heightSpan = 42.0;
    pos.y = mod(pos.y - uTime * aSpeed + 21.0, heightSpan) - 21.0;
    pos.x += sin(uTime * 0.45 + aPhase) * 0.7;
    pos.z += cos(uTime * 0.38 + aPhase * 1.3) * 0.7;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float sizeBoost = mix(1.0, 1.35, uTransition);
    gl_PointSize = aScale * sizeBoost * (260.0 / max(-mvPosition.z, 2.0));
    gl_PointSize = clamp(gl_PointSize, 1.5, 22.0);

    float depthFade = smoothstep(55.0, 6.0, -mvPosition.z);
    vAlpha = depthFade * (0.48 + 0.38 * sin(uTime * 1.4 + aPhase));
  }
`;

const snowFragmentShader = /* glsl */ `
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;
    float glow = smoothstep(0.5, 0.05, dist);
    vec3 col = mix(vec3(0.82, 0.96, 0.9), vec3(1.0, 0.99, 0.94), glow);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

const goldSparkleVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uTransition;
  attribute float aScale;
  attribute float aPhase;
  varying float vTwinkle;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.35 + aPhase) * 0.9;
    pos.x += cos(uTime * 0.28 + aPhase * 1.1) * 0.8;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float sparkle = 0.45 + 0.55 * sin(uTime * 2.6 + aPhase * 3.0);
    float sizeBoost = mix(0.85, 1.45, uTransition);
    gl_PointSize = aScale * sizeBoost * (0.7 + 0.6 * sparkle) * (280.0 / max(-mvPosition.z, 2.5));
    gl_PointSize = clamp(gl_PointSize, 1.5, 28.0);

    float depthFade = smoothstep(58.0, 5.0, -mvPosition.z);
    vTwinkle = sparkle * depthFade * mix(0.65, 1.0, uTransition);
  }
`;

const goldSparkleFragmentShader = /* glsl */ `
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;
    float core = smoothstep(0.45, 0.0, dist);
    float halo = pow(core, 1.8);
    vec3 color = mix(vec3(0.95, 0.72, 0.2), vec3(1.0, 0.97, 0.78), core);
    gl_FragColor = vec4(color, halo * vTwinkle);
  }
`;

export const SnowParticleSystem: React.FC<SnowParticleSystemProps> = ({
  transitionProgress,
}) => {
  const snowMatRef = useRef<THREE.ShaderMaterial>(null);
  const goldMatRef = useRef<THREE.ShaderMaterial>(null);

  // Adapt particle density on lower-power devices
  const isLowPower =
    typeof navigator !== 'undefined' &&
    navigator.hardwareConcurrency !== undefined &&
    navigator.hardwareConcurrency <= 4;

  const snowCount = isLowPower ? 1400 : 2800;
  const goldCount = isLowPower ? 1100 : 2400;

  const snowGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(snowCount * 3);
    const scales = new Float32Array(snowCount);
    const speeds = new Float32Array(snowCount);
    const phases = new Float32Array(snowCount);

    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 62;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 42;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 62;
      scales[i] = 0.6 + Math.random() * 1.4;
      speeds[i] = 0.45 + Math.random() * 1.15;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, [snowCount]);

  const goldGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(goldCount * 3);
    const scales = new Float32Array(goldCount);
    const phases = new Float32Array(goldCount);

    for (let i = 0; i < goldCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 58;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 38;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 58;
      scales[i] = 0.7 + Math.random() * 1.9;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, [goldCount]);

  const snowUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTransition: { value: 0 },
    }),
    []
  );

  const goldUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTransition: { value: 0 },
    }),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (snowMatRef.current) {
      snowMatRef.current.uniforms.uTime.value = t;
      snowMatRef.current.uniforms.uTransition.value = transitionProgress;
    }
    if (goldMatRef.current) {
      goldMatRef.current.uniforms.uTime.value = t;
      goldMatRef.current.uniforms.uTransition.value = transitionProgress;
    }
  });

  return (
    <group>
      <points geometry={snowGeo} frustumCulled={false}>
        <shaderMaterial
          ref={snowMatRef}
          vertexShader={snowVertexShader}
          fragmentShader={snowFragmentShader}
          uniforms={snowUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points geometry={goldGeo} frustumCulled={false}>
        <shaderMaterial
          ref={goldMatRef}
          vertexShader={goldSparkleVertexShader}
          fragmentShader={goldSparkleFragmentShader}
          uniforms={goldUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};
