import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import InmobiliariaLogin from './pages/InmobiliariaLogin';
import PanelScreen from './pages/PanelScreen';
import GestionIncidencia from './pages/GestionIncidencia';
import NuevaIncidencia from './pages/NuevaIncidencia';
import OAuthCallback from './pages/OAuthCallback';
import PrivacyPolicy from './pages/PrivacyPolicy';
export default function App() {
    return (_jsx(LanguageProvider, { children: _jsx(Router, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Navigate, { to: "/InmobiliariaLogin", replace: true }) }), _jsx(Route, { path: "/InmobiliariaLogin", element: _jsx(InmobiliariaLogin, {}) }), _jsx(Route, { path: "/PanelScreen", element: _jsx(ProtectedRoute, { children: _jsx(PanelScreen, {}) }) }), _jsx(Route, { path: "/GestionIncidencia/:id", element: _jsx(ProtectedRoute, { children: _jsx(GestionIncidencia, {}) }) }), _jsx(Route, { path: "/NuevaIncidencia", element: _jsx(ProtectedRoute, { children: _jsx(NuevaIncidencia, {}) }) }), _jsx(Route, { path: "/oauth/callback", element: _jsx(OAuthCallback, {}) }), _jsx(Route, { path: "/privacy-policy", element: _jsx(PrivacyPolicy, {}) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/InmobiliariaLogin", replace: true }) })] }) }) }));
}
