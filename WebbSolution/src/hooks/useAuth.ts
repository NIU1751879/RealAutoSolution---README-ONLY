import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any;
  token: string | null;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    user: null,
    token: null,
  });

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Verificar si hay token en localStorage
        const token = localStorage.getItem('token');
        
        if (!token) {
          setAuthState({
            isAuthenticated: false,
            isLoading: false,
            user: null,
            token: null,
          });
          return;
        }

        // Verificar sesión de Supabase
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error || !session) {
          // Fallback: si tenemos token de backend, considerar autenticado
          if (token) {
            setAuthState({
              isAuthenticated: true,
              isLoading: false,
              user: null,
              token,
            });
            return;
          }

          // Si no hay token ni sesión, limpiar
          localStorage.removeItem('token');
          setAuthState({
            isAuthenticated: false,
            isLoading: false,
            user: null,
            token: null,
          });
          return;
        }

        // Si hay sesión válida, mantener autenticado
        setAuthState({
          isAuthenticated: true,
          isLoading: false,
          user: session.user,
          token: token,
        });

      } catch (error) {
        console.error('Error checking auth:', error);
        localStorage.removeItem('token');
        setAuthState({
          isAuthenticated: false,
          isLoading: false,
          user: null,
          token: null,
        });
      }
    };

    checkAuth();

    // Escuchar cambios en la autenticación de Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          localStorage.removeItem('token');
          setAuthState({
            isAuthenticated: false,
            isLoading: false,
            user: null,
            token: null,
          });
        } else if (event === 'SIGNED_IN' && session) {
          const token = localStorage.getItem('token');
          setAuthState({
            isAuthenticated: true,
            isLoading: false,
            user: session.user,
            token: token,
          });
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      localStorage.removeItem('token');
      localStorage.removeItem('email');
      localStorage.removeItem('userType');
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
        user: null,
        token: null,
      });
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  return {
    ...authState,
    logout,
  };
};
