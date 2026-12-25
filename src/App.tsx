import React, { Suspense, useCallback, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import { SHARED_MEMORIES } from './data/memories';
import { PhotoMemory, SceneMode } from './types/memory';
import { ChristmasLighting } from './components/ChristmasLighting';
import { ChristmasTreeScene } from './components/ChristmasTreeScene';
import { ChristmasUniverseScene } from './components/ChristmasUniverseScene';
import { SnowParticleSystem } from './components/SnowParticleSystem';
import { CameraController } from './components/CameraController';
import { PhotoViewer } from './components/PhotoViewer';
import { BackgroundMusic } from './components/BackgroundMusic';

export const App: React.FC = () => {
  const [mode, setMode] = useState<SceneMode>('tree');
  const [transitionProgress, setTransitionProgress] = useState<number>(0);
  const [selectedMemory, setSelectedMemory] = useState<PhotoMemory | null>(null);
  const tweenObjRef = useRef({ progress: 0 });

  const enterUniverse = useCallback(() => {
    if (mode !== 'tree') return;
    setMode('transitioning-to-universe');
    gsap.killTweensOf(tweenObjRef.current);
    gsap.to(tweenObjRef.current, {
      progress: 1,
      duration: 2.35,
      ease: 'power2.inOut',
      onUpdate: () => setTransitionProgress(tweenObjRef.current.progress),
      onComplete: () => {
        setTransitionProgress(1);
        setMode('universe');
      },
    });
  }, [mode]);

  const returnToTree = useCallback(() => {
    if (mode !== 'universe') return;
    setSelectedMemory(null);
    setMode('transitioning-to-tree');
    gsap.killTweensOf(tweenObjRef.current);
    gsap.to(tweenObjRef.current, {
      progress: 0,
      duration: 1.9,
      ease: 'power2.inOut',
      onUpdate: () => setTransitionProgress(tweenObjRef.current.progress),
      onComplete: () => {
        setTransitionProgress(0);
        setMode('tree');
      },
    });
  }, [mode]);

  const handleSelectPhoto = useCallback((memory: PhotoMemory) => {
    setSelectedMemory(memory);
  }, []);

  const isUniverse = mode === 'universe' || mode === 'transitioning-to-universe';

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.6, 17.2], fov: 46, near: 0.1, far: 140 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <Suspense fallback={null}>
          <ChristmasLighting transitionProgress={transitionProgress} />

          <SnowParticleSystem transitionProgress={transitionProgress} />

          <ChristmasTreeScene
            memories={SHARED_MEMORIES}
            transitionProgress={transitionProgress}
            onEnterUniverse={enterUniverse}
            onSelectPhoto={handleSelectPhoto}
          />

          <ChristmasUniverseScene
            memories={SHARED_MEMORIES}
            transitionProgress={transitionProgress}
            selectedMemoryId={selectedMemory?.id ?? null}
            onSelectPhoto={handleSelectPhoto}
          />

          <CameraController
            mode={mode}
            isPhotoOpen={selectedMemory !== null}
            onZoomEnterUniverse={enterUniverse}
          />

          <EffectComposer multisampling={0}>
            <Bloom
              intensity={1.25}
              luminanceThreshold={0.72}
              luminanceSmoothing={0.85}
              mipmapBlur
            />
            <Vignette eskil={false} offset={0.2} darkness={0.42} />
          </EffectComposer>
        </Suspense>
      </Canvas>

      {/* Cinematic HUD */}
      <div className="hud-layer">
        <header className="hud-header">
          <h1 className="merry-title">Merry Christmas</h1>
          <p className="merry-subtitle">
            {isUniverse
              ? 'Chạm vào từng bức ảnh hoặc tấm thiệp ở giữa để xem lại kỷ niệm của tụi mình nhé'
              : 'Chạm vào cây thông hoặc phóng to để bước vào thế giới kỷ niệm của đôi mình nhé'}
          </p>
        </header>

        <footer className="hud-footer" style={{ justifyContent: 'flex-end' }}>
          <div className="hud-actions">
            <BackgroundMusic pausedForVideo={selectedMemory?.mediaType === 'video'} />
            {mode === 'tree' && (
              <button className="hud-btn hud-btn-primary" onClick={enterUniverse}>
                Mở Thế Giới Kỷ Niệm
              </button>
            )}
            {mode === 'universe' && (
              <button className="hud-btn" onClick={returnToTree}>
                Quay Lại Cây Thông Noel
              </button>
            )}
          </div>
        </footer>
      </div>

      {/* High-resolution Photo Viewer */}
      <PhotoViewer
        memory={selectedMemory}
        onClose={() => setSelectedMemory(null)}
      />
    </div>
  );
};

export default App;
