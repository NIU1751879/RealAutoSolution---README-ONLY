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
import { supabase } from '../lib/supabase';
export const useAuth = () => {
    const [authState, setAuthState] = useState({
        isAuthenticated: false,
        isLoading: true,
        user: null,
        token: null,
    });
    useEffect(() => {
        const checkAuth = () => __awaiter(void 0, void 0, void 0, function* () {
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
                const { data: { session }, error } = yield supabase.auth.getSession();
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
            }
            catch (error) {
                console.error('Error checking auth:', error);
                localStorage.removeItem('token');
                setAuthState({
                    isAuthenticated: false,
                    isLoading: false,
                    user: null,
                    token: null,
                });
            }
        });
        checkAuth();
        // Escuchar cambios en la autenticación de Supabase
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => __awaiter(void 0, void 0, void 0, function* () {
            if (event === 'SIGNED_OUT' || !session) {
                localStorage.removeItem('token');
                setAuthState({
                    isAuthenticated: false,
                    isLoading: false,
                    user: null,
                    token: null,
                });
            }
            else if (event === 'SIGNED_IN' && session) {
                const token = localStorage.getItem('token');
                setAuthState({
                    isAuthenticated: true,
                    isLoading: false,
                    user: session.user,
                    token: token,
                });
            }
        }));
        return () => subscription.unsubscribe();
    }, []);
    const logout = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            yield supabase.auth.signOut();
            localStorage.removeItem('token');
            localStorage.removeItem('email');
            localStorage.removeItem('userType');
            setAuthState({
                isAuthenticated: false,
                isLoading: false,
                user: null,
                token: null,
            });
        }
        catch (error) {
            console.error('Error during logout:', error);
        }
    });
    return Object.assign(Object.assign({}, authState), { logout });
};
