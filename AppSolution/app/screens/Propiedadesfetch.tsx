import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoadingScreen from './LoadingScreen';
import { usePropiedad } from '../../src/context/PropiedadContext';
import { API_BASE_URL } from '@/lib/config';

export default function PropiedadesFetch() {
  const { setPropiedades } = usePropiedad();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      console.log('[PropiedadesFetch] Iniciando carga de propiedades...');
      try {
        const token = await AsyncStorage.getItem('token');
        console.log('[PropiedadesFetch] Token obtenido:', token);

        if (!token) {
          console.log('[PropiedadesFetch] No hay token, redirigir al login');
          return;
        }

        const res = await fetch(`${API_BASE_URL}/get_user_properties`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const result = await res.json();
        console.log('[PropiedadesFetch] Resultado del fetch:', result);

        if (!result.properties || result.properties.length === 0) {
          console.log('[PropiedadesFetch] No hay propiedades disponibles');
          setPropiedades([]);
          return;
        }

        const propiedades = result.properties.map((p: any) => ({
          id: p.departamento_id,
          descripcion: p.descripcion,
          referenciaCatastral: p.referencia_catastral,
          direccion: p.finca_direccion,
          poblacion: p.finca_poblacion,
          provincia: p.finca_provincia,
          codigoPostal: p.finca_codigopostal,
        }));

        console.log('[PropiedadesFetch] Propiedades parseadas:', propiedades);
        setPropiedades(propiedades);
      } catch (err) {
        console.error('[PropiedadesFetch] Error:', err);
      } finally {
        setLoading(false);
        console.log('[PropiedadesFetch] Loading finalizado.');
      }
    };

    init();
  }, []);

  if (loading) return <LoadingScreen text="Cargando propiedades..." />;
  return null;
}

