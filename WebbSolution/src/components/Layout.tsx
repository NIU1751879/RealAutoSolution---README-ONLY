import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  HomeIcon, 
  PlusIcon, 
  ArrowLeftOnRectangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LanguageIcon,
  WrenchScrewdriverIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../hooks/useAuth';
import { useOAuth } from '../hooks/useOAuth';
import { LogoutPopup } from './LogoutPopup';
import '../styles/Layout.css';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function Layout({ children, title = "Panel de Gestión" }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, t } = useLanguage();
  const { logout } = useAuth();
  const { isConfigured: oauthConfigured, iniciarConfiguracionOAuth, isLoading: oauthLoading } = useOAuth();

  const handleLogout = async () => {
    await logout();
    setShowLogoutPopup(true);
  };

  const handleCloseLogoutPopup = () => {
    setShowLogoutPopup(false);
    // Navegar después de que se complete la animación de cierre
    setTimeout(() => {
      navigate('/InmobiliariaLogin');
    }, 300);
  };

  const isActiveRoute = (path: string) => {
    return location.pathname === path;
  };

  const handleLanguageChange = (lang: 'cat' | 'esp') => {
    setLanguage(lang);
    setShowLanguageMenu(false);
  };

  return (
    <main className="layout-container">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <h1 className="sidebar-title">{t('sidebar.title')}</h1>
          <button 
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            type="button"
          >
            {sidebarCollapsed ? (
              <ChevronRightIcon style={{ width: '16px', height: '16px' }} />
            ) : (
              <ChevronLeftIcon style={{ width: '16px', height: '16px' }} />
            )}
          </button>
        </div>
        
        <nav className="sidebar-nav">
          <div 
            className={`nav-item ${isActiveRoute('/PanelScreen') ? 'active' : ''}`}
            onClick={() => navigate('/PanelScreen')}
          >
            <HomeIcon style={{ width: '20px', height: '20px' }} />
            <div className="nav-item-text">{t('sidebar.panel')}</div>
          </div>
          
          <div 
            className={`nav-item ${isActiveRoute('/NuevaIncidencia') ? 'active' : ''}`}
            onClick={() => navigate('/NuevaIncidencia')}
          >
            <PlusIcon style={{ width: '20px', height: '20px' }} />
            <div className="nav-item-text">{t('sidebar.new')}</div>
          </div>
        </nav>
        
        <div className="sidebar-footer">
          {/* Language Selector */}
          <div className="language-selector">
            <button 
              className="language-button"
              onClick={() => setShowLanguageMenu(!showLanguageMenu)}
              type="button"
            >
              <LanguageIcon style={{ width: '16px', height: '16px' }} />
              <span className="language-text">{language.toUpperCase()}</span>
            </button>
            {showLanguageMenu && (
              <div className="language-menu">
                <button 
                  className={`language-option ${language === 'cat' ? 'active' : ''}`}
                  onClick={() => handleLanguageChange('cat')}
                  type="button"
                >
                  CAT
                </button>
                <button 
                  className={`language-option ${language === 'esp' ? 'active' : ''}`}
                  onClick={() => handleLanguageChange('esp')}
                  type="button"
                >
                  ESP
                </button>
              </div>
            )}
          </div>
          
          {/* OAuth Configuration */}
          <div 
            className="nav-item" 
            onClick={oauthLoading ? undefined : iniciarConfiguracionOAuth}
            style={{ 
              opacity: oauthLoading ? 0.6 : 1,
              cursor: oauthLoading ? 'not-allowed' : 'pointer',
              position: 'relative'
            }}
            title={oauthConfigured ? 'OAuth configurado ✓' : 'Configurar OAuth para aseguradoras'}
          >
            <ShieldCheckIcon 
              style={{ 
                width: '20px', 
                height: '20px',
                color: oauthConfigured ? '#10b981' : undefined
              }} 
            />
            <div className="nav-item-text">
              {oauthConfigured ? 'OAuth ✓' : 'Config. OAuth'}
            </div>
            {oauthConfigured && (
              <div style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#10b981'
              }} />
            )}
          </div>
          
          <div className="nav-item" onClick={handleLogout}>
            <ArrowLeftOnRectangleIcon style={{ width: '20px', height: '20px' }} />
            <div className="nav-item-text">{t('sidebar.logout')}</div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        <header className="header">
          <h1 className="title">
            {title === t('header.management') ? (
              <WrenchScrewdriverIcon style={{ width: '20px', height: '20px', marginRight: '8px' }} />
            ) : (
              <ClipboardDocumentListIcon style={{ width: '20px', height: '20px', marginRight: '8px' }} />
            )}
            {title}
          </h1>
        </header>
        {children}
      </div>

      {/* Logout Popup */}
      <LogoutPopup 
        isOpen={showLogoutPopup} 
        onClose={handleCloseLogoutPopup} 
      />
    </main>
  );
}
