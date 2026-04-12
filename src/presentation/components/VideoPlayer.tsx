import { useLayoutEffect, useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import type { Video } from '../../domain/entities/Video';
import { lessonOrderFromVideo, partIndexFromVideoId } from '../../domain/lessonOrder';
import '../styles/global.css';

interface VideoPlayerProps {
  video: Video;
  onClose: () => void;
  /** Aulas da mesma disciplina (ordem do curso). */
  playlist?: Video[];
  onSelectFromPlaylist?: (video: Video) => void;
}

function safeDownloadName(title: string, ext: string): string {
  const base = title
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  return `${base || 'aula'}.${ext}`;
}

/** Garante URL /embed/… para o iframe (watch, youtu.be, shorts). */
function normalizeYouTubeEmbedUrl(raw: string): string {
  const u = raw.trim();
  if (u.includes('/embed/')) return u.split('?')[0];
  try {
    const parsed = new URL(u, 'https://www.youtube.com');
    const host = parsed.hostname.replace('www.', '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    const v = parsed.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}`;
    const shorts = parsed.pathname.match(/\/shorts\/([^/?]+)/);
    if (shorts) return `https://www.youtube.com/embed/${shorts[1]}`;
  } catch {
    /* ignore */
  }
  return u;
}

function youTubeEmbedSrc(url: string): string {
  const embed = normalizeYouTubeEmbedUrl(url);
  const params = 'autoplay=1&mute=1&modestbranding=1&rel=0';
  if (embed.includes('?')) {
    return /[?&]autoplay=/.test(embed) ? embed : `${embed}&${params}`;
  }
  return `${embed}?${params}`;
}

/** Rótulo curto na playlist (ex.: "Aula 00" ou "Aula 01 (2/3)" quando há vários vídeos na mesma aula). */
function playlistShortLabel(v: Video, playlist: Video[]): string {
  const m = v.title.match(/(Aula\s*0*\d+)/i);
  const base = m
    ? m[1].replace(/\s+/g, ' ').trim()
    : (() => {
        const m2 = v.title.match(/(V[ií]deo\s*0*\d+)/i);
        if (m2) return m2[1].replace(/\s+/g, ' ').trim();
        return v.title.length > 42 ? `${v.title.slice(0, 40)}…` : v.title;
      })();

  const ord = lessonOrderFromVideo(v);
  const peers = playlist
    .filter((o) => o.category === v.category && lessonOrderFromVideo(o) === ord)
    .slice()
    .sort((a, b) => {
      const pa = partIndexFromVideoId(a.id);
      const pb = partIndexFromVideoId(b.id);
      if (pa !== pb) return pa - pb;
      return a.id.localeCompare(b.id);
    });
  if (peers.length <= 1) return base;
  const idx = peers.findIndex((o) => o.id === v.id) + 1;
  return `${base} (${idx}/${peers.length})`;
}

function lessonGroupKey(v: Video): string {
  return `${v.category}:${lessonOrderFromVideo(v)}`;
}

function groupBaseLessonLabel(v: Video): string {
  const m = v.title.match(/(Aula\s*0*\d+)/i);
  if (m) return m[1].replace(/\s+/g, ' ').trim();
  const m2 = v.title.match(/(V[ií]deo\s*0*\d+)/i);
  if (m2) return m2[1].replace(/\s+/g, ' ').trim();
  return v.title.length > 36 ? `${v.title.slice(0, 34)}…` : v.title;
}

interface PlaylistLessonGroup {
  key: string;
  label: string;
  videos: Video[];
}

function buildLessonGroups(playlist: Video[]): PlaylistLessonGroup[] {
  const sorted = [...playlist].sort((a, b) => {
    const la = lessonOrderFromVideo(a);
    const lb = lessonOrderFromVideo(b);
    if (la !== lb) return la - lb;
    const pa = partIndexFromVideoId(a.id);
    const pb = partIndexFromVideoId(b.id);
    if (pa !== pb) return pa - pb;
    return a.id.localeCompare(b.id);
  });
  const keys: string[] = [];
  const map = new Map<string, Video[]>();
  for (const v of sorted) {
    const key = lessonGroupKey(v);
    if (!map.has(key)) {
      map.set(key, []);
      keys.push(key);
    }
    map.get(key)!.push(v);
  }
  return keys.map((key) => {
    const videos = map.get(key)!;
    return { key, videos, label: groupBaseLessonLabel(videos[0]) };
  });
}

/** Rótulo da linha interna (só parte N/M, sem repetir o nome da aula). */
function playlistNestedPartLabel(v: Video, playlist: Video[]): string {
  const ord = lessonOrderFromVideo(v);
  const peers = playlist
    .filter((o) => o.category === v.category && lessonOrderFromVideo(o) === ord)
    .slice()
    .sort((a, b) => {
      const pa = partIndexFromVideoId(a.id);
      const pb = partIndexFromVideoId(b.id);
      if (pa !== pb) return pa - pb;
      return a.id.localeCompare(b.id);
    });
  if (peers.length <= 1) return playlistShortLabel(v, playlist);
  const idx = peers.findIndex((o) => o.id === v.id) + 1;
  return `Parte ${idx} de ${peers.length}`;
}

const WATCHED_STORAGE_KEY = 'svalt-watched-lesson-ids';

function loadWatchedIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(WATCHED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function saveWatchedIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(WATCHED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    /* ignore quota / private mode */
  }
}

function IconCheckWatched() {
  return (
    <svg
      className="player-pl-watched-icon"
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      aria-hidden
    >
      <path
        d="M20 6L9 17l-5-5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconLockSoon() {
  return (
    <svg
      className="player-action-icon-lock"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      aria-hidden
    >
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M8 11V8a4 4 0 0 1 8 0v3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  video,
  onClose,
  playlist,
  onSelectFromPlaylist,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [visualized, setVisualized] = useState(false);
  /** Acordeão da playlist: null = todos os grupos com vários vídeos recolhidos. */
  const [expandedLessonKey, setExpandedLessonKey] = useState<string | null>(null);

  const lessonGroups = useMemo(
    () => (playlist && playlist.length > 0 ? buildLessonGroups(playlist) : []),
    [playlist]
  );

  const playlistSignature = useMemo(
    () => (playlist ? playlist.map((v) => v.id).join('|') : ''),
    [playlist]
  );

  useEffect(() => {
    setExpandedLessonKey(null);
  }, [playlistSignature]);

  const [playlistCollapsed, setPlaylistCollapsed] = useState(false);
  const [watchedIds, setWatchedIds] = useState<Set<string>>(loadWatchedIds);

  useEffect(() => {
    setPlaylistCollapsed(false);
  }, [video.id]);

  const handleSeenChange = useCallback(
    (checked: boolean) => {
      setVisualized(checked);
      setWatchedIds((prev) => {
        const next = new Set(prev);
        if (checked) next.add(video.id);
        else next.delete(video.id);
        saveWatchedIds(next);
        return next;
      });
    },
    [video.id]
  );

  const isYouTube =
    /youtube\.com|youtu\.be/i.test(video.videoUrl) && !/\.(mp4|webm|ogg)(\?|$)/i.test(video.videoUrl);

  const lessonDownloadHref = video.downloadLessonUrl?.trim();
  const canDownloadDirectVideo =
    !!lessonDownloadHref ||
    (!isYouTube && /\.(mp4|webm|ogg)(\?|$)/i.test(video.videoUrl));

  const videoDownloadHref = lessonDownloadHref || (!isYouTube ? video.videoUrl : '');
  const videoDownloadName = useMemo(
    () => safeDownloadName(video.title, 'mp4'),
    [video.title]
  );

  const pdfSimplificado = video.pdfSimplificadoUrl?.trim();
  const pdfMarcacao = video.pdfMarcacaoUrl?.trim();
  const pdfLegacy = video.pdfUrl?.trim();
  /** Principal: material completo primeiro, depois simplificado, depois marcação. */
  const lessonPdfMain = pdfLegacy || pdfSimplificado || pdfMarcacao;
  const pdfDownloadName = useMemo(() => safeDownloadName(video.title, 'pdf'), [video.title]);

  const showPlaylist = !!(playlist && playlist.length > 0 && onSelectFromPlaylist);

  useEffect(() => {
    setVisualized(loadWatchedIds().has(video.id));
  }, [video.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const handleForumClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: 'power2.out' }
      ).fromTo(
        modalRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: 'power2.out' },
        '-=0.2'
      );
    }, overlayRef);

    if (!isYouTube && videoRef.current) {
      videoRef.current.load();
      videoRef.current.play().catch(() => {});
    }

    return () => ctx.revert();
  }, [video.videoUrl, isYouTube]);

  return (
    <div className="player-overlay" ref={overlayRef} onClick={onClose} role="presentation">
      <div
        className={`player-modal${showPlaylist ? ' player-modal--lesson' : ''}${showPlaylist && playlistCollapsed ? ' player-modal--cinema' : ''}`}
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="player-lesson-title"
      >
        <button
          type="button"
          ref={closeBtnRef}
          className="close-btn"
          onClick={onClose}
          aria-label="Fechar reprodutor"
        >
          <svg className="close-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="player-modal-scroll">
          <nav className="player-breadcrumbs" aria-label="Trilha de navegação">
            <button type="button" className="player-crumb player-crumb--link" onClick={onClose}>
              Explorar
            </button>
            <span className="player-crumb-sep" aria-hidden>
              ›
            </span>
            <span className="player-crumb">{video.category}</span>
            <span className="player-crumb-sep" aria-hidden>
              ›
            </span>
            <span className="player-crumb player-crumb--current">{groupBaseLessonLabel(video)}</span>
          </nav>

          <div
            className={
              showPlaylist
                ? `player-lesson-body${playlistCollapsed ? ' player-lesson-body--cinema' : ''}`
                : 'player-lesson-body player-lesson-body--solo'
            }
          >
            <div className="player-primary-col">
              <div className="video-wrapper video-wrapper--elevated">
                {isYouTube ? (
                  <iframe
                    width="100%"
                    height="100%"
                    src={youTubeEmbedSrc(video.videoUrl)}
                    title={video.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="main-video"
                    referrerPolicy="strict-origin-when-cross-origin"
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
              <div className="player-chrome-row">
                {showPlaylist && playlistCollapsed ? (
                  <button
                    type="button"
                    className="player-restore-playlist-btn"
                    onClick={() => setPlaylistCollapsed(false)}
                  >
                    Mostrar lista de aulas
                  </button>
                ) : (
                  <span className="player-chrome-spacer" aria-hidden />
                )}
                <label className="player-seen">
                  <input
                    type="checkbox"
                    checked={visualized}
                    onChange={(e) => handleSeenChange(e.target.checked)}
                  />
                  <span>Visualizado</span>
                </label>
              </div>
            </div>

            {showPlaylist && !playlistCollapsed ? (
              <aside className="player-playlist-aside" aria-label="Vídeos da disciplina">
                <div className="player-playlist-head">
                  <div className="player-playlist-head-left">
                    <span className="player-playlist-icon" aria-hidden>
                      ▶
                    </span>
                    <span>Vídeos</span>
                  </div>
                  <button
                    type="button"
                    className="player-cinema-toggle"
                    onClick={() => setPlaylistCollapsed(true)}
                    aria-pressed={playlistCollapsed}
                    title="Expandir o player e ocultar a lista"
                  >
                    Modo cinema
                  </button>
                </div>
                <ul className="player-playlist-list">
                  {lessonGroups.map((group) => {
                    const multi = group.videos.length > 1;
                    const expanded = expandedLessonKey === group.key;
                    const groupHasActive = group.videos.some((v) => v.id === video.id);
                    const singleId = !multi ? group.videos[0].id : null;
                    const singleWatched = singleId ? watchedIds.has(singleId) : false;

                    const headerActive = !multi && groupHasActive;
                    const headerStrong = multi && groupHasActive;

                    return (
                      <li key={group.key} className="player-playlist-group">
                        <button
                          type="button"
                          className={`player-playlist-group-header${headerActive ? ' player-playlist-item--active' : ''}${headerStrong ? ' player-playlist-group-header--contains-active' : ''}${expanded && multi ? ' player-playlist-group-header--expanded' : ''}`}
                          aria-expanded={multi ? expanded : undefined}
                          aria-label={
                            multi
                              ? `${group.label}, ${group.videos.length} vídeos. ${expanded ? 'Recolher partes' : 'Mostrar partes'}`
                              : `Reproduzir ${group.label}`
                          }
                          onClick={() => {
                            if (!multi) {
                              onSelectFromPlaylist!(group.videos[0]);
                              return;
                            }
                            setExpandedLessonKey((prev) => (prev === group.key ? null : group.key));
                          }}
                        >
                          <span className="player-pl-status-slot" aria-hidden>
                            {!multi && singleWatched ? <IconCheckWatched /> : null}
                          </span>
                          <span className="player-playlist-group-chevron" aria-hidden>
                            {multi ? (expanded ? '▼' : '▶') : '▶'}
                          </span>
                          <span className="player-playlist-group-header-text">
                            <span className="player-playlist-item-title">{group.label}</span>
                            {multi ? (
                              <span className="player-playlist-item-sub">{group.videos.length} vídeos</span>
                            ) : (
                              <span className="player-playlist-item-sub">{group.videos[0].title}</span>
                            )}
                          </span>
                        </button>
                        {multi && expanded ? (
                          <ul className="player-playlist-nested">
                            {group.videos.map((v) => {
                              const active = v.id === video.id;
                              const done = watchedIds.has(v.id);
                              return (
                                <li key={v.id}>
                                  <button
                                    type="button"
                                    className={`player-playlist-item player-playlist-item--nested${active ? ' player-playlist-item--active' : ''}`}
                                    onClick={() => onSelectFromPlaylist!(v)}
                                  >
                                    <span className="player-pl-status-slot player-pl-status-slot--nested" aria-hidden>
                                      {done ? <IconCheckWatched /> : null}
                                    </span>
                                    <span className="player-playlist-item-text-wrap">
                                      <span className="player-playlist-item-title">
                                        {playlistNestedPartLabel(v, playlist!)}
                                      </span>
                                      <span className="player-playlist-item-sub">{v.title}</span>
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </aside>
            ) : null}
          </div>
        </div>

        <div className="player-footer">
          <div className="player-footer-glass">
            <div className="player-meta">
              <span className="player-category">{video.category}</span>
              <h2 className="player-title" id="player-lesson-title">
                {video.title}
              </h2>
            </div>
            <p className="player-description">{video.description}</p>

            <div className="player-actions" onClick={(e) => e.stopPropagation()}>
                {lessonPdfMain ? (
                  <a
                    className="glass-action-btn glass-action-btn--unified glass-action-btn--pdf-accent"
                    href={lessonPdfMain}
                    download={pdfDownloadName}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="glass-action-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                        <path
                          d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinejoin="round"
                        />
                        <path d="M9 15h6M9 11h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                      </svg>
                    </span>
                    Baixar PDF da aula
                  </a>
                ) : null}

                {canDownloadDirectVideo && videoDownloadHref ? (
                  <a
                    className="glass-action-btn glass-action-btn--unified glass-action-btn--accent-inline"
                    href={videoDownloadHref}
                    download={videoDownloadName}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="glass-action-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                        <path
                          d="M12 4v12m0 0l4-4m-4 4L8 12M6 20h12"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    Baixar aula (vídeo)
                  </a>
                ) : null}

                {pdfSimplificado && lessonPdfMain !== pdfSimplificado ? (
                  <a
                    className="glass-action-btn glass-action-btn--unified"
                    href={pdfSimplificado}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="glass-action-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                        <path
                          d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M14 2v6h6M9 15h6M9 11h6"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <span className="glass-action-text">
                      Livro eletrônico
                      <small>Versão simplificada</small>
                    </span>
                  </a>
                ) : null}

                {pdfMarcacao && lessonPdfMain !== pdfMarcacao ? (
                  <a
                    className="glass-action-btn glass-action-btn--unified"
                    href={pdfMarcacao}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="glass-action-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                        <path
                          d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9 17l2-2 4 4"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="glass-action-text">
                      Livro eletrônico
                      <small>Versão original</small>
                    </span>
                  </a>
                ) : null}

                <button
                  type="button"
                  className="glass-action-btn glass-action-btn--unified glass-action-btn--soon"
                  disabled
                  aria-disabled="true"
                  onClick={handleForumClick}
                >
                  <span className="glass-action-icon" aria-hidden="true">
                    <IconLockSoon />
                  </span>
                  <span className="glass-action-text">
                    Fórum de dúvidas
                    <small>Em breve na plataforma</small>
                  </span>
                </button>
              </div>
          </div>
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
          padding: 16px;
        }

        .player-modal {
          position: relative;
          width: 100%;
          max-width: 1200px;
          max-height: calc(100vh - 32px);
          overflow: hidden;
          display: flex;
          flex-direction: column;
          background: linear-gradient(180deg, #020617 0%, #0f172a 100%);
          border-radius: 24px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(99, 102, 241, 0.12);
        }

        .player-modal--lesson {
          max-width: 1320px;
        }

        .player-modal--cinema {
          max-width: min(96vw, 1420px);
        }

        .player-modal-scroll {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding-top: 48px;
        }

        .player-breadcrumbs {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px 8px;
          padding: 4px 52px 12px 20px;
          font-size: 12px;
          color: #94a3b8;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }
        .player-crumb {
          font-weight: 600;
          color: #cbd5e1;
        }
        .player-crumb--current {
          color: #e2e8f0;
          font-weight: 700;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .player-crumb--link {
          border: none;
          background: none;
          cursor: pointer;
          padding: 0;
          font: inherit;
          font-weight: 600;
          color: #a5b4fc;
          text-decoration: underline;
          text-underline-offset: 3px;
          text-decoration-color: rgba(129, 140, 248, 0.45);
        }
        .player-crumb--link:hover {
          color: #c7d2fe;
        }
        .player-crumb-sep {
          color: #475569;
          user-select: none;
        }

        .player-lesson-body {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(220px, 30%);
          gap: 0;
          align-items: start;
          background: #000;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .player-lesson-body--solo {
          grid-template-columns: 1fr;
        }

        .player-lesson-body--cinema {
          grid-template-columns: 1fr;
        }

        .player-primary-col {
          display: flex;
          flex-direction: column;
          min-width: 0;
          width: 100%;
        }

        .player-chrome-row {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 12px;
          padding: 10px 16px 12px;
          background: linear-gradient(180deg, rgba(15, 23, 42, 0.95), #020617);
          border-top: 1px solid rgba(255, 255, 255, 0.06);
        }
        .player-chrome-spacer {
          flex: 1;
          min-width: 8px;
        }
        .player-restore-playlist-btn {
          flex: 0 0 auto;
          border: 1px solid rgba(99, 102, 241, 0.35);
          background: rgba(99, 102, 241, 0.12);
          color: #e0e7ff;
          font-size: 12px;
          font-weight: 700;
          padding: 8px 14px;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
        }
        .player-restore-playlist-btn:hover {
          background: rgba(99, 102, 241, 0.22);
          border-color: rgba(129, 140, 248, 0.55);
        }

        .player-seen {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          font-weight: 600;
          color: #94a3b8;
          cursor: pointer;
          user-select: none;
        }
        .player-seen input {
          width: 18px;
          height: 18px;
          accent-color: var(--color-accent-primary, #6366f1);
          cursor: pointer;
        }
        .player-seen:has(input:checked) span {
          color: #4ade80;
        }

        .player-playlist-aside {
          display: flex;
          flex-direction: column;
          background: rgba(15, 23, 42, 0.96);
          border-left: 1px solid rgba(255, 255, 255, 0.08);
          min-height: 0;
          width: 100%;
          max-height: min(72vh, 680px);
        }

        .player-playlist-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #94a3b8;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .player-playlist-head-left {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .player-cinema-toggle {
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.05);
          color: #cbd5e1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 8px 10px;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
        }
        .player-cinema-toggle:hover {
          background: rgba(99, 102, 241, 0.15);
          border-color: rgba(99, 102, 241, 0.35);
          color: #e0e7ff;
        }
        .player-playlist-icon {
          font-size: 10px;
          opacity: 0.8;
        }

        .player-playlist-list {
          list-style: none;
          margin: 0;
          padding: 8px;
          overflow-y: auto;
          flex: 1;
          scrollbar-width: thin;
          scrollbar-color: rgba(71, 85, 105, 0.6) transparent;
        }
        .player-playlist-list::-webkit-scrollbar {
          width: 5px;
        }
        .player-playlist-list::-webkit-scrollbar-track {
          background: transparent;
        }
        .player-playlist-list::-webkit-scrollbar-thumb {
          background: rgba(71, 85, 105, 0.55);
          border-radius: 10px;
        }
        .player-playlist-list::-webkit-scrollbar-thumb:hover {
          background: rgba(100, 116, 139, 0.65);
        }

        .player-playlist-group {
          margin-bottom: 6px;
        }
        .player-pl-status-slot {
          flex-shrink: 0;
          width: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding-top: 2px;
          color: #4ade80;
        }
        .player-pl-status-slot--nested {
          align-self: flex-start;
          padding-top: 4px;
        }
        .player-pl-watched-icon {
          display: block;
        }

        .player-playlist-group-header {
          width: 100%;
          text-align: left;
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 12px 12px;
          border-radius: 12px;
          border: 1px solid transparent;
          border-left: 3px solid transparent;
          background: rgba(255, 255, 255, 0.03);
          color: #e2e8f0;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease,
            box-shadow 0.2s ease;
        }
        .player-playlist-group-header:hover {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.1);
        }
        .player-playlist-group-header--contains-active:not(.player-playlist-group-header--expanded) {
          border-color: rgba(99, 102, 241, 0.35);
          background: rgba(99, 102, 241, 0.12);
        }
        .player-playlist-group-header--expanded {
          border-color: rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.06);
        }
        .player-playlist-group-chevron {
          flex-shrink: 0;
          width: 18px;
          font-size: 10px;
          line-height: 1.4;
          padding-top: 3px;
          color: #94a3b8;
        }
        .player-playlist-group-header-text {
          min-width: 0;
          flex: 1;
        }
        .player-playlist-nested {
          list-style: none;
          margin: 0 0 4px 0;
          padding: 6px 0 2px 10px;
          border-left: 2px solid rgba(99, 102, 241, 0.28);
          margin-left: 22px;
        }
        .player-playlist-item--nested {
          margin-bottom: 4px;
          padding: 10px 10px;
          display: flex;
          align-items: flex-start;
          gap: 8px;
          text-align: left;
        }
        .player-playlist-item-text-wrap {
          min-width: 0;
          flex: 1;
        }

        .player-playlist-item {
          width: 100%;
          text-align: left;
          padding: 12px 12px;
          margin-bottom: 6px;
          border-radius: 12px;
          border: 1px solid transparent;
          border-left: 3px solid transparent;
          background: rgba(255, 255, 255, 0.03);
          color: #e2e8f0;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease,
            box-shadow 0.2s ease;
        }
        .player-playlist-item:hover {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.1);
        }
        .player-playlist-item--active,
        .player-playlist-group-header.player-playlist-item--active {
          background: linear-gradient(90deg, rgba(99, 102, 241, 0.28) 0%, rgba(99, 102, 241, 0.06) 100%);
          border-color: rgba(99, 102, 241, 0.25);
          border-left-color: #818cf8;
          border-left-width: 4px;
          box-shadow: 0 0 0 1px rgba(99, 102, 241, 0.12), 0 8px 28px rgba(99, 102, 241, 0.12);
        }
        .player-playlist-item-title {
          display: block;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.35;
          margin-bottom: 4px;
        }
        .player-playlist-item-sub {
          font-size: 11px;
          color: #94a3b8;
        }

        .close-btn {
          position: absolute;
          top: 14px;
          right: 14px;
          z-index: 100;
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          cursor: pointer;
          color: rgba(248, 250, 252, 0.92);
          background: rgba(15, 23, 42, 0.72);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 12px;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.35);
          transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease,
            transform 0.2s ease, box-shadow 0.2s ease;
        }
        .close-btn:hover {
          color: #fff;
          background: rgba(30, 41, 59, 0.88);
          border-color: rgba(255, 255, 255, 0.2);
          box-shadow: 0 6px 28px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(99, 102, 241, 0.35);
          transform: scale(1.04);
        }
        .close-btn:focus-visible {
          outline: none;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.55), 0 6px 28px rgba(0, 0, 0, 0.4);
        }
        .close-svg {
          width: 20px;
          height: 20px;
          display: block;
          pointer-events: none;
        }

        .video-wrapper {
          position: relative;
          width: 100%;
          max-width: 100%;
          aspect-ratio: 16 / 9;
          min-height: 200px;
          flex-shrink: 0;
          background: #000;
          overflow: hidden;
          border-radius: 12px;
        }
        .video-wrapper--elevated {
          margin: 12px 12px 0 12px;
          width: calc(100% - 24px);
          max-width: calc(100% - 24px);
          box-shadow: 0 0 0 1px rgba(99, 102, 241, 0.2), 0 12px 40px -8px rgba(99, 102, 241, 0.35),
            0 24px 64px -16px rgba(15, 23, 42, 0.9);
        }
        .player-lesson-body--cinema .video-wrapper--elevated {
          margin: 12px 16px 0 16px;
          width: calc(100% - 32px);
          max-width: calc(100% - 32px);
        }
        .main-video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          border: 0;
          object-fit: contain;
          border-radius: 12px;
        }

        .player-footer {
          padding: 28px 32px 36px;
          background: linear-gradient(to bottom, rgba(15, 23, 42, 0.4), #020617);
        }

        .player-footer-glass {
          padding: 0;
        }

        .player-category {
          color: var(--color-accent-primary, #818cf8);
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 3px;
          margin-bottom: 8px;
          display: block;
        }

        .player-title {
          font-size: clamp(22px, 3vw, 32px);
          margin-bottom: 10px;
          font-family: var(--font-title, system-ui);
          color: white;
          font-weight: 700;
          line-height: 1.25;
        }

        .player-description {
          color: #94a3b8;
          font-size: 15px;
          max-width: 900px;
          line-height: 1.75;
          margin-top: 18px;
          margin-bottom: 10px;
        }

        .player-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 20px;
        }

        .glass-action-btn {
          display: inline-flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px 18px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #e2e8f0;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          text-align: left;
          cursor: pointer;
          transition: background 0.25s ease, border-color 0.25s ease, transform 0.2s ease,
            box-shadow 0.2s ease;
          min-width: 160px;
          flex: 1 1 200px;
          max-width: 280px;
        }
        .glass-action-btn:hover:not(:disabled) {
          background: rgba(99, 102, 241, 0.2);
          border-color: rgba(99, 102, 241, 0.45);
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(99, 102, 241, 0.15);
        }
        .glass-action-btn--unified {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #e2e8f0;
        }
        .glass-action-btn--unified:hover:not(:disabled) {
          background: rgba(99, 102, 241, 0.22);
          border-color: rgba(99, 102, 241, 0.5);
          color: #f1f5f9;
        }
        .glass-action-btn--pdf-accent {
          border-left: 3px solid #22c55e;
          order: -1;
        }
        .glass-action-btn--pdf-accent .glass-action-icon {
          color: #4ade80;
        }
        .glass-action-btn--accent-inline {
          border-left: 3px solid rgba(129, 140, 248, 0.85);
        }
        .glass-action-btn--accent-inline .glass-action-icon {
          color: #a5b4fc;
        }
        .glass-action-btn--soon {
          opacity: 0.5;
          cursor: not-allowed;
          pointer-events: none;
        }
        .glass-action-btn--soon .glass-action-icon {
          color: #94a3b8;
        }
        .glass-action-btn--soon .glass-action-text small {
          color: #64748b;
        }
        .glass-action-icon {
          flex-shrink: 0;
          margin-top: 2px;
          opacity: 0.95;
        }
        .glass-action-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
          line-height: 1.25;
        }
        .glass-action-text small {
          font-size: 11px;
          font-weight: 600;
          color: #f87171;
        }
        .glass-action-btn--unified .glass-action-text small {
          color: #94a3b8;
        }
        .glass-action-btn--soon.glass-action-btn--unified .glass-action-text small {
          color: #64748b;
        }
        @media (max-width: 900px) {
          .player-lesson-body {
            grid-template-columns: 1fr;
          }
          .player-playlist-aside {
            max-height: 220px;
            border-left: none;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
          }
        }

        @media (max-width: 768px) {
          .player-modal {
            width: 100%;
            max-height: 100vh;
            border-radius: 16px;
          }
          .player-footer {
            padding: 20px;
          }
          .close-btn {
            top: 10px;
            right: 10px;
          }
          .glass-action-btn {
            max-width: none;
          }
        }
      `}</style>
    </div>
  );
};

export default VideoPlayer;
