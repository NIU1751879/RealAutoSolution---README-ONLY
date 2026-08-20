var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { HomeIcon, PlusIcon, ArrowLeftOnRectangleIcon, ChevronLeftIcon, ChevronRightIcon, LanguageIcon, WrenchScrewdriverIcon, ClipboardDocumentListIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../hooks/useAuth';
import { useOAuth } from '../hooks/useOAuth';
import { LogoutPopup } from './LogoutPopup';
import '../styles/Layout.css';
export default function Layout({ children, title = "Panel de Gestión" }) {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [showLanguageMenu, setShowLanguageMenu] = useState(false);
    const [showLogoutPopup, setShowLogoutPopup] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { language, setLanguage, t } = useLanguage();
    const { logout } = useAuth();
    const { isConfigured: oauthConfigured, iniciarConfiguracionOAuth, isLoading: oauthLoading } = useOAuth();
    const handleLogout = () => __awaiter(this, void 0, void 0, function* () {
        yield logout();
        setShowLogoutPopup(true);
    });
    const handleCloseLogoutPopup = () => {
        setShowLogoutPopup(false);
        // Navegar después de que se complete la animación de cierre
        setTimeout(() => {
            navigate('/InmobiliariaLogin');
        }, 300);
    };
    const isActiveRoute = (path) => {
        return location.pathname === path;
    };
    const handleLanguageChange = (lang) => {
        setLanguage(lang);
        setShowLanguageMenu(false);
    };
    return (_jsxs("main", { className: "layout-container", children: [_jsxs("aside", { className: `sidebar ${sidebarCollapsed ? 'collapsed' : ''}`, children: [_jsxs("div", { className: "sidebar-header", children: [_jsx("h1", { className: "sidebar-title", children: t('sidebar.title') }), _jsx("button", { className: "sidebar-toggle", onClick: () => setSidebarCollapsed(!sidebarCollapsed), type: "button", children: sidebarCollapsed ? (_jsx(ChevronRightIcon, { style: { width: '16px', height: '16px' } })) : (_jsx(ChevronLeftIcon, { style: { width: '16px', height: '16px' } })) })] }), _jsxs("nav", { className: "sidebar-nav", children: [_jsxs("div", { className: `nav-item ${isActiveRoute('/PanelScreen') ? 'active' : ''}`, onClick: () => navigate('/PanelScreen'), children: [_jsx(HomeIcon, { style: { width: '20px', height: '20px' } }), _jsx("div", { className: "nav-item-text", children: t('sidebar.panel') })] }), _jsxs("div", { className: `nav-item ${isActiveRoute('/NuevaIncidencia') ? 'active' : ''}`, onClick: () => navigate('/NuevaIncidencia'), children: [_jsx(PlusIcon, { style: { width: '20px', height: '20px' } }), _jsx("div", { className: "nav-item-text", children: t('sidebar.new') })] })] }), _jsxs("div", { className: "sidebar-footer", children: [_jsxs("div", { className: "language-selector", children: [_jsxs("button", { className: "language-button", onClick: () => setShowLanguageMenu(!showLanguageMenu), type: "button", children: [_jsx(LanguageIcon, { style: { width: '16px', height: '16px' } }), _jsx("span", { className: "language-text", children: language.toUpperCase() })] }), showLanguageMenu && (_jsxs("div", { className: "language-menu", children: [_jsx("button", { className: `language-option ${language === 'cat' ? 'active' : ''}`, onClick: () => handleLanguageChange('cat'), type: "button", children: "CAT" }), _jsx("button", { className: `language-option ${language === 'esp' ? 'active' : ''}`, onClick: () => handleLanguageChange('esp'), type: "button", children: "ESP" })] }))] }), _jsxs("div", { className: "nav-item", onClick: oauthLoading ? undefined : iniciarConfiguracionOAuth, style: {
                                    opacity: oauthLoading ? 0.6 : 1,
                                    cursor: oauthLoading ? 'not-allowed' : 'pointer',
                                    position: 'relative'
                                }, title: oauthConfigured ? 'OAuth configurado ✓' : 'Configurar OAuth para aseguradoras', children: [_jsx(ShieldCheckIcon, { style: {
                                            width: '20px',
                                            height: '20px',
                                            color: oauthConfigured ? '#10b981' : undefined
                                        } }), _jsx("div", { className: "nav-item-text", children: oauthConfigured ? 'OAuth ✓' : 'Config. OAuth' }), oauthConfigured && (_jsx("div", { style: {
                                            position: 'absolute',
                                            top: '8px',
                                            right: '8px',
                                            width: '8px',
                                            height: '8px',
                                            borderRadius: '50%',
                                            backgroundColor: '#10b981'
                                        } }))] }), _jsxs("div", { className: "nav-item", onClick: handleLogout, children: [_jsx(ArrowLeftOnRectangleIcon, { style: { width: '20px', height: '20px' } }), _jsx("div", { className: "nav-item-text", children: t('sidebar.logout') })] })] })] }), _jsxs("div", { className: "main-content", children: [_jsx("header", { className: "header", children: _jsxs("h1", { className: "title", children: [title === t('header.management') ? (_jsx(WrenchScrewdriverIcon, { style: { width: '20px', height: '20px', marginRight: '8px' } })) : (_jsx(ClipboardDocumentListIcon, { style: { width: '20px', height: '20px', marginRight: '8px' } })), title] }) }), children] }), _jsx(LogoutPopup, { isOpen: showLogoutPopup, onClose: handleCloseLogoutPopup })] }));
}
