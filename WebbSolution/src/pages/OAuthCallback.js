var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useOAuth } from '../hooks/useOAuth';
import { useAuth } from '../hooks/useAuth';
export default function OAuthCallback() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { configurarTokenAseguranza } = useOAuth();
    const [status, setStatus] = useState('processing');
    const [errorMessage, setErrorMessage] = useState('');
    const { isAuthenticated } = useAuth();
    useEffect(() => {
        const procesarCallback = () => __awaiter(this, void 0, void 0, function* () {
            // Evitar ejecuciones múltiples (React StrictMode en dev)
            if (processedRef.current)
                return;
            processedRef.current = true;
            const code = searchParams.get('code');
            const accessToken = searchParams.get('access_token');
            const status = searchParams.get('status');
            const error = searchParams.get('error');
            const errorDescription = searchParams.get('error_description');
            // Si hay error en la autorización
            if (error) {
                console.error('Error en OAuth:', error, errorDescription);
                setStatus('error');
                setErrorMessage(errorDescription || error);
                setTimeout(() => {
                    const origin = localStorage.getItem('oauth_redirect_origin') || '/PanelScreen';
                    localStorage.removeItem('oauth_redirect_origin');
                    navigate(origin);
                }, 3000);
                return;
            }
            // Si el backend redirigió con el token directamente
            if (accessToken && status === 'success') {
                try {
                    // Configurar token para aseguradoras
                    yield configurarTokenAseguranza(accessToken);
                    setStatus('success');
                    // Redirigir después de 2 segundos: si hay sesión → Panel, si no → InmobiliariaLogin
                    setTimeout(() => {
                        localStorage.removeItem('oauth_redirect_origin');
                        if (isAuthenticated) {
                            navigate('/PanelScreen', { replace: true });
                        }
                        else {
                            navigate('/InmobiliariaLogin', { replace: true });
                        }
                    }, 2000);
                    return;
                }
                catch (error) {
                    console.error('Error configurando token:', error);
                    setStatus('error');
                    setErrorMessage(error instanceof Error ? error.message : 'Error configurando token');
                    setTimeout(() => {
                        const origin = localStorage.getItem('oauth_redirect_origin') || '/PanelScreen';
                        localStorage.removeItem('oauth_redirect_origin');
                        navigate(origin);
                    }, 3000);
                    return;
                }
            }
            // Si no hay código ni token, error
            if (!code) {
                setStatus('error');
                setErrorMessage('No se recibió código de autorización ni token');
                setTimeout(() => {
                    const origin = localStorage.getItem('oauth_redirect_origin') || '/PanelScreen';
                    localStorage.removeItem('oauth_redirect_origin');
                    navigate(origin);
                }, 3000);
                return;
            }
            try {
                // 1. Obtener token de acceso desde el backend
                const token = localStorage.getItem('token');
                if (!token) {
                    throw new Error('No hay sesión activa');
                }
                const callbackResponse = yield fetch(`https://appibackend.onrender.com/auth/callback?code=${code}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });
                if (!callbackResponse.ok) {
                    const errorData = yield callbackResponse.json();
                    throw new Error(errorData.detail || 'Error en el callback');
                }
                const { access_token } = yield callbackResponse.json();
                // 2. Configurar token para aseguradoras
                yield configurarTokenAseguranza(access_token);
                setStatus('success');
                // Redirigir después de 2 segundos: si hay sesión → Panel, si no → InmobiliariaLogin
                setTimeout(() => {
                    localStorage.removeItem('oauth_redirect_origin');
                    if (isAuthenticated) {
                        navigate('/PanelScreen', { replace: true });
                    }
                    else {
                        navigate('/InmobiliariaLogin', { replace: true });
                    }
                }, 2000);
            }
            catch (error) {
                console.error('Error procesando callback OAuth:', error);
                setStatus('error');
                setErrorMessage(error instanceof Error ? error.message : 'Error desconocido');
                setTimeout(() => {
                    const origin = localStorage.getItem('oauth_redirect_origin') || '/PanelScreen';
                    localStorage.removeItem('oauth_redirect_origin');
                    navigate(origin);
                }, 3000);
            }
        });
        procesarCallback();
    }, [searchParams, navigate, configurarTokenAseguranza]);
    // Ref para bloquear múltiples ejecuciones del efecto
    const processedRef = useRef(false);
    return (_jsxs("div", { style: {
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '100vh',
            backgroundColor: '#f8fafc',
            padding: '20px'
        }, children: [_jsxs("div", { style: {
                    maxWidth: '500px',
                    width: '100%',
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    padding: '40px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                    textAlign: 'center'
                }, children: [status === 'processing' && (_jsxs(_Fragment, { children: [_jsx("div", { style: {
                                    width: '60px',
                                    height: '60px',
                                    margin: '0 auto 20px',
                                    border: '4px solid #e5e7eb',
                                    borderTop: '4px solid #3b82f6',
                                    borderRadius: '50%',
                                    animation: 'spin 1s linear infinite'
                                } }), _jsx("h2", { style: { fontSize: '20px', color: '#111827', marginBottom: '12px' }, children: "Procesando autorizaci\u00F3n..." }), _jsx("p", { style: { fontSize: '14px', color: '#6b7280' }, children: "Estamos configurando tu conexi\u00F3n con Microsoft" })] })), status === 'success' && (_jsxs(_Fragment, { children: [_jsx("div", { style: {
                                    width: '80px',
                                    height: '80px',
                                    margin: '0 auto 20px',
                                    backgroundColor: '#dcfce7',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }, children: _jsx("svg", { width: "48", height: "48", viewBox: "0 0 24 24", fill: "none", stroke: "#16a34a", strokeWidth: "2", children: _jsx("path", { d: "M20 6L9 17l-5-5" }) }) }), _jsx("h2", { style: { fontSize: '20px', color: '#111827', marginBottom: '12px' }, children: "\u00A1Configuraci\u00F3n completada!" }), _jsx("p", { style: { fontSize: '14px', color: '#6b7280' }, children: "Ahora puedes enviar incidencias a aseguradoras autom\u00E1ticamente" })] })), status === 'error' && (_jsxs(_Fragment, { children: [_jsx("div", { style: {
                                    width: '80px',
                                    height: '80px',
                                    margin: '0 auto 20px',
                                    backgroundColor: '#fee2e2',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }, children: _jsx("svg", { width: "48", height: "48", viewBox: "0 0 24 24", fill: "none", stroke: "#dc2626", strokeWidth: "2", children: _jsx("path", { d: "M18 6L6 18M6 6l12 12" }) }) }), _jsx("h2", { style: { fontSize: '20px', color: '#111827', marginBottom: '12px' }, children: "Error en la configuraci\u00F3n" }), _jsx("p", { style: { fontSize: '14px', color: '#6b7280', marginBottom: '8px' }, children: errorMessage || 'No se pudo completar la autorización' }), _jsx("p", { style: { fontSize: '12px', color: '#9ca3af' }, children: "Redirigiendo..." })] }))] }), _jsx("style", { children: `
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      ` })] }));
}
