// providers/AuthProvider.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Session, User } from '@supabase/supabase-js';

type AuthContextType = {
  session: Session | null;
  loading: boolean;
  clienteValidado: boolean;
  setClienteValidado: React.Dispatch<React.SetStateAction<boolean>>;
  userEmail: string | null;
  setUserEmail: React.Dispatch<React.SetStateAction<string | null>>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  loading: true,
  clienteValidado: false,
  setClienteValidado: () => {},
  userEmail: null,
  setUserEmail: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [clienteValidado, setClienteValidado] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUserEmail(session?.user?.email ?? null);
      setLoading(false);
      console.log('[AUTH] getSession', { hasSession: Boolean(session), email: session?.user?.email });
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUserEmail(session?.user?.email ?? null);
        setLoading(false);
        console.log('[AUTH] onAuthStateChange', { event: _event, hasSession: Boolean(session), email: session?.user?.email });
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ session, loading, clienteValidado, setClienteValidado, userEmail, setUserEmail }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

export default AuthProvider;

