var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { useState, useEffect } from 'react';
export const useOAuth = () => {
    const [state, setState] = useState({
        isConfigured: false,
        isLoading: false,
        error: null,
    });
    // Verificar si OAuth está configurado al montar el componente
    useEffect(() => {
        checkOAuthStatus();
    }, []);
    const checkOAuthStatus = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const response = yield fetch('https://appibackend.onrender.com/oauth-status');
            if (response.status === 404) {
                // El backend no expone /oauth-status: no tratamos como error
                return;
            }
            if (response.ok) {
                const data = yield response.json();
                setState(prev => (Object.assign(Object.assign({}, prev), { isConfigured: Boolean(data.configured) })));
            }
        }
        catch (error) {
            // Ignorar errores de estado; se comprobará al usar la funcionalidad
        }
    });
    const iniciarConfiguracionOAuth = () => __awaiter(void 0, void 0, void 0, function* () {
        setState(prev => (Object.assign(Object.assign({}, prev), { isLoading: true, error: null })));
        try {
            const response = yield fetch('https://appibackend.onrender.com/auth/microsoft');
            if (!response.ok) {
                throw new Error('Error al obtener URL de autorización');
            }
            const data = yield response.json();
            // Guardar el estado actual antes de redirigir
            localStorage.setItem('oauth_redirect_origin', window.location.pathname);
            // Redirigir a Microsoft para autenticación
            window.location.href = data.auth_url;
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
            setState(prev => (Object.assign(Object.assign({}, prev), { isLoading: false, error: errorMsg })));
        }
    });
    const configurarTokenAseguranza = (accessToken) => __awaiter(void 0, void 0, void 0, function* () {
        setState(prev => (Object.assign(Object.assign({}, prev), { isLoading: true, error: null })));
        try {
            const response = yield fetch('https://appibackend.onrender.com/configurar-token-aseguranza', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
            });
            if (!response.ok) {
                const errorData = yield response.json();
                throw new Error(errorData.detail || 'Error al configurar token');
            }
            const result = yield response.json();
            setState(prev => (Object.assign(Object.assign({}, prev), { isConfigured: true, isLoading: false })));
            return result;
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
            setState(prev => (Object.assign(Object.assign({}, prev), { isLoading: false, error: errorMsg })));
            throw error;
        }
    });
    return Object.assign(Object.assign({}, state), { iniciarConfiguracionOAuth,
        configurarTokenAseguranza,
        checkOAuthStatus });
};
