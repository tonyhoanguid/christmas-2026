import React, { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { SceneMode } from '../types/memory';

interface CameraControllerProps {
  mode: SceneMode;
  isPhotoOpen: boolean;
  onZoomEnterUniverse: () => void;
}

export const CameraController: React.FC<CameraControllerProps> = ({
  mode,
  isPhotoOpen,
  onZoomEnterUniverse,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const hasTriggeredZoomRef = useRef(false);

  // Trigger GSAP camera choreography when transitioning between scenes
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (mode === 'transitioning-to-universe') {
      hasTriggeredZoomRef.current = true;
      controls.enabled = false;

      const tl = gsap.timeline({
        onComplete: () => {
          controls.enabled = true;
        },
      });

      // Step 1: Approach into the heart of the Christmas tree
      tl.to(camera.position, {
        x: 0,
        y: 0.9,
        z: 4.2,
        duration: 1.05,
        ease: 'power2.in',
        onUpdate: () => camera.lookAt(0, 0.3, 0),
      });

      // Step 2: Emerge smoothly into the expansive Christmas universe
      tl.to(camera.position, {
        x: 0,
        y: 0.6,
        z: 15.5,
        duration: 1.35,
        ease: 'power2.out',
        onUpdate: () => camera.lookAt(0, 0, -2),
      });

      gsap.to(controls.target, {
        x: 0,
        y: 0,
        z: -2,
        duration: 2.2,
        ease: 'power2.inOut',
      });
    } else if (mode === 'transitioning-to-tree') {
      hasTriggeredZoomRef.current = false;
      controls.enabled = false;

      gsap.to(camera.position, {
        x: 0,
        y: 0.6,
        z: 17.2,
        duration: 1.9,
        ease: 'power2.inOut',
        onComplete: () => {
          controls.enabled = true;
        },
      });

      gsap.to(controls.target, {
        x: 0,
        y: -0.5,
        z: 0,
        duration: 1.9,
        ease: 'power2.inOut',
      });
    }
  }, [mode, camera]);

  // Detect zoom-in gesture on Scene 1 to smoothly enter Scene 2
  useFrame(() => {
    if (mode === 'tree' && !hasTriggeredZoomRef.current && !isPhotoOpen) {
      const dist = camera.position.length();
      if (dist < 9.4) {
        hasTriggeredZoomRef.current = true;
        onZoomEnterUniverse();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={
        !isPhotoOpen &&
        mode !== 'transitioning-to-universe' &&
        mode !== 'transitioning-to-tree'
      }
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.65}
      zoomSpeed={0.85}
      minDistance={mode === 'tree' ? 7.5 : 4.5}
      maxDistance={mode === 'tree' ? 22 : 34}
      maxPolarAngle={Math.PI * 0.85}
      minPolarAngle={Math.PI * 0.15}
    />
  );
};
