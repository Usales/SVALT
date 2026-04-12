import Header from './presentation/components/Header';
import VideoCard from './presentation/components/VideoCard';
import VideoPlayer from './presentation/components/VideoPlayer';
import { useVideos, FILTER_ALL_DISCIPLINES } from './application/useVideos';
import { useState, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { gsap } from 'gsap';
import type { Video } from './domain/entities/Video';
import { lessonOrderFromVideo, partIndexFromVideoId } from './domain/lessonOrder';

function disciplineCourseTitle(category: string) {
  return `Polícia Penal-DF (Policial Penal) ${category}`;
}

function videosForDisciplineSorted(allVideos: Video[], category: string): Video[] {
  return allVideos
    .filter((v) => v.category === category)
    .sort((a, b) => {
      const oa = lessonOrderFromVideo(a);
      const ob = lessonOrderFromVideo(b);
      if (oa !== ob) return oa - ob;
      const pa = partIndexFromVideoId(a.id);
      const pb = partIndexFromVideoId(b.id);
      if (pa !== pb) return pa - pb;
      return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
    });
}

function channelIdForCategory(category: string): string {
  const ascii = category.normalize('NFD').replace(/\p{M}/gu, '');
  return `channel-${ascii.replace(/\s+/g, '-').toLowerCase().replace(/[^a-z0-9-]/gi, '')}`;
}

/** Um card sintético por disciplina (canal); o clique usa só `category` para abrir o módulo. */
function channelCardVideoForCategory(category: string, lessons: Video[]): Video {
  const sorted = videosForDisciplineSorted(lessons, category);
  const first = sorted[0];
  const n = sorted.length;
  const totalViews = sorted.reduce((s, v) => s + v.metadata.views, 0);
  const totalLikes = sorted.reduce((s, v) => s + v.metadata.likes, 0);
  return {
    id: channelIdForCategory(category),
    title: category,
    description: `${disciplineCourseTitle(category)} — ${n} ${n === 1 ? 'aula' : 'aulas'}. Abra para assistir e baixar materiais.`,
    thumbnailUrl: first.thumbnailUrl,
    videoUrl: first.videoUrl,
    duration: `${n} ${n === 1 ? 'aula' : 'aulas'}`,
    category,
    createdAt: first.createdAt,
    metadata: {
      views: totalViews,
      likes: totalLikes,
      author: 'Módulo Pré-Edital',
      tags: ['Canal', category],
    },
  };
}

function App() {
  const { allVideos, videos, categories, loading, filterByCategory, error } = useVideos();
  const [activeCategory, setActiveCategory] = useState(FILTER_ALL_DISCIPLINES);
  const [currentPath, setCurrentPath] = useState('explorar');
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [focusedDiscipline, setFocusedDiscipline] = useState<string | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);

  const disciplineLessons = useMemo(
    () => (focusedDiscipline ? videosForDisciplineSorted(allVideos, focusedDiscipline) : []),
    [allVideos, focusedDiscipline]
  );

  /** Catálogo principal: um card por disciplina (canal), sem listar todas as aulas na grade. */
  const catalogChannelVideos = useMemo(() => {
    const byCat = new Map<string, Video[]>();
    for (const v of allVideos) {
      const list = byCat.get(v.category);
      if (list) list.push(v);
      else byCat.set(v.category, [v]);
    }

    let catKeys: string[];
    if (activeCategory === FILTER_ALL_DISCIPLINES) {
      catKeys = [];
      for (const c of categories) {
        if (byCat.has(c)) catKeys.push(c);
      }
      for (const k of [...byCat.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
        if (!catKeys.includes(k)) catKeys.push(k);
      }
    } else {
      catKeys = byCat.has(activeCategory) ? [activeCategory] : [];
    }

    return catKeys.map((cat) => channelCardVideoForCategory(cat, byCat.get(cat)!));
  }, [allVideos, categories, activeCategory]);

  const playerPlaylist = useMemo(() => {
    if (!selectedVideo) return undefined;
    const list = videosForDisciplineSorted(allVideos, selectedVideo.category);
    return list.length > 0 ? list : undefined;
  }, [selectedVideo, allVideos]);

  const handleHeaderNavigate = useCallback((path: string) => {
    setCurrentPath(path);
    setFocusedDiscipline(null);
  }, []);

  const openDisciplineFromCard = useCallback((video: Video) => {
    setFocusedDiscipline(video.category);
    window.requestAnimationFrame(() => {
      document.getElementById('discipline-module')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  useLayoutEffect(() => {
    if (loading) return;

    const ctx = gsap.context(() => {
      // Hero Animation
      gsap.from('.hero-badge', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' });
      gsap.from('.hero-title', { opacity: 0, y: 50, duration: 1, ease: 'expo.out', delay: 0.2 });
      gsap.from('.hero-subtitle', { opacity: 0, y: 40, duration: 1, ease: 'power2.out', delay: 0.4 });
      gsap.from('.hero-actions button', { opacity: 0, scale: 0.8, duration: 0.8, stagger: 0.2, ease: 'back.out(1.7)', delay: 0.6 });

      // Content Entrance
      gsap.from('.section-header', { opacity: 0, x: -30, duration: 0.8, ease: 'power2.out', delay: 0.8 });
      gsap.from('.grid > div', {
        opacity: 0,
        y: 60,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power3.out',
        delay: 0.5,
        clearProps: "all"
      });

      // Suite for Library/Settings
      gsap.from('.em-card', { opacity: 0, scale: 0.9, y: 30, duration: 1, ease: 'expo.out' });
      gsap.from('.settings-group', { opacity: 0, x: 50, stagger: 0.15, duration: 0.8, ease: 'power3.out' });
    }, mainRef);

    return () => ctx.revert();
  }, [loading, currentPath, focusedDiscipline, activeCategory]);

  const handleFilter = (category: string) => {
    setActiveCategory(category);
    setFocusedDiscipline(null);
    filterByCategory(category);

    // Animate grid items when filtering
    gsap.fromTo('.grid > div',
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out' }
    );
  };

  const renderContent = () => {
    if (currentPath === 'biblioteca') {
      return (
        <section className="empty-state animate-fade-in">
          <div className="glass-card em-card">
            <div className="em-illustration">
              <div className="neon-circle">
                <span className="icon">📚</span>
              </div>
            </div>
            <h2>Sua biblioteca ainda está vazia.</h2>
            <p>Salve seus vídeos favoritos para assistir depois e criar sua coleção personalizada.</p>
            <button className="btn-primary" onClick={() => setCurrentPath('explorar')}>Explorar Agora</button>

            <div className="discovery-hint">
              <h3>Em breve você terá:</h3>
              <div className="hint-grid">
                <div className="hint-item"><span className="dot" /> Favoritos</div>
                <div className="hint-item"><span className="dot" /> Assistidos</div>
                <div className="hint-item"><span className="dot" /> Playlist</div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (currentPath === 'configuracoes') {
      return (
        <section className="settings-page animate-fade-in">
          <div className="settings-grid">
            <div className="settings-group glass-card">
              <h3 className="group-title">Aparência</h3>
              <p className="group-desc">Personalize o visual da sua interface espacial.</p>
              <div className="setting-control">
                <span>Tema Visual</span>
                <div className="select-mock">Dark Space (Padrão) ▾</div>
              </div>
              <div className="setting-control">
                <span>Modo Escuro</span>
                <div className="toggle active"></div>
              </div>
              <div className="setting-control">
                <span>Densidade do Layout</span>
                <div className="select-mock">Confortável ▾</div>
              </div>
            </div>

            <div className="settings-group glass-card">
              <h3 className="group-title">Reprodução</h3>
              <p className="group-desc">Controle como você assiste seus conteúdos.</p>
              <div className="setting-control">
                <span>Autoplay</span>
                <div className="toggle"></div>
              </div>
              <div className="setting-control">
                <span>Qualidade Padrão</span>
                <div className="select-mock">4K (Ultra HD) ▾</div>
              </div>
            </div>

            <div className="settings-group glass-card">
              <h3 className="group-title">Sistema</h3>
              <p className="group-desc">Informações técnicas e utilitários.</p>
              <div className="setting-control">
                <span>Versão do App</span>
                <span className="value">v1.2.4-stable</span>
              </div>
              <div className="setting-control">
                <span>Resetar Preferências</span>
                <button className="btn-alert-sm">Resetar</button>
              </div>
            </div>
          </div>
        </section>
      );
    }

    return (
      <div className="animate-fade-in">
        {!focusedDiscipline && (
          <section className="hero">
            <div className="hero-badge">
              <span className="dot"></span> +{catalogChannelVideos.length}{' '}
              {catalogChannelVideos.length === 1 ? 'CANAL' : 'CANAIS'} · {videos.length}{' '}
              {videos.length === 1 ? 'AULA' : 'AULAS'}
            </div>
            <h1 className="hero-title">
              A Nova Era dos <span className="gradient-text animated-gradient">Estúdios</span>, chegou!
            </h1>
            <p className="hero-subtitle">
              Organize-se, assista e gerencie seu catálogo com performance máxima e design de ponta
              para seus estudos.
            </p>
            <div className="hero-actions">
              <button className="btn-primary" onClick={() => document.getElementById('grid')?.scrollIntoView()}>
                Explorar Catálogo
              </button>
              <button className="btn-secondary">
                Ver Novidades
              </button>
            </div>
          </section>
        )}

        {focusedDiscipline && !loading && !error && (
          <section className="discipline-module glass-card" id="discipline-module">
            <div className="discipline-module-toolbar">
              <button type="button" className="btn-back-catalog" onClick={() => setFocusedDiscipline(null)}>
                ← Voltar ao catálogo
              </button>
              <button type="button" className="btn-cert-mock">
                Visualizar certificado
              </button>
            </div>
            <div className="discipline-module-meta">
              <span className="discipline-progress-pill">
                {disciplineLessons.length} {disciplineLessons.length === 1 ? 'aula no módulo' : 'aulas no módulo'}
              </span>
            </div>
            <div className="discipline-module-title-block">
              <span className="discipline-phase-badge">Pré-Edital</span>
              <h2 className="discipline-module-title">{disciplineCourseTitle(focusedDiscipline)}</h2>
            </div>
            <div className="discipline-accent-line" aria-hidden />
            {disciplineLessons.length === 0 ? (
              <p className="discipline-empty">Nenhuma aula cadastrada para esta disciplina.</p>
            ) : (
              <div className="grid discipline-lessons-grid">
                {disciplineLessons.map((video, index) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    mediaCornerLabel={`Vídeo ${String(index).padStart(2, '0')}`}
                    onClick={setSelectedVideo}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {!focusedDiscipline && (
          <section className="content-grid" id="grid">
            <div className="section-header">
              <h2 className="section-title">Catálogo Svalt</h2>
              <div className="segmented-control">
                <button
                  className={`segment-item ${activeCategory === FILTER_ALL_DISCIPLINES ? 'active' : ''}`}
                  onClick={() => handleFilter(FILTER_ALL_DISCIPLINES)}
                >
                  Todas
                </button>
                {categories.map(cat => (
                  <button
                    key={cat}
                    className={`segment-item ${activeCategory === cat ? 'active' : ''}`}
                    onClick={() => handleFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="loader-container">
                <div className="shimmer-grid">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <div key={i} className="shimmer-card glass-card"></div>)}
                </div>
              </div>
            ) : error ? (
              <div className="error-state">
                <span className="error-icon">⚠️</span>
                <p>{error}</p>
                <button className="btn-secondary" onClick={() => handleFilter(FILTER_ALL_DISCIPLINES)}>Tentar Novamente</button>
              </div>
            ) : (
              <div className="grid">
                {catalogChannelVideos.map((video) => (
                  <VideoCard key={video.id} video={video} onClick={openDisciplineFromCard} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    );
  };

  return (
    <div className="app-container">
      <Header currentPath={currentPath} onNavigate={handleHeaderNavigate} />

      <main className="main-content" ref={mainRef}>
        {renderContent()}
      </main>

      {selectedVideo && (
        <VideoPlayer
          video={selectedVideo}
          onClose={() => setSelectedVideo(null)}
          playlist={playerPlaylist}
          onSelectFromPlaylist={setSelectedVideo}
        />
      )}

      <footer className="footer">
        <p>© 2024 Svalt System. Built with Vite + TypeScript.</p>
      </footer>

      <style>{`
        .app-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: radial-gradient(circle at 50% -20%, var(--color-bg-elevated), var(--color-bg-primary));
        }
        .main-content {
          padding: 0 var(--space-8);
          max-width: 1400px;
          margin: 0 auto;
          width: 100%;
          flex: 1;
        }

        /* --- HERO SECTION --- */
        .hero {
          padding: var(--space-24) 0 var(--space-16);
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .hero-badge {
          background: rgba(99, 102, 241, 0.1);
          border: 1px solid var(--glass-border);
          color: var(--color-accent-primary);
          font-size: var(--text-micro);
          font-weight: var(--weight-bold);
          padding: var(--space-1) var(--space-3);
          border-radius: var(--radius-full);
          margin-bottom: var(--space-4);
          display: flex;
          align-items: center;
          gap: var(--space-2);
          letter-spacing: 1px;
        }
        .hero-badge .dot {
          width: 6px;
          height: 6px;
          background: var(--color-accent-primary);
          border-radius: 50%;
          box-shadow: 0 0 8px var(--color-accent-glow);
        }
        .hero-title {
          font-size: var(--text-h1);
          max-width: 800px;
          margin-bottom: var(--space-6);
        }
        .animated-gradient {
          background-size: 200% auto;
          animation: shine 3s linear infinite;
        }
        @keyframes shine {
          to { background-position: 200% center; }
        }
        .hero-subtitle {
          font-size: var(--text-h3);
          color: var(--color-text-secondary);
          max-width: 600px;
          margin-bottom: var(--space-10);
        }
        .hero-actions {
          display: flex;
          gap: var(--space-4);
        }

        /* --- BUTTONS --- */
        .btn-primary {
          background: var(--color-accent-primary);
          color: white;
          padding: var(--space-3) var(--space-8);
          border-radius: var(--radius-md);
          font-weight: var(--weight-semibold);
          box-shadow: var(--shadow-glow);
        }
        .btn-primary:hover {
          background: var(--color-accent-hover);
          transform: translateY(-2px);
          box-shadow: 0 0 25px var(--color-accent-glow);
        }
        .btn-secondary {
          background: rgba(255,255,255,0.05);
          color: var(--color-text-primary);
          border: 1px solid var(--glass-border);
          padding: var(--space-3) var(--space-8);
          border-radius: var(--radius-md);
          font-weight: var(--weight-semibold);
        }
        .btn-secondary:hover {
          background: rgba(255,255,255,0.1);
          border-color: rgba(255,255,255,0.3);
        }

        /* --- CONTENT GRID --- */
        .content-grid {
          padding-top: var(--space-8);
          padding-bottom: var(--space-20);
        }
        .discipline-module {
          margin-top: var(--space-6);
          margin-bottom: var(--space-4);
          padding: var(--space-8);
          border-radius: var(--radius-xl);
          border: 1px solid var(--glass-border);
          backdrop-filter: var(--glass-blur);
          -webkit-backdrop-filter: var(--glass-blur);
        }
        .discipline-module-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: var(--space-4);
          margin-bottom: var(--space-6);
        }
        .btn-back-catalog {
          background: rgba(255,255,255,0.06);
          color: var(--color-text-secondary);
          border: 1px solid var(--glass-border);
          padding: var(--space-2) var(--space-4);
          border-radius: var(--radius-md);
          font-size: var(--text-small);
          font-weight: var(--weight-semibold);
        }
        .btn-back-catalog:hover {
          color: var(--color-text-primary);
          border-color: rgba(255,255,255,0.25);
        }
        .btn-cert-mock {
          background: linear-gradient(135deg, #c62828, #e53935);
          color: white;
          border: none;
          padding: var(--space-3) var(--space-6);
          border-radius: var(--radius-md);
          font-size: var(--text-small);
          font-weight: var(--weight-bold);
          letter-spacing: 0.04em;
          text-transform: uppercase;
          box-shadow: 0 4px 20px rgba(229, 57, 53, 0.35);
        }
        .btn-cert-mock:hover {
          filter: brightness(1.08);
          transform: translateY(-1px);
        }
        .discipline-module-meta {
          margin-bottom: var(--space-4);
        }
        .discipline-progress-pill {
          display: inline-block;
          font-size: var(--text-small);
          font-weight: var(--weight-semibold);
          color: #f87171;
        }
        .discipline-module-title-block {
          margin-bottom: var(--space-4);
        }
        .discipline-phase-badge {
          display: inline-block;
          font-size: var(--text-micro);
          font-weight: var(--weight-bold);
          color: #f87171;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          margin-bottom: var(--space-2);
        }
        .discipline-module-title {
          font-size: var(--text-h2);
          font-weight: var(--weight-bold);
          color: var(--color-text-primary);
          line-height: 1.25;
          margin: 0;
          max-width: 900px;
        }
        .discipline-accent-line {
          height: 4px;
          width: 100%;
          border-radius: var(--radius-full);
          background: linear-gradient(90deg, var(--color-accent-primary), rgba(99, 102, 241, 0.35));
          margin-bottom: var(--space-8);
        }
        .discipline-lessons-grid {
          margin-top: 0;
        }
        .discipline-empty {
          margin: var(--space-8) 0;
          color: var(--color-text-muted);
          font-size: var(--text-body);
        }
        .section-header {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: var(--space-6);
          margin-bottom: var(--space-10);
        }
        .section-header .section-title {
          margin-bottom: 0;
        }
        
        /* --- SEGMENTED CONTROL --- */
        .segmented-control {
          background: var(--color-bg-surface);
          padding: var(--space-1);
          border-radius: var(--radius-lg);
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-1);
          border: 1px solid var(--glass-border);
          max-width: 100%;
        }
        .segment-item {
          padding: var(--space-2) var(--space-4);
          font-size: var(--text-micro);
          font-weight: var(--weight-medium);
          color: var(--color-text-secondary);
          border-radius: var(--radius-md);
          position: relative;
          text-align: center;
          line-height: 1.25;
          white-space: normal;
          max-width: 220px;
        }
        .segment-item.active {
          background: var(--color-bg-elevated);
          color: var(--color-text-primary);
          box-shadow: var(--shadow-sm);
        }

        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: var(--space-8);
        }

        /* --- STATES & SCREENS --- */
        .empty-state, .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: var(--space-20) 0;
          text-align: center;
        }
        .em-card {
          padding: var(--space-16);
          max-width: 600px;
          border-radius: var(--radius-xl);
        }
        .em-illustration {
           margin-bottom: var(--space-8);
           display: flex;
           justify-content: center;
        }
        .neon-circle {
           width: 80px;
           height: 80px;
           background: rgba(99, 102, 241, 0.1);
           border: 2px solid var(--color-accent-primary);
           border-radius: 50%;
           display: flex;
           align-items: center;
           justify-content: center;
           box-shadow: 0 0 30px var(--color-accent-glow);
        }
        .neon-circle .icon { font-size: 32px; }

        .em-card h2 { margin-bottom: var(--space-4); font-size: var(--text-h2); }
        .em-card p { margin-bottom: var(--space-10); color: var(--color-text-secondary); }
        
        .discovery-hint {
           margin-top: var(--space-12);
           padding-top: var(--space-8);
           border-top: 1px solid var(--glass-border);
           width: 100%;
        }
        .discovery-hint h3 { font-size: var(--text-small); color: var(--color-text-muted); margin-bottom: var(--space-4); text-transform: uppercase; letter-spacing: 1px; }
        .hint-grid { display: flex; justify-content: center; gap: var(--space-6); }
        .hint-item { font-size: var(--text-small); color: var(--color-text-secondary); display: flex; align-items: center; gap: var(--space-2); }
        .hint-item .dot { width: 4px; height: 4px; border-radius: 50%; background: var(--color-accent-primary); }

        /* --- SETTINGS --- */
        .settings-page { padding: var(--space-12) 0; }
        .settings-grid {
           display: grid;
           grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
           gap: var(--space-8);
        }
        .settings-group { padding: var(--space-8); border-radius: var(--radius-lg); }
        .group-title { margin-bottom: var(--space-1); }
        .group-desc { font-size: var(--text-small); color: var(--color-text-muted); margin-bottom: var(--space-8); }
        
        .setting-control {
           display: flex;
           justify-content: space-between;
           align-items: center;
           padding: var(--space-4) 0;
           border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .setting-control:last-child { border: none; }
        .setting-control span { font-weight: var(--weight-medium); color: var(--color-text-secondary); }
        
        .select-mock {
           background: var(--color-bg-elevated);
           padding: var(--space-2) var(--space-4);
           border-radius: var(--radius-sm);
           font-size: var(--text-small);
           color: var(--color-text-primary);
           min-width: 160px;
           text-align: right;
           border: 1px solid var(--glass-border);
        }
        
        .toggle {
           width: 40px;
           height: 20px;
           background: var(--color-bg-primary);
           border-radius: var(--radius-full);
           position: relative;
           cursor: pointer;
           border: 1px solid var(--glass-border);
        }
        .toggle::after {
           content: '';
           position: absolute;
           top: 2px;
           left: 2px;
           width: 14px;
           height: 14px;
           background: var(--color-text-muted);
           border-radius: 50%;
           transition: var(--trans-fast);
        }
        .toggle.active { background: var(--color-accent-primary); }
        .toggle.active::after { left: 22px; background: white; }
        
        .btn-alert-sm {
           background: rgba(239, 68, 68, 0.1);
           color: var(--color-error);
           border: 1px solid rgba(239, 68, 68, 0.3);
           padding: var(--space-1) var(--space-4);
           border-radius: var(--radius-sm);
           font-size: var(--text-small);
        }
        .btn-alert-sm:hover { background: var(--color-error); color: white; }

        .loader-container { min-height: 400px; }
        .shimmer-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: var(--space-8);
        }
        .shimmer-card {
          height: 380px;
          background: linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-elevated) 50%, var(--color-bg-surface) 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite linear;
        }
        @keyframes shimmer {
          to { background-position: -200% 0; }
        }

        .footer {
          padding: var(--space-12) var(--space-8);
          text-align: center;
          border-top: 1px solid var(--glass-border);
          color: var(--color-text-muted);
        }

        @media (max-width: 1024px) {
           .grid { grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
        }
        @media (max-width: 768px) {
          .section-header { flex-direction: column; align-items: flex-start; gap: var(--space-6); }
          .hero-title { font-size: var(--text-h2); }
        }
      `}</style>
    </div>
  )
}

export default App
