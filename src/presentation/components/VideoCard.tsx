import React, { useCallback, useEffect, useState } from 'react';
import type { Video } from '../../domain/entities/Video';
import '../styles/global.css';

interface VideoCardProps {
    video: Video;
    onClick: (video: Video) => void;
    /** Se definido, substitui a tag de duração no canto superior direito (ex.: "Vídeo 00"). */
    mediaCornerLabel?: string;
}

/** Placeholder estável se a capa externa falhar (Unsplash/CDN, rede, referrer). */
function fallbackThumbnailUrl(videoId: string): string {
    return `https://picsum.photos/seed/svalt-${encodeURIComponent(videoId)}/800/450`;
}

const VideoCard: React.FC<VideoCardProps> = ({ video, onClick, mediaCornerLabel }) => {
    const [thumbSrc, setThumbSrc] = useState(video.thumbnailUrl);
    useEffect(() => {
        setThumbSrc(video.thumbnailUrl);
    }, [video.thumbnailUrl, video.id]);

    const handleThumbError = useCallback(() => {
        setThumbSrc((prev) => {
            const fb = fallbackThumbnailUrl(video.id);
            return prev === fb ? prev : fb;
        });
    }, [video.id]);

    return (
        <div className="video-card-container animate-fade-in" onClick={() => onClick(video)}>
            <div className="card-media">
                <img
                    src={thumbSrc}
                    alt={video.title}
                    className="thumbnail"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    onError={handleThumbError}
                />
                <div className="overlay">
                    <div className="play-button">
                        <span className="play-icon">▶</span>
                    </div>
                </div>
                {mediaCornerLabel ? (
                    <span className="media-corner-tag">{mediaCornerLabel}</span>
                ) : (
                    <span className="duration-tag">{video.duration}</span>
                )}
            </div>

            <div className="card-content">
                <div className="card-header">
                    <span className="platform-badge platform-badge--course">
                        {video.category}
                    </span>
                </div>

                <h3 className="video-title">{video.title}</h3>

                <div className="metadata">
                    <span className="author">{video.metadata.author}</span>
                    <span className="separator">•</span>
                    <span className="stats">{video.metadata.views.toLocaleString()} visualizações</span>
                </div>

                <p className="description">{video.description}</p>
            </div>

            <style>{`
        .video-card-container {
          background: var(--color-bg-surface);
          border-radius: var(--radius-lg);
          border: 1px solid var(--glass-border);
          overflow: hidden;
          cursor: pointer;
          transition: var(--trans-normal);
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        
        .video-card-container:hover {
          transform: translateY(-8px) scale(1.02);
          border-color: rgba(255, 255, 255, 0.2);
          box-shadow: var(--shadow-lg), 0 0 20px var(--color-accent-glow);
          background: var(--color-bg-elevated);
        }

        .card-media {
          position: relative;
          aspect-ratio: 16/9;
          overflow: hidden;
          background: linear-gradient(
            145deg,
            var(--color-bg-elevated) 0%,
            rgba(99, 102, 241, 0.25) 45%,
            var(--color-bg-surface) 100%
          );
        }
        
        .thumbnail {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform var(--trans-slow);
        }
        
        .video-card-container:hover .thumbnail {
          transform: scale(1.1);
        }

        .overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transition: var(--trans-fast);
        }
        
        .video-card-container:hover .overlay {
          opacity: 1;
        }

        .play-button {
          width: 48px;
          height: 48px;
          background: var(--color-accent-primary);
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          transform: scale(0.5);
          transition: var(--trans-normal);
          box-shadow: 0 0 15px var(--color-accent-primary);
        }
        
        .video-card-container:hover .play-button {
          transform: scale(1);
        }
        
        .play-icon {
          color: white;
          font-size: 20px;
          margin-left: 3px;
        }

        .duration-tag {
          position: absolute;
          bottom: var(--space-2);
          right: var(--space-2);
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(4px);
          padding: var(--space-1) var(--space-2);
          border-radius: var(--radius-xs);
          font-size: var(--text-micro);
          font-weight: var(--weight-bold);
          color: white;
        }
        .media-corner-tag {
          position: absolute;
          top: var(--space-2);
          right: var(--space-2);
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(4px);
          padding: var(--space-1) var(--space-2);
          border-radius: var(--radius-xs);
          font-size: var(--text-micro);
          font-weight: var(--weight-bold);
          color: white;
          line-height: 1.2;
          text-align: center;
          min-width: 52px;
        }

        .card-content {
          padding: var(--space-5);
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .card-header {
          margin-bottom: var(--space-2);
        }

        .platform-badge {
          font-size: 10px;
          font-weight: var(--weight-bold);
          text-transform: uppercase;
          padding: 2px 8px;
          border-radius: var(--radius-full);
          border: 1px solid currentColor;
        }
        
        .platform-badge--course {
          color: var(--color-accent-primary);
          background: rgba(99, 102, 241, 0.12);
          border-color: rgba(99, 102, 241, 0.45);
          text-transform: none;
          font-weight: var(--weight-semibold);
          letter-spacing: 0.02em;
          max-width: 100%;
          white-space: normal;
          line-height: 1.25;
        }

        .video-title {
          font-size: var(--text-body);
          font-weight: var(--weight-bold);
          margin-bottom: var(--space-2);
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .metadata {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          margin-bottom: var(--space-4);
          font-size: var(--text-micro);
          color: var(--color-text-muted);
        }
        
        .author {
          font-weight: var(--weight-medium);
          color: var(--color-text-secondary);
        }

        .description {
          font-size: var(--text-small);
          color: var(--color-text-muted);
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          margin-top: auto;
        }
      `}</style>
        </div>
    );
};

export default VideoCard;
