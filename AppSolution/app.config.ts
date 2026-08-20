// Importa los tipos y funciones necesarias del sistema de configuración de Expo
import { ExpoConfig, ConfigContext } from "expo/config";

// Importa dotenv, una librería que permite cargar variables de entorno desde un archivo `.env`
import * as dotenv from "dotenv";

// Carga automáticamente las variables de entorno desde el archivo `.env` al ejecutar el proyecto
dotenv.config();

// Exporta una función que define y devuelve la configuración del proyecto Expo
export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    ...config, // Mantiene la configuración base de Expo

    // Define el "slug" del proyecto (nombre usado internamente por Expo)
    slug: "bimatro",

    // Propietario del proyecto en Expo/EAS
    owner: "embiii",

    // Nombre visible de la app en Expo Go y en el dispositivo
    name: "BIMATRO",

    // Propiedades extra que se pueden acceder desde el código (por ejemplo, en `Constants.expoConfig.extra`)
    extra: {
      ...config.extra, // Mantiene cualquier otra propiedad `extra` ya definida

      // Agrega las variables de entorno cargadas desde el archivo `.env`
      // Usar EXPO_PUBLIC_ para que estén disponibles en el cliente
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://appibackend.onrender.com',
      eas: {
        projectId: "6dd4eead-9653-4e45-94b6-371c2c6ccb12",
      },
    },
  };
};
