import React, { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';
import { PhotoMemory } from '../types/memory';
import { getMemoryHighResUrl } from '../utils/photoTextureCache';

interface PhotoViewerProps {
  memory: PhotoMemory | null;
  onClose: () => void;
}

export const PhotoViewer: React.FC<PhotoViewerProps> = ({ memory, onClose }) => {
  const highResSrc = useMemo(
    () => (memory ? getMemoryHighResUrl(memory) : null),
    [memory]
  );

  useEffect(() => {
    if (!memory) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [memory, onClose]);

  if (!memory || !highResSrc) return null;

  return (
    <div className="photo-viewer-backdrop" onClick={onClose}>
      <div
        className="photo-viewer-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={memory.title}
      >
        <button
          className="photo-viewer-close"
          onClick={onClose}
          aria-label="Close memory"
        >
          <X size={18} />
        </button>

        <div className="photo-viewer-frame">
          {memory.mediaType === 'video' ? (
            <video
              src={highResSrc}
              controls
              autoPlay
              loop
              playsInline
              style={{
                display: 'block',
                maxWidth: 'min(82vw, 760px)',
                maxHeight: '76vh',
                borderRadius: '8px',
              }}
            />
          ) : (
            <img src={highResSrc} alt={memory.title} />
          )}
        </div>
      </div>
    </div>
  );
};
