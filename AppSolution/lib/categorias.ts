// Configuración de categorías con iconos personalizados
export interface Categoria {
  nombre: string;
  icono: string;
  color: string;
}

export const categorias: Categoria[] = [
  { 
    nombre: 'Electricidad', 
    icono: 'flash', 
    color: '#f59e0b' // Amarillo/naranja para electricidad
  },
  { 
    nombre: 'Fontanería', 
    icono: 'pipe-leak', 
    color: '#3b82f6' // Azul para agua
  },
  { 
    nombre: 'Clima', 
    icono: 'air-conditioner', 
    color: '#10b981' // Verde para clima/aire
  },
  { 
    nombre: 'Carpintería', 
    icono: 'hammer', 
    color: '#8b5cf6' // Púrpura para carpintería
  },
  { 
    nombre: 'Cerrajería', 
    icono: 'lock', 
    color: '#6b7280' // Gris para cerrajería
  },
  { 
    nombre: 'Otros', 
    icono: 'dots-horizontal', 
    color: '#ef4444' // Rojo para otros
  },
];

// Función helper para obtener una categoría por nombre
export const getCategoriaByName = (nombre: string): Categoria | undefined => {
  return categorias.find(cat => cat.nombre === nombre);
};
