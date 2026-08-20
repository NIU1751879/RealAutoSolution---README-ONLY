import { useState, useEffect } from 'react';

interface OAuthState {
  isConfigured: boolean;
  isLoading: boolean;
  error: string | null;
}

export const useOAuth = () => {
  const [state, setState] = useState<OAuthState>({
    isConfigured: false,
    isLoading: false,
    error: null,
  });

  // Verificar si OAuth está configurado al montar el componente
  useEffect(() => {
    checkOAuthStatus();
  }, []);

  const checkOAuthStatus = async () => {
    try {
      const response = await fetch('https://appibackend.onrender.com/oauth-status');

      if (response.status === 404) {
        // El backend no expone /oauth-status: no tratamos como error
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setState(prev => ({
          ...prev,
          isConfigured: Boolean((data as any).configured),
        }));
      }
    } catch (error) {
      // Ignorar errores de estado; se comprobará al usar la funcionalidad
    }
  };

  const iniciarConfiguracionOAuth = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const response = await fetch('https://appibackend.onrender.com/auth/microsoft');
      
      if (!response.ok) {
        throw new Error('Error al obtener URL de autorización');
      }

      const data = await response.json();
      
      // Guardar el estado actual antes de redirigir
      localStorage.setItem('oauth_redirect_origin', window.location.pathname);
      
      // Redirigir a Microsoft para autenticación
      window.location.href = data.auth_url;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      setState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
    }
  };

  const configurarTokenAseguranza = async (accessToken: string) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await fetch('https://appibackend.onrender.com/configurar-token-aseguranza', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Error al configurar token');
      }

      const result = await response.json();
      
      setState(prev => ({
        ...prev,
        isConfigured: true,
        isLoading: false,
      }));

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      setState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw error;
    }
  };

  return {
    ...state,
    iniciarConfiguracionOAuth,
    configurarTokenAseguranza,
    checkOAuthStatus,
  };
};

