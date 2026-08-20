import { useReducer, useCallback } from 'react';
import { CampoExtra, CamposExtraState, AccionCamposExtra } from '@/lib/types/incidencias';

const initialState: CamposExtraState = {};

function camposExtraReducer(state: CamposExtraState, action: AccionCamposExtra): CamposExtraState {
  switch (action.type) {
    case 'SET_VALOR':
      if (!action.campo) return state;
      return {
        ...state,
        [action.campo]: {
          ...state[action.campo],
          valor: action.valor!,
          error: undefined,
        },
      };
    case 'SET_ERROR':
      if (!action.campo) return state;
      return {
        ...state,
        [action.campo]: {
          ...state[action.campo],
          error: action.error,
        },
      };
    case 'RESET_CAMPOS':
      return initialState;
    default:
      return state;
  }
}

export function useCamposExtra(campos: CampoExtra[]) {
  const [state, dispatch] = useReducer(camposExtraReducer, initialState);

  const validarCampo = useCallback((campo: CampoExtra, valor: string | boolean | number) => {
    if (campo.requerido && !valor) {
      return 'Este campo es requerido';
    }

    if (campo.validacion) {
      const { min, max, pattern } = campo.validacion;

      if (typeof valor === 'number') {
        if (min !== undefined && valor < min) {
          return `El valor mínimo es ${min}`;
        }
        if (max !== undefined && valor > max) {
          return `El valor máximo es ${max}`;
        }
      }

      if (typeof valor === 'string' && pattern) {
        const regex = new RegExp(pattern);
        if (!regex.test(valor)) {
          return campo.validacion.mensajeError || 'Formato inválido';
        }
      }
    }

    return undefined;
  }, []);

  const setValor = useCallback((campo: CampoExtra, valor: string | boolean | number) => {
    const error = validarCampo(campo, valor);
    if (error) {
      dispatch({ type: 'SET_ERROR', campo: campo.nombre, error });
    } else {
      dispatch({ type: 'SET_VALOR', campo: campo.nombre, valor });
    }
  }, [validarCampo]);

  const validarTodos = useCallback(() => {
    let hayErrores = false;
    campos.forEach(campo => {
      const valor = state[campo.nombre]?.valor;
      const error = validarCampo(campo, valor);
      if (error) {
        dispatch({ type: 'SET_ERROR', campo: campo.nombre, error });
        hayErrores = true;
      }
    });
    return !hayErrores;
  }, [campos, state, validarCampo]);

  const resetCampos = useCallback(() => {
    dispatch({ type: 'RESET_CAMPOS' });
  }, []);

  return {
    camposExtra: state,
    setValor,
    validarTodos,
    resetCampos,
  };
} 