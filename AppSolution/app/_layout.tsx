import { Stack } from "expo-router";
import { AuthProvider } from "../providers/AuthProvider";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PropiedadProvider } from "../src/context/PropiedadContext";
import { ActionSheetProvider } from "@expo/react-native-action-sheet";
import { LanguageProvider } from "../contexts/LanguageContext";

export default function RootLayout() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <PropiedadProvider>
          <SafeAreaProvider>
            <ActionSheetProvider>
            <Stack
              screenOptions={{
                headerShown: false,
              }}
            >
              {/* 🔹 StartScreen / Splash inicial */}
              <Stack.Screen 
                name="index" 
                options={{ presentation: 'card' }} 
              />

              {/* 🔹 Tabs (pantalla principal) */}
              <Stack.Screen 
                name="(tabs)" 
                options={{ presentation: 'card' }} 
              />

              {/* 🔹 Pantalla de login / selección */}
              <Stack.Screen 
                name="auth/SelectionScreen" 
                options={{ presentation: 'card' }} 
              />

              {/* 🔹 HomeScreen (puede reemplazar Tabs si quieres) */}
              <Stack.Screen 
                name="screens/HomeScreen" 
                options={{ presentation: 'card' }} 
              />
            </Stack>
            </ActionSheetProvider>
          </SafeAreaProvider>
        </PropiedadProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
