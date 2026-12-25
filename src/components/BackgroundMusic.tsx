import React, { useEffect, useRef, useState } from 'react';

interface BackgroundMusicProps {
  /** Pause background music while a video memory is playing */
  pausedForVideo?: boolean;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        config: {
          height: string | number;
          width: string | number;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayer }) => void;
            onStateChange?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

const VIDEO_ID = 'vdX6DwxyVvc';

export const BackgroundMusic: React.FC<BackgroundMusicProps> = ({
  pausedForVideo = false,
}) => {
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const userMutedRef = useRef(false);

  useEffect(() => {
    const initPlayer = () => {
      if (!window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player('yt-bg-music-player', {
        height: 1,
        width: 1,
        videoId: VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 0,
          loop: 1,
          playlist: VIDEO_ID,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: (event) => {
            readyRef.current = true;
            event.target.setVolume(55);
          },
          onStateChange: (event) => {
            // 1 = playing, 2 = paused, 0 = ended
            if (event.data === 1) setIsPlaying(true);
            else if (event.data === 2 || event.data === 0) setIsPlaying(false);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };
    }

    // Start music gracefully on the user's very first interaction (browser autoplay policy)
    const handleFirstInteraction = () => {
      if (readyRef.current && playerRef.current && !userMutedRef.current) {
        playerRef.current.playVideo();
      }
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };

    window.addEventListener('pointerdown', handleFirstInteraction);
    window.addEventListener('keydown', handleFirstInteraction);

    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, []);

  // Automatically pause when a video memory is playing, resume when closed
  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    if (pausedForVideo) {
      playerRef.current.pauseVideo();
    } else if (!userMutedRef.current && isPlaying) {
      playerRef.current.playVideo();
    }
  }, [pausedForVideo]);

  const toggleMusic = () => {
    if (!readyRef.current || !playerRef.current) return;
    if (isPlaying) {
      userMutedRef.current = true;
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    } else {
      userMutedRef.current = false;
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  };

  return (
    <>
      {/* Hidden YouTube audio player */}
      <div
        style={{
          position: 'fixed',
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          bottom: 0,
          left: 0,
        }}
        aria-hidden="true"
      >
        <div id="yt-bg-music-player" />
      </div>

      <button className="hud-btn" onClick={toggleMusic}>
        {isPlaying ? 'Tắt Nhạc' : 'Bật Nhạc'}
      </button>
    </>
  );
};
