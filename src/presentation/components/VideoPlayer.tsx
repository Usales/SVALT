import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import '../styles/global.css';

interface VideoPlayerProps {
  video: {
    title: string;
    videoUrl: string;
    description: string;
    category: string;
  };
  onClose: () => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, onClose }) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isYouTube = video.videoUrl.includes('youtube.com') || video.videoUrl.includes('youtu.be');

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.fromTo(overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: 'power2.out' }
      )
        .fromTo(modalRef.current,
          { y: 30, opacity: 0, scale: 0.95 },
          { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' },
          '-=0.2'
        );
    }, overlayRef);

    if (!isYouTube && videoRef.current) {
      videoRef.current.load();
      videoRef.current.play().catch(err => console.log('Autoplay blocked:', err));
    }

    return () => ctx.revert();
  }, [video.videoUrl, isYouTube]);

  return (
    <div className="player-overlay" ref={overlayRef} onClick={onClose}>
      <div className="player-modal" ref={modalRef} onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose} aria-label="Fechar">
          <span className="close-icon">×</span>
        </button>

        <div className="video-wrapper">
          {isYouTube ? (
            <iframe
              width="100%"
              height="100%"
              src={`${video.videoUrl}?autoplay=1&mute=1&modestbranding=1&rel=0`}
              title={video.title}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="main-video"
            />
          ) : (
            <video
              ref={videoRef}
              src={video.videoUrl}
              controls
              autoPlay
              muted
              className="main-video"
              playsInline
            >
              Seu navegador não suporta vídeos.
            </video>
          )}
        </div>

        <div className="player-footer">
          <div className="player-meta">
            <span className="player-category">{video.category}</span>
            <h2 className="player-title">{video.title}</h2>
          </div>
          <p className="player-description">{video.description}</p>
        </div>
      </div>

      <style>{`
        .player-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(2, 6, 23, 0.98);
          backdrop-filter: blur(25px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 20px;
        }
        
        .player-modal {
          position: relative;
          width: 100%;
          max-width: 1200px;
          background: #000;
          border-radius: 24px;
          overflow: hidden;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .close-btn {
          position: absolute;
          top: 24px;
          right: 24px;
          width: 48px;
          height: 48px;
          background: #ef4444;
          border-radius: 50%;
          color: white;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
        }
        .close-btn:hover {
          transform: scale(1.1) rotate(90deg);
          background: #ff5555;
        }
        .close-icon { font-size: 32px; font-weight: bold; }

        .video-wrapper {
          width: 100%;
          aspect-ratio: 16/9;
          background: black;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .main-video {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .player-footer {
          padding: 40px;
          background: linear-gradient(to bottom, #0f172a, #020617);
          border-top: 1px solid rgba(255, 255, 255, 0.05);
        }
        
        .player-category {
          color: var(--color-accent-primary);
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 3px;
          margin-bottom: 8px;
          display: block;
        }

        .player-title {
          font-size: 32px;
          margin-bottom: 16px;
          font-family: var(--font-title);
          color: white;
          font-weight: 700;
        }
        
        .player-description {
          color: #94a3b8;
          font-size: 16px;
          max-width: 900px;
          line-height: 1.6;
        }

        @media (max-width: 768px) {
          .player-modal { width: 95%; }
          .player-footer { padding: 24px; }
          .player-title { font-size: 24px; }
          .player-description { font-size: 14px; }
        }
      `}</style>
    </div>
  );
};

export default VideoPlayer;
