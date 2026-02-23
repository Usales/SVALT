import Header from './presentation/components/Header';
import VideoCard from './presentation/components/VideoCard';
import VideoPlayer from './presentation/components/VideoPlayer';
import { useVideos } from './application/useVideos';
import { useState, useLayoutEffect, useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import type { Video } from './domain/entities/Video';

const STORE_LOGO: Record<string, string> = {
  steam: 'https://store.steampowered.com/favicon.ico',
  epic: 'https://store.epicgames.com/favicon.ico',
  gog: 'https://www.gog.com/favicon.ico',
  microsoft: 'https://www.microsoft.com/favicon.ico',
};

type ShortItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  videoId: string;
  store: string;
  storeLabel: string;
  price: string;
  channelHandle: string;
  likes?: number;
  comments?: number;
};

const SHORTS: ShortItem[] = [
  { id: 'rz8KgX4K0jA', title: 'Burglin gnomes on steam', description: 'Shorts gamers — Burglin gnomes no Steam.', category: 'Shorts', videoId: 'rz8KgX4K0jA', store: 'steam', storeLabel: 'Steam', price: 'R$ 24,99', channelHandle: 'SvaltGamer', likes: 10200, comments: 46 },
  { id: 'OVYY_2FxQ84', title: 'Ele ficou tão desesperado que fez isso! 😂', description: 'Reação engraçada gamer.', category: 'Shorts', videoId: 'OVYY_2FxQ84', store: 'steam', storeLabel: 'Steam', price: 'Grátis', channelHandle: 'CortesBR', likes: 8500, comments: 122 },
  { id: 'JdQbSWDbEl0', title: 'Não dá pra acreditar no que o índio fez no meio do jogo', description: 'Cortes do Duda — gameplay BR.', category: 'Shorts', videoId: 'JdQbSWDbEl0', store: 'epic', storeLabel: 'Epic Games', price: 'R$ 0,00', channelHandle: 'CortesDuda', likes: 6200, comments: 89 },
  { id: 'shorts-4', title: 'Gameplay engraçado BR', description: 'Melhores momentos de gameplay em português.', category: 'Shorts', videoId: 'rz8KgX4K0jA', store: 'steam', storeLabel: 'Steam', price: 'R$ 19,99', channelHandle: 'SvaltGamer', likes: 3100, comments: 28 },
  { id: 'shorts-5', title: 'Fail gamer épico', description: 'Fails e momentos engraçados nos games.', category: 'Shorts', videoId: 'OVYY_2FxQ84', store: 'epic', storeLabel: 'Epic Games', price: 'R$ 39,99', channelHandle: 'CortesBR', likes: 5400, comments: 67 },
  { id: 'shorts-6', title: 'Meme de games PT-BR', description: 'Memes e cortes de jogos brasileiros.', category: 'Shorts', videoId: 'JdQbSWDbEl0', store: 'steam', storeLabel: 'Steam', price: 'R$ 14,99', channelHandle: 'SvaltGamer', likes: 2800, comments: 41 },
  { id: '6b6fSSkOwYw', title: 'Minecraft', description: 'Minecraft — Microsoft Store.', category: 'Shorts', videoId: '6b6fSSkOwYw', store: 'microsoft', storeLabel: 'Microsoft Store', price: 'R$ 34,99', channelHandle: 'GameStoreBR', likes: 4200, comments: 58 },
  { id: 'shorts-8', title: 'Clutch impossível no ranked', description: 'Momento épico de virada no jogo.', category: 'Shorts', videoId: 'rz8KgX4K0jA', store: 'steam', storeLabel: 'Steam', price: 'R$ 29,99', channelHandle: 'RankedBR', likes: 7200, comments: 156 },
  { id: 'shorts-9', title: 'O rage que deu certo', description: 'Jogador perde a cabeça e acerta o tiro.', category: 'Shorts', videoId: 'OVYY_2FxQ84', store: 'epic', storeLabel: 'Epic Games', price: 'Grátis', channelHandle: 'CortesBR', likes: 9300, comments: 203 },
  { id: 'shorts-10', title: 'Setup gamer que deu errado', description: 'PC gamer na hora H — o que aconteceu.', category: 'Shorts', videoId: 'JdQbSWDbEl0', store: 'steam', storeLabel: 'Steam', price: 'R$ 44,99', channelHandle: 'TechGamer', likes: 5100, comments: 89 },
  { id: 'shorts-11', title: 'Reação BR ao trailer', description: 'Brasileiros reagindo ao lançamento do jogo.', category: 'Shorts', videoId: '6b6fSSkOwYw', store: 'microsoft', storeLabel: 'Microsoft Store', price: 'R$ 49,99', channelHandle: 'ReacaoGamer', likes: 11800, comments: 312 },
  { id: 'shorts-12', title: 'Speedrun em 60 segundos', description: 'Tentativa de speedrun em formato short.', category: 'Shorts', videoId: 'rz8KgX4K0jA', store: 'steam', storeLabel: 'Steam', price: 'R$ 22,99', channelHandle: 'SpeedrunBR', likes: 4200, comments: 67 },
  { id: 'shorts-13', title: 'Duo quebrou a internet', description: 'Jogada que viralizou nas redes.', category: 'Shorts', videoId: 'OVYY_2FxQ84', store: 'epic', storeLabel: 'Epic Games', price: 'R$ 0,00', channelHandle: 'CortesDuda', likes: 15600, comments: 445 },
  { id: 'shorts-14', title: 'Primeira vez no jogo — reação', description: 'Gameplay na primeira sessão, puro caos.', category: 'Shorts', videoId: 'JdQbSWDbEl0', store: 'steam', storeLabel: 'Steam', price: 'R$ 19,99', channelHandle: 'SvaltGamer', likes: 6800, comments: 124 },
  { id: 'shorts-15', title: 'Dica que ninguém te conta', description: 'Truque escondido para subir de rank.', category: 'Shorts', videoId: '6b6fSSkOwYw', store: 'microsoft', storeLabel: 'Microsoft Store', price: 'R$ 34,99', channelHandle: 'GameStoreBR', likes: 8900, comments: 198 },
];

const SHORTS_FEED = [...SHORTS, ...SHORTS, ...SHORTS, ...SHORTS];

function App() {
  const { videos, categories, loading, filterByCategory, error } = useVideos();
  const [activeCategory, setActiveCategory] = useState('Tudo');
  const [currentPath, setCurrentPath] = useState('explorar');
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const shortsFeedRef = useRef<HTMLDivElement>(null);
  const [activeShortIndex, setActiveShortIndex] = useState(0);
  const [activeShortTab, setActiveShortTab] = useState<'detalhes' | 'comentarios'>('detalhes');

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
  }, [loading, currentPath]);

  useEffect(() => {
    if (currentPath !== 'shorts') return;
    setActiveShortIndex(0);
    setActiveShortTab('detalhes');
  }, [currentPath]);

  useEffect(() => {
    if (currentPath !== 'shorts' || !shortsFeedRef.current) return;
    const feed = shortsFeedRef.current;
    const onScroll = () => {
      const index = Math.round(feed.scrollTop / feed.clientHeight);
      setActiveShortIndex(Math.min(index, SHORTS_FEED.length - 1));
    };
    feed.addEventListener('scroll', onScroll, { passive: true });
    return () => feed.removeEventListener('scroll', onScroll);
  }, [currentPath]);

  const handleFilter = (category: string) => {
    setActiveCategory(category);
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

    if (currentPath === 'shorts') {
      const formatCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} mil` : String(n));
      const scrollToShort = (direction: 1 | -1) => {
        if (!shortsFeedRef.current) return;
        const feed = shortsFeedRef.current;
        const next = Math.max(0, Math.min(SHORTS_FEED.length - 1, activeShortIndex + direction));
        const cardHeight = feed.clientHeight;
        feed.scrollTo({ top: next * cardHeight, behavior: 'smooth' });
        setActiveShortIndex(next);
      };
      return (
        <section className="shorts-section animate-fade-in">
          <div ref={shortsFeedRef} className="shorts-feed shorts-feed-vertical">
            {SHORTS_FEED.map((short, index) => {
              const isActive = index === activeShortIndex;
              const embedSrc = `https://www.youtube.com/embed/${short.videoId}?autoplay=1&mute=0&rel=0&modestbranding=1`;
              const thumbnailUrl = `https://img.youtube.com/vi/${short.videoId}/hqdefault.jpg`;
              return (
                <article key={`${short.id}-${index}`} className="short-vertical-card">
                  <div className="short-card-inner short-layout-yt">
                    <div className="short-details-left">
                      <div className="short-channel-row">
                        <div className="short-channel-avatar" aria-hidden>{short.channelHandle[0]}</div>
                        <span className="short-channel-handle">@{short.channelHandle}</span>
                      </div>
                      <button type="button" className="short-btn-subscribe">Inscrever-se</button>
                      <h3 className="short-video-title">{short.title}</h3>
                      <div className="short-store-badge">
                        <img src={STORE_LOGO[short.store] || STORE_LOGO.steam} alt="" className="short-store-logo" />
                        <span className="short-store-price">{short.price}</span>
                      </div>
                    </div>
                    <div className="short-video-center">
                      {isActive ? (
                        <iframe
                          key={short.videoId + index}
                          src={embedSrc}
                          title={short.title}
                          className="short-iframe"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <div className="short-video-placeholder">
                          <img src={thumbnailUrl} alt="" />
                          <span className="short-play-icon" aria-hidden>▶</span>
                        </div>
                      )}
                    </div>
                    <aside className="short-actions-right">
                      <button type="button" className="short-action" title="Curtir">
                        <svg className="short-action-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>
                        <span className="short-action-label">{formatCount(short.likes ?? 0)}</span>
                      </button>
                      <button type="button" className="short-action" title="Não gostei">
                        <svg className="short-action-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.58-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2z"/></svg>
                        <span className="short-action-label">Não gostei</span>
                      </button>
                      <button type="button" className="short-action" title="Comentários">
                        <svg className="short-action-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18z"/></svg>
                        <span className="short-action-label">{short.comments ?? 0}</span>
                      </button>
                      <button type="button" className="short-action" title="Compartilhar">
                        <svg className="short-action-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.08.95 1.96.95 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.96 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.96 0 1.84-.31 2.51-.83l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
                        <span className="short-action-label">Compartil...</span>
                      </button>
                      <button type="button" className="short-action" title="Remix">
                        <svg className="short-action-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></svg>
                        <span className="short-action-label">Remix</span>
                      </button>
                      <button type="button" className="short-action short-channel" title="Canal">
                        <svg className="short-action-icon short-channel-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>
                      </button>
                      <div className="short-nav-arrows">
                        <button type="button" className="short-arrow" onClick={() => scrollToShort(-1)} title="Short anterior" aria-label="Short anterior">▲</button>
                        <button type="button" className="short-arrow" onClick={() => scrollToShort(1)} title="Próximo short" aria-label="Próximo short">▼</button>
                      </div>
                    </aside>
                  </div>
                  <div className="short-tabs-row">
                    <div className="short-tabs">
                      <button type="button" className={`short-tab ${activeShortTab === 'detalhes' ? 'active' : ''}`} onClick={() => setActiveShortTab('detalhes')}>Detalhes</button>
                      <button type="button" className={`short-tab ${activeShortTab === 'comentarios' ? 'active' : ''}`} onClick={() => setActiveShortTab('comentarios')}>Comentários</button>
                    </div>
                    <div className="short-tab-content">
                      {activeShortTab === 'detalhes' ? (
                        <div className="short-detalhes-content">
                          <p><strong>{short.title}</strong></p>
                          <p>{short.description}</p>
                          <p>{short.storeLabel} · {short.price}</p>
                        </div>
                      ) : (
                        <div className="short-comentarios-content">
                          <p className="short-comentarios-placeholder">Nenhum comentário ainda. Seja o primeiro a comentar.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      );
    }

    return (
      <div className="animate-fade-in">
        <section className="hero">
          <div className="hero-badge">
            <span className="dot"></span> +{videos.length} VÍDEOS ORGANIZADOS
          </div>
          <h1 className="hero-title">
            A Nova Era do <span className="gradient-text animated-gradient">Streaming</span> Local
          </h1>
          <p className="hero-subtitle">
            Organize, assista e gerencie seu catálogo com performance máxima e design de ponta.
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

        <section className="content-grid" id="grid">
          <div className="section-header">
            <h2 className="section-title">Catálogo Svalt</h2>
            <div className="segmented-control">
              <button
                className={`segment-item ${activeCategory === 'Tudo' ? 'active' : ''}`}
                onClick={() => handleFilter('Tudo')}
              >
                Tudo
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
              <button className="btn-secondary" onClick={() => handleFilter('Tudo')}>Tentar Novamente</button>
            </div>
          ) : (
            <div className="grid">
              {videos.map(video => (
                <VideoCard key={video.id} video={video} onClick={setSelectedVideo} />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="app-container">
      <Header currentPath={currentPath} onNavigate={setCurrentPath} />

      <main className={`main-content${currentPath === 'shorts' ? ' main-content--shorts' : ''}`} ref={mainRef}>
        {renderContent()}
      </main>

      {selectedVideo && (
        <VideoPlayer
          video={selectedVideo}
          onClose={() => setSelectedVideo(null)}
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
        .main-content.main-content--shorts {
          height: calc(100vh - 140px);
          max-height: calc(100vh - 140px);
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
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
        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--space-10);
        }
        
        /* --- SEGMENTED CONTROL --- */
        .segmented-control {
          background: var(--color-bg-surface);
          padding: var(--space-1);
          border-radius: var(--radius-lg);
          display: flex;
          border: 1px solid var(--glass-border);
        }
        .segment-item {
          padding: var(--space-2) var(--space-6);
          font-size: var(--text-small);
          font-weight: var(--weight-medium);
          color: var(--color-text-secondary);
          border-radius: var(--radius-md);
          position: relative;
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

        /* --- SHORTS SECTION: tela cheia, 1 vídeo por viewport, sem header --- */
        .shorts-section {
          padding: 0;
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .shorts-feed.shorts-feed-vertical {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          scroll-snap-type: y mandatory;
          scroll-behavior: smooth;
        }
        .shorts-feed.shorts-feed-vertical::-webkit-scrollbar {
          width: 8px;
        }
        .shorts-feed.shorts-feed-vertical::-webkit-scrollbar-track {
          background: var(--color-bg-surface);
          border-radius: var(--radius-full);
        }
        .shorts-feed.shorts-feed-vertical::-webkit-scrollbar-thumb {
          background: var(--color-accent-primary);
          border-radius: var(--radius-full);
        }
        .short-vertical-card {
          min-height: 100%;
          scroll-snap-align: center;
          scroll-snap-stop: always;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: var(--space-2) 0;
          box-sizing: border-box;
        }
        .short-card-inner.short-layout-yt {
          display: flex;
          align-items: stretch;
          width: fit-content;
          max-width: min(92vw, 720px);
          flex-shrink: 0;
          border-radius: var(--radius-lg);
          overflow: hidden;
          background: var(--color-bg-surface);
          border: 1px solid var(--glass-border);
          box-shadow: var(--shadow-lg);
        }
        .short-details-left {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: var(--space-3);
          padding: var(--space-5);
          min-width: 200px;
          max-width: 260px;
          justify-content: flex-end;
        }
        .short-channel-row {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .short-channel-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--color-accent-primary);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: var(--text-small);
          flex-shrink: 0;
        }
        .short-channel-handle {
          font-size: var(--text-small);
          font-weight: 600;
          color: var(--color-text-primary);
        }
        .short-btn-subscribe {
          padding: var(--space-1) var(--space-4);
          border: 1px solid var(--color-text-secondary);
          border-radius: var(--radius-md);
          color: var(--color-text-primary);
          font-size: var(--text-small);
          font-weight: 600;
          background: transparent;
        }
        .short-btn-subscribe:hover {
          background: rgba(255,255,255,0.08);
        }
        .short-video-title {
          font-size: var(--text-small);
          font-weight: 600;
          color: var(--color-text-primary);
          margin: 0;
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .short-details-left .short-store-badge {
          position: static;
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
          background: rgba(0,0,0,0.5);
          padding: 6px 10px;
          border-radius: var(--radius-md);
          border: 1px solid rgba(255,255,255,0.15);
        }
        .short-store-logo {
          width: 18px;
          height: 18px;
          min-width: 18px;
          object-fit: contain;
        }
        .short-store-price {
          font-size: 11px;
          font-weight: 700;
          color: white;
          white-space: nowrap;
        }
        .short-video-center {
          width: 360px;
          min-width: 360px;
          aspect-ratio: 9 / 16;
          background: #000;
          flex-shrink: 0;
          overflow: hidden;
        }
        .short-iframe {
          width: 100%;
          height: 100%;
          border: none;
          display: block;
        }
        .short-video-placeholder {
          position: relative;
          width: 100%;
          height: 100%;
          background: #000;
          overflow: hidden;
        }
        .short-video-placeholder img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .short-video-placeholder .short-play-icon {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0,0,0,0.35);
          color: white;
          font-size: 64px;
          pointer-events: none;
        }
        .short-actions-right {
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          gap: var(--space-2);
          padding: var(--space-5) var(--space-3);
          background: rgba(0,0,0,0.2);
          width: 64px;
          min-width: 64px;
          flex-shrink: 0;
        }
        .short-nav-arrows {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
          margin-top: var(--space-2);
        }
        .short-arrow {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255,255,255,0.1);
          border: 1px solid var(--glass-border);
          color: var(--color-text-secondary);
          font-size: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .short-arrow:hover {
          background: rgba(255,255,255,0.15);
          color: white;
        }
        .short-tabs-row {
          width: 100%;
          max-width: min(92vw, 720px);
          margin-top: var(--space-4);
          flex-shrink: 0;
        }
        .short-tabs {
          display: flex;
          gap: 0;
          border-bottom: 1px solid var(--glass-border);
          margin-bottom: var(--space-3);
        }
        .short-tab {
          padding: var(--space-2) var(--space-4);
          font-size: var(--text-small);
          font-weight: 600;
          color: var(--color-text-secondary);
          background: none;
          border: none;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
        }
        .short-tab:hover { color: var(--color-text-primary); }
        .short-tab.active {
          color: var(--color-accent-primary);
          border-bottom-color: var(--color-accent-primary);
        }
        .short-tab-content {
          font-size: var(--text-small);
          color: var(--color-text-secondary);
          line-height: 1.5;
        }
        .short-detalhes-content p { margin-bottom: var(--space-2); }
        .short-comentarios-placeholder {
          color: var(--color-text-muted);
          font-style: italic;
        }
        .short-action {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          padding: var(--space-1);
          background: none;
          border: none;
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: color 0.2s ease;
          font-size: var(--text-micro);
        }
        .short-action:hover {
          color: white;
        }
        .short-action-icon {
          width: 24px;
          height: 24px;
          flex-shrink: 0;
        }
        .short-action-icon.short-channel-icon {
          width: 36px;
          height: 36px;
          color: var(--color-accent-primary);
        }
        .short-action-label {
          font-size: 10px;
          max-width: 52px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          text-align: center;
        }
        .short-channel {
          margin-top: var(--space-2);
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
