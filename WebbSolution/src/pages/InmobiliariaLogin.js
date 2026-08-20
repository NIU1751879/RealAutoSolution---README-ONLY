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
    const handleLogin = () => __awaiter(this, void 0, void 0, function* () {
        setErrorMessage('');
        if (!email.trim() || !password.trim()) {
            setErrorMessage('Por favor, introduce email y contraseña');
            return;
        }
        setLoading(true);
        try {
            const { error } = yield supabase.auth.signInWithPassword({ email, password });
            if (error)
                throw error;
            // Guardar email y token en localStorage para web
            localStorage.setItem('email', email);
            const response = yield fetch('https://appibackend.onrender.com/login-inmobiliaria', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const responseData = yield response.json();
            if (!response.ok) {
                let errorMessage = 'Error en la validación';
                if (response.status === 400) {
                    errorMessage = responseData.detail || 'Código de inmobiliaria no válido';
                }
                else if (response.status === 401) {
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
        }
        catch (error) {
            console.error('Error en el proceso:', error);
            let errorMsg = 'Ocurrió un error durante el proceso';
            if (error instanceof Error) {
                errorMsg = error.message;
            }
            setErrorMessage(errorMsg);
        }
        finally {
            setLoading(false);
        }
    });
    return (_jsx("div", { className: "safeArea", style: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '20px' }, children: _jsxs("div", { className: "loginCard", children: [_jsx("div", { className: "loginCircle loginCircleLarge", children: _jsx("img", { src: "/Logo-Cafur-Home%20%28logo%20rodo%20amb%20text%29.png", alt: "Logo", onError: (e) => { e.currentTarget.style.display = 'none'; } }) }), _jsx("h2", { className: "loginTitle", children: t('login.title') }), _jsx("p", { className: "loginSubtitle", children: t('login.subtitle') }), _jsxs("div", { className: "loginCenter", children: [_jsx("div", { className: "loginField", children: _jsxs("div", { className: "fieldGroup", children: [_jsx(EnvelopeIcon, { className: "fieldIcon" }), _jsx("input", { className: "fieldInput", type: "email", placeholder: t('login.email'), value: email, onChange: e => setEmail(e.target.value), autoComplete: "username", autoFocus: true })] }) }), _jsx("div", { className: "loginField", children: _jsxs("div", { className: "fieldGroup", children: [_jsx(LockClosedIcon, { className: "fieldIcon" }), _jsx("input", { className: "fieldInput", type: showPassword ? 'text' : 'password', placeholder: t('login.password'), value: password, onChange: e => setPassword(e.target.value), autoComplete: "current-password" }), _jsx("button", { type: "button", className: "fieldButton", onClick: () => setShowPassword(v => !v), "aria-label": showPassword ? 'Ocultar contrasenya' : 'Mostrar contrasenya', children: showPassword ? _jsx(EyeSlashIcon, {}) : _jsx(EyeIcon, {}) })] }) }), _jsx("button", { className: "primaryButton loginButton", onClick: handleLogin, disabled: loading, type: "button", children: loading ? 'Cargando...' : t('login.access') })] }), errorMessage && _jsx("p", { className: "errorText", style: { marginTop: 10 }, children: errorMessage }), _jsxs("button", { type: "button", className: "langSwitch layoutLangBtn", onClick: () => setLanguage(language === 'cat' ? 'esp' : 'cat'), "aria-label": "Canviar idioma / Cambiar idioma", title: language === 'cat' ? 'Canviar a ESP' : 'Cambiar a CAT', children: [_jsx(LanguageIcon, { className: "langIcon" }), _jsx("span", { className: "langText", children: language.toUpperCase() })] })] }) }));
}
