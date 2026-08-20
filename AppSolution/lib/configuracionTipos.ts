import { ConfiguracionTipo } from './types/incidencias';

const CAMPOS_GENERALES = [
  {
    nombre: 'ubicacion_general',
    label: '¿Dónde ocurre?',
    tipo: 'select',
    opciones: ['Cocina', 'Baño', 'Dormitorio', 'Salón', 'Pasillo', 'Exterior', 'Otro'],
    requerido: true,
  },
  {
    nombre: 'desde_cuando',
    label: '¿Desde cuándo ocurre?',
    tipo: 'select',
    opciones: ['Hoy', '<1 semana', '1-4 semanas', '>1 mes'],
  },
  {
    nombre: 'frecuencia',
    label: '¿Con qué frecuencia ocurre?',
    tipo: 'select',
    opciones: ['Puntual', 'Recurrente', 'Constante'],
  },
  {
    nombre: 'uso_zona',
    label: '¿Impide usar la zona afectada?',
    tipo: 'boolean',
  },
  {
    nombre: 'dimension',
    label: 'Dimensión aproximada',
    tipo: 'select',
    opciones: ['Pequeña', 'Media', 'Grande'],
  },
  {
    nombre: 'acceso',
    label: 'Acceso a la zona',
    tipo: 'select',
    opciones: ['Fácil', 'Normal', 'Difícil'],
  },
];

export const CONFIGURACION_TIPOS: { [key: string]: ConfiguracionTipo } = {
  Electricidad: {
    nombre: 'Incidencia eléctrica',
    color: '#FF8C00',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'afecta_a',
        label: 'Afecta a',
        tipo: 'text',
        placeholder: 'Luces, enchufes, cuadro eléctrico...',
        requerido: true,
      },
      {
        nombre: 'riesgo_electrico',
        label: 'Riesgo eléctrico',
        tipo: 'select',
        opciones: ['Ninguno', 'Bajo', 'Medio', 'Alto'],
        requerido: true,
      },
      {
        nombre: 'fallo_intermitente',
        label: '¿Fallo intermitente?',
        tipo: 'boolean',
      },
    ],
  },

  Fontanería: {
    nombre: 'Incidencia de fontanería',
    color: '#03A9F4',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'tipo_fuga',
        label: 'Tipo de fuga',
        tipo: 'select',
        opciones: ['Agua fría', 'Agua caliente', 'Desagüe'],
        requerido: true,
      },
      {
        nombre: 'inundacion',
        label: '¿Hay inundación?',
        tipo: 'boolean',
      },
      {
        nombre: 'presion_baja',
        label: '¿Presión baja?',
        tipo: 'boolean',
      },
      {
        nombre: 'afecta_a',
        label: 'Afecta a',
        tipo: 'text',
        placeholder: 'Lavabo, WC, etc.',
        requerido: true,
      },
      {
        nombre: 'olor',
        label: '¿Hay olor?',
        tipo: 'boolean',
      },
    ],
  },

  Clima: {
    nombre: 'Aire acondicionado / Calefacción',
    color: '#00BCD4',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'tipo_equipo',
        label: 'Tipo de equipo',
        tipo: 'select',
        opciones: ['Split', 'Radiador', 'Bomba de calor', 'Otro'],
        requerido: true,
      },
      {
        nombre: 'sintoma',
        label: 'Síntoma',
        tipo: 'text',
        placeholder: 'No enfría, ruido, etc.',
        requerido: true,
      },
      {
        nombre: 'marca_modelo',
        label: 'Marca y modelo',
        tipo: 'text',
        placeholder: 'Ej: LG Dual Inverter',
      },
      {
        nombre: 'requiere_gas',
        label: '¿Requiere gas?',
        tipo: 'boolean',
      },
      {
        nombre: 'control_remoto_funciona',
        label: '¿Control remoto funciona?',
        tipo: 'boolean',
      },
    ],
  },

  Carpintería: {
    nombre: 'Incidencia de carpintería',
    color: '#A0522D',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'elemento_afectado',
        label: 'Elemento afectado',
        tipo: 'text',
        placeholder: 'Puerta, ventana...',
      },
      {
        nombre: 'tipo_problema',
        label: 'Tipo de problema',
        tipo: 'text',
        placeholder: 'No cierra, roto...',
      },
      {
        nombre: 'material',
        label: 'Material',
        tipo: 'text',
        placeholder: 'Madera, aluminio...',
      },
      {
        nombre: 'desgaste_por_uso',
        label: '¿Desgaste por uso?',
        tipo: 'boolean',
      },
    ],
  },

  Salubridad: {
    nombre: 'Salubridad',
    color: '#8BC34A',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'tipo',
        label: 'Tipo',
        tipo: 'text',
        placeholder: 'Humedades, moho, etc.',
      },
      {
        nombre: 'riesgo_salud',
        label: '¿Riesgo para la salud?',
        tipo: 'boolean',
      },
      {
        nombre: 'causa_aparente',
        label: 'Causa aparente',
        tipo: 'text',
        placeholder: 'Ej: fuga, ventilación...',
      },
    ],
  },

  Electrodomésticos: {
    nombre: 'Electrodomésticos',
    color: '#9C27B0',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'equipo',
        label: 'Equipo',
        tipo: 'text',
        placeholder: 'Nevera, lavadora...',
      },
      {
        nombre: 'marca_modelo',
        label: 'Marca y modelo',
        tipo: 'text',
        placeholder: 'Ej: Bosch Serie 6',
      },
      {
        nombre: 'sintoma',
        label: 'Síntoma',
        tipo: 'text',
        placeholder: 'No enciende, hace ruido...',
      },
      {
        nombre: 'fuente_energia',
        label: 'Fuente de energía',
        tipo: 'select',
        opciones: ['Eléctrico', 'Gas', 'Otro'],
      },
      {
        nombre: 'fecha_compra_aprox',
        label: 'Fecha de compra (aprox)',
        tipo: 'text',
        placeholder: 'Opcional',
      },
    ],
  },

  Cerrajería: {
    nombre: 'Cerrajería',
    color: '#607D8B',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'tipo',
        label: 'Tipo',
        tipo: 'select',
        opciones: ['Puerta', 'Buzón', 'Reja', 'Otro'],
      },
      {
        nombre: 'problema',
        label: 'Problema',
        tipo: 'text',
        placeholder: 'No abre, cerradura rota...',
      },
      {
        nombre: 'acceso_bloqueado',
        label: '¿Acceso bloqueado?',
        tipo: 'boolean',
      },
      {
        nombre: 'necesita_urgencia_real',
        label: '¿Es urgente?',
        tipo: 'boolean',
      },
    ],
  },

  Pintura: {
    nombre: 'Pintura',
    color: '#E91E63',
    camposExtra: [
      ...CAMPOS_GENERALES,
      {
        nombre: 'superficie',
        label: 'Superficie',
        tipo: 'select',
        opciones: ['Pared', 'Techo', 'Mueble', 'Otro'],
      },
      {
        nombre: 'problema',
        label: 'Problema',
        tipo: 'text',
        placeholder: 'Humedad, descascarado...',
      },
      {
        nombre: 'requiere_reparacion_previa',
        label: '¿Requiere reparación previa?',
        tipo: 'boolean',
      },
      {
        nombre: 'color_original',
        label: 'Color original',
        tipo: 'text',
        placeholder: 'Ej: blanco mate',
      },
      {
        nombre: 'zona_visible',
        label: '¿Está en zona visible?',
        tipo: 'boolean',
      },
    ],
  },

  default: {
    nombre: 'Incidencia general',
    color: '#999999',
    camposExtra: [...CAMPOS_GENERALES],
  },
};
