import { Tabs, Redirect } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from "react-native";
import { API_BASE_URL } from '@/lib/config';


export default function TabLayout() {
  const { session, loading } = useAuth(); // token de backend
  const { t } = useLanguage();

  // Hook de notificaciones push
  const { expoPushToken, notification } = usePushNotifications();

  // Enviar token push al backend
  useEffect(() => {
        async function sendTokenToBackend() {
      // Obtener token del backend
      const backendToken = await AsyncStorage.getItem("token");
      if (!expoPushToken || !backendToken) return;

      try {
        await fetch(`${API_BASE_URL}/save-push-token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${backendToken}`,
          },
          body: JSON.stringify({
            expoPushToken: expoPushToken.data, // el token de Expo
            platform: Platform.OS,             // android o ios
          }),
        });
        console.log("[PushToken] Enviado al backend:", expoPushToken.data);
      } catch (error) {
        console.error("[PushToken] Error enviando token al backend:", error);
      }
    }

    sendTokenToBackend();
  }, [expoPushToken]); // ✅ solo depende de expoPushToken


  // Escuchar notificaciones recibidas en primer plano
  useEffect(() => {
    if (notification) {
      console.log('📩 Notificación recibida:', notification.request.content);
      // Aquí podrías mostrar un toast, actualizar estado o navegar a la incidencia
    }
  }, [notification]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/auth/cliente-login" />;
  }

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2196f3',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',
          height: 80,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName = 'help-circle-outline';
          if (route.name === 'SeleccionCategoria') {
            return (
              <View style={[styles.floatingButton, { borderColor: focused ? '#2196f3' : '#9ca3af' }]}>
                <MaterialCommunityIcons 
                  name="plus" 
                  size={32} 
                  color={focused ? '#2196f3' : '#9ca3af'} 
                />
              </View>
            );
          } else if (route.name === 'MisIncidencias') iconName = 'clipboard-text-outline';
          else if (route.name === 'Perfil') iconName = 'account-circle-outline';
          return <MaterialCommunityIcons name={iconName as any} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen
        name="MisIncidencias"
        options={{ title: t('nav.incidents'), headerShown: false }}
      />
      <Tabs.Screen
        name="SeleccionCategoria"
        options={{ title: t('screen.new_incident'), headerShown: false }}
      />
      <Tabs.Screen
        name="Perfil"
        options={{ title: t('nav.profile'), headerShown: false }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  floatingButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 0,
    borderColor: '#9ca3af',
  },
});

