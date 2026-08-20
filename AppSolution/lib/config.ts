// lib/config.ts
// Configuración centralizada de la aplicación

// URL base del backend API
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://appibackend.onrender.com';

// URL del WebSocket (convertir https:// a wss://)
export const WS_BASE_URL = API_BASE_URL.replace('https://', 'wss://').replace('http://', 'ws://');

// Configuración de Supabase
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Verificar que las variables críticas estén definidas en desarrollo
if (__DEV__) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('⚠️ Advertencia: Variables de entorno de Supabase no configuradas');
  }
}

