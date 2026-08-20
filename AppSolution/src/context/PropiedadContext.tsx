// context/PropiedadContext.tsx
import { createContext, useContext, useState, ReactNode } from 'react';

type Propiedad = {
  id: string;
  descripcion: string;
  referenciaCatastral: string;
  direccion: string;
  poblacion: string;
  provincia: string;
  codigoPostal: string;
};

type PropiedadContextType = {
  propiedadId?: string;
  setPropiedadId: (id: string) => void;
  propiedades: Propiedad[];
  setPropiedades: (props: Propiedad[]) => void;
};

const PropiedadContext = createContext<PropiedadContextType>({
  propiedadId: undefined,
  setPropiedadId: () => {},
  propiedades: [],
  setPropiedades: () => {},
});

export const PropiedadProvider = ({ children }: { children: ReactNode }) => {
  const [propiedadId, setPropiedadId] = useState<string>();
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);

  return (
    <PropiedadContext.Provider value={{ propiedadId, setPropiedadId, propiedades, setPropiedades }}>
      {children}
    </PropiedadContext.Provider>
  );
};

export const usePropiedad = () => useContext(PropiedadContext);
