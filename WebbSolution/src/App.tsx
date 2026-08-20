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
  return (
    <LanguageProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/InmobiliariaLogin" replace />} />
          <Route path="/InmobiliariaLogin" element={<InmobiliariaLogin />} />
          <Route path="/PanelScreen" element={
            <ProtectedRoute>
              <PanelScreen />
            </ProtectedRoute>
          } />
          <Route path="/GestionIncidencia/:id" element={
            <ProtectedRoute>
              <GestionIncidencia />
            </ProtectedRoute>
          } />
          <Route path="/NuevaIncidencia" element={
            <ProtectedRoute>
              <NuevaIncidencia />
            </ProtectedRoute>
          } />
          <Route path="/oauth/callback" element={<OAuthCallback />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="*" element={<Navigate to="/InmobiliariaLogin" replace />} />
        </Routes>
      </Router>
    </LanguageProvider>
  );
}
