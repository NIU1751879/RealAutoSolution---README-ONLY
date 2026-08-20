export type TipoCampoExtra = 'text' | 'boolean' | 'select' | 'number';

export interface CampoExtra {
  nombre: string;
  label: string;
  tipo: TipoCampoExtra;
  placeholder?: string;
  opciones?: string[];
  requerido?: boolean;
  validacion?: {
    min?: number;
    max?: number;
    pattern?: string;
    mensajeError?: string;
  };
}

export interface ConfiguracionTipo {
  nombre: string;
  color: string;
  camposExtra: CampoExtra[];
}

export interface CamposExtraState {
  [key: string]: {
    valor: string | boolean | number;
    error?: string;
  };
}

export interface AccionCamposExtra {
  type: 'SET_VALOR' | 'SET_ERROR' | 'RESET_CAMPOS';
  campo?: string;
  valor?: string | boolean | number;
  error?: string;
} 