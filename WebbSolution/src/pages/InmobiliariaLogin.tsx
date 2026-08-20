import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom'; // para navegación web
import { supabase } from '../lib/supabase';
import '../styles/InmobiliariaLogin.css';
import { useLanguage } from '../contexts/LanguageContext';
import { EnvelopeIcon, LockClosedIcon, LanguageIcon, EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';

export default function InmobiliariaLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    setErrorMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Por favor, introduce email y contraseña');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) throw error;

      // Guardar email y token en localStorage para web
      localStorage.setItem('email', email);

      const response = await fetch('https://appibackend.onrender.com/login-inmobiliaria', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const responseData = await response.json();

      if (!response.ok) {
        let errorMessage = 'Error en la validación';
        if (response.status === 400) {
          errorMessage = responseData.detail || 'Código de inmobiliaria no válido';
        } else if (response.status === 401) {
          errorMessage = responseData.detail || 'Cliente no encontrado';
        }
        throw new Error(errorMessage);
      }

      if (!responseData.token) {
        throw new Error('No se recibió token de autenticación');
      }

      localStorage.setItem('token', responseData.token);
      localStorage.setItem('userType', 'inmobiliaria');

      navigate('/PanelScreen', { replace: true });

    } catch (error) {
      console.error('Error en el proceso:', error);
      let errorMsg = 'Ocurrió un error durante el proceso';
      if (error instanceof Error) {
        errorMsg = error.message;
      }
      setErrorMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="safeArea" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '20px' }}>
      <div className="loginCard">
        <div className="loginCircle loginCircleLarge">
          <img src="/Logo-Cafur-Home%20%28logo%20rodo%20amb%20text%29.png" alt="Logo" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
        </div>
        <h2 className="loginTitle">{t('login.title')}</h2>
        <p className="loginSubtitle">{t('login.subtitle')}</p>

        <div className="loginCenter">
          <div className="loginField">
            <div className="fieldGroup">
              <EnvelopeIcon className="fieldIcon" />
              <input
                className="fieldInput"
                type="email"
                placeholder={t('login.email')}
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="username"
                autoFocus
              />
            </div>
          </div>

          <div className="loginField">
            <div className="fieldGroup">
              <LockClosedIcon className="fieldIcon" />
              <input
                className="fieldInput"
                type={showPassword ? 'text' : 'password'}
                placeholder={t('login.password')}
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="fieldButton"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Ocultar contrasenya' : 'Mostrar contrasenya'}
              >
                {showPassword ? <EyeSlashIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          <button
            className="primaryButton loginButton"
            onClick={handleLogin}
            disabled={loading}
            type="button"
          >
            {loading ? 'Cargando...' : t('login.access')}
          </button>
        </div>

        {errorMessage && <p className="errorText" style={{ marginTop: 10 }}>{errorMessage}</p>}

        <button
          type="button"
          className="langSwitch layoutLangBtn"
          onClick={() => setLanguage(language === 'cat' ? 'esp' : 'cat')}
          aria-label="Canviar idioma / Cambiar idioma"
          title={language === 'cat' ? 'Canviar a ESP' : 'Cambiar a CAT'}
        >
          <LanguageIcon className="langIcon" />
          <span className="langText">{language.toUpperCase()}</span>
        </button>
      </div>
    </div>
  );
}
