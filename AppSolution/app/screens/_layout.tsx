// app/screens/_layout.tsx
import { Stack } from 'expo-router';
import { LanguageProvider } from '../../contexts/LanguageContext'; // ajusta la ruta si tu contexto está en otra carpeta
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";



export default function ScreensLayout() {
  return (
    <LanguageProvider>
      <Stack
        screenOptions={{
          headerShown: false, // Se aplica a todas las pantallas dentro de /screens
        }}
      >
        <Stack.Screen
          name="HomeScreen"
          options={{
            title: 'Nueva Incidencia',
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="DetallesIncidencia"
          options={{
            title: 'Detalles de Incidencia',
            presentation: 'card',
          }}
        />
        {/* Cualquier otra pantalla que agregues dentro de /screens heredará headerShown: false */}
      </Stack>
    </LanguageProvider>
  );
}

