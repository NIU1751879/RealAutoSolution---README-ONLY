// lib/api.ts
import { supabase } from './supabase';

// Devuelve el ID de una inmobiliaria por código
export const fetchInmobiliariaPorCodigo = async (codigo: string) => {
  const { data, error } = await supabase
    .from('inmobiliarias_registradas')
    .select('id')
    .eq('inmobiliaria_codigo', codigo.trim())
    .single();

  if (error) {
    console.error('Error consultando inmobiliaria:', error);
    return null;
  }

  return data;
};

export type Inmobiliaria = Awaited<ReturnType<typeof fetchInmobiliariaPorCodigo>>;

