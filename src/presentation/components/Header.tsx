import { useState, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import '../styles/global.css';

interface HeaderProps {
    currentPath: string;
    onNavigate: (path: string) => void;
}

const Header = ({ currentPath, onNavigate }: HeaderProps) => {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const headerRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);

        const ctx = gsap.context(() => {
            gsap.from('.header-content', {
                y: -30,
                opacity: 0,
                duration: 1,
                ease: 'power3.out',
            });

            gsap.from('.nav-item', {
                opacity: 0,
                y: 10,
                duration: 0.8,
                stagger: 0.1,
                ease: 'power2.out',
                delay: 0.3
            });

            gsap.from('.logo', {
                opacity: 0,
                x: -20,
                duration: 0.8,
                ease: 'power3.out',
                delay: 0.2
            });
        }, headerRef);

        return () => {
            clearInterval(timer);
            ctx.revert();
        };
    }, []);

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <header className="header-container" ref={headerRef}>
            <div className="header-content glass-card">
                <div className="logo" onClick={() => onNavigate('explorar')}>
                    <span className="logo-text">SVALT</span>
                    <span className="version-badge">v1.2.4</span>
                </div>

                <nav className="nav">
                    <button
                        className={`nav-item ${currentPath === 'explorar' ? 'active' : ''}`}
                        onClick={() => onNavigate('explorar')}
                    >
                        Explorar
                        {currentPath === 'explorar' && <span className="nav-indicator" />}
                    </button>
                    <button
                        className={`nav-item ${currentPath === 'biblioteca' ? 'active' : ''}`}
                        onClick={() => onNavigate('biblioteca')}
                    >
                        Biblioteca
                        {currentPath === 'biblioteca' && <span className="nav-indicator" />}
                    </button>
                    <button
                        className={`nav-item ${currentPath === 'shorts' ? 'active' : ''}`}
                        onClick={() => onNavigate('shorts')}
                    >
                        Shorts
                        {currentPath === 'shorts' && <span className="nav-indicator" />}
                    </button>
                    <button
                        className={`nav-item ${currentPath === 'configuracoes' ? 'active' : ''}`}
                        onClick={() => onNavigate('configuracoes')}
                    >
                        Ajustes
                        {currentPath === 'configuracoes' && <span className="nav-indicator" />}
                    </button>
                </nav>

                <div className="actions">
                    <div className="search-trigger">
                        <span className="icon">🔍</span>
                    </div>

                    <div className="header-clock">
                        {formatTime(currentTime)}
                    </div>

                    <div className="user-profile" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                        <div className="avatar-wrapper">
                            <div className="avatar">G</div>
                            <span className="status-indicator online" />
                        </div>

                        {isDropdownOpen && (
                            <div className="dropdown animate-fade-in glass-card">
                                <div className="dropdown-header">
                                    <strong>Gabriel Silva</strong>
                                    <p>Membro Premium</p>
                                </div>
                                <div className="dropdown-divider" />
                                <button className="dropdown-item">Perfil</button>
                                <button className="dropdown-item">Meus Recentes</button>
                                <div className="dropdown-divider" />
                                <button className="dropdown-item logout">Sair</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
        .header-container {
          position: sticky;
          top: 0;
          z-index: 1000;
          padding: var(--space-4) var(--space-8);
          display: flex;
          justify-content: center;
        }
        .header-content {
          width: 100%;
          max-width: 1400px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-6);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
          backdrop-filter: var(--glass-blur);
        }
        
        .logo {
          display: flex;
          align-items: flex-start;
          gap: var(--space-2);
          cursor: pointer;
        }
        .logo-text {
          font-family: var(--font-title);
          font-size: var(--text-h3);
          font-weight: var(--weight-bold);
          letter-spacing: 1px;
          background: linear-gradient(135deg, var(--color-text-primary), var(--color-accent-primary));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .version-badge {
          font-size: 8px;
          background: var(--color-accent-primary);
          color: white;
          padding: 1px 4px;
          border-radius: var(--radius-xs);
          margin-top: 2px;
        }

        .nav {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          background: rgba(0,0,0,0.3);
          padding: 4px;
          border-radius: var(--radius-md);
          border: 1px solid var(--glass-border);
          height: 44px; /* Explicit height to contain items */
        }
        .nav-item {
          position: relative;
          color: rgba(255, 255, 255, 0.6);
          font-size: var(--text-small);
          font-weight: 600;
          height: 36px;
          padding: 0 20px;
          border-radius: var(--radius-sm);
          transition: background 0.2s ease, color 0.2s ease;
          cursor: pointer;
          white-space: nowrap;
          display: flex;
          align-items: center;
        }
        .nav-item:hover {
          color: white;
          background: rgba(255,255,255,0.05);
        }
        .nav-item.active {
          color: white;
          background: var(--color-accent-primary);
          box-shadow: 0 4px 15px var(--color-accent-glow);
        }
        .nav-indicator {
          position: absolute;
          bottom: var(--space-1);
          left: 50%;
          transform: translateX(-50%);
          width: 20px;
          height: 2px;
          background: var(--color-accent-primary);
          border-radius: var(--radius-full);
          animation: slideIn var(--trans-fast) forwards;
        }
        @keyframes slideIn {
          from { width: 0; opacity: 0; }
          to { width: 20px; opacity: 1; }
        }

        .actions {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .search-trigger {
          cursor: pointer;
          color: var(--color-text-secondary);
          font-size: var(--text-h3);
          transition: var(--trans-fast);
        }
        .search-trigger:hover { color: var(--color-accent-primary); transform: scale(1.1); }

        .header-clock {
          font-family: var(--font-title);
          font-size: var(--text-small);
          color: var(--color-text-secondary);
          background: rgba(255,255,255,0.03);
          padding: var(--space-1) var(--space-3);
          border-radius: var(--radius-sm);
          border: 1px solid var(--glass-border);
          min-width: 60px;
          text-align: center;
        }

        .user-profile {
          position: relative;
          cursor: pointer;
        }
        .avatar-wrapper {
          position: relative;
        }
        .avatar {
          width: 36px;
          height: 36px;
          background: var(--color-bg-elevated);
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: var(--weight-bold);
          border: 2px solid var(--color-accent-primary);
          color: var(--color-text-primary);
          transition: var(--trans-fast);
        }
        .user-profile:hover .avatar { box-shadow: 0 0 10px var(--color-accent-glow); }
        
        .status-indicator {
          position: absolute;
          bottom: 0;
          right: 0;
          width: 10px;
          height: 10px;
          border-radius: var(--radius-full);
          border: 2px solid var(--color-bg-surface);
        }
        .status-indicator.online { background: var(--color-success); }

        .dropdown {
          position: absolute;
          top: calc(100% + var(--space-4));
          right: 0;
          width: 220px;
          padding: var(--space-2);
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
          box-shadow: var(--shadow-lg);
        }
        .dropdown-header {
          padding: var(--space-3) var(--space-4);
        }
        .dropdown-header strong { display: block; font-size: var(--text-body); }
        .dropdown-header p { font-size: var(--text-micro); color: var(--color-text-muted); }
        
        .dropdown-divider {
          height: 1px;
          background: var(--glass-border);
          margin: var(--space-1) 0;
        }
        .dropdown-item {
          justify-content: flex-start;
          padding: var(--space-2) var(--space-4);
          font-size: var(--text-small);
          border-radius: var(--radius-sm);
          color: var(--color-text-secondary);
        }
        .dropdown-item:hover {
          background: rgba(255,255,255,0.05);
          color: var(--color-text-primary);
        }
        .dropdown-item.logout { color: var(--color-error); }
      `}</style>
        </header>
    );
};

export default Header;
