import { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '@/lib/config';
// import { useAuth } from '../providers/AuthProvider'; // ⬅️ Descomenta si usas un AuthProvider

export default function AgencyLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const router = useRouter();
  // const { setClienteValidado } = useAuth(); // ⬅️ Descomenta si usas un AuthProvider

  const handleLogin = async () => {
    setErrorMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Por favor, introduce email y contraseña');
      return;
    }

    setLoading(true);

    try {
      console.log('[LOGIN][INMO] Iniciando proceso', {
        emailLength: email.length,
        timestamp: Date.now(),
      });
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        console.warn('[LOGIN][INMO] Error auth Supabase', {
          code: error.name,
          message: error.message,
        });
        throw error;
      }

      await AsyncStorage.setItem('email', email);

      console.log('[LOGIN][INMO] Auth OK, validando en backend');
      const response = await fetch(`${API_BASE_URL}/login-inmobiliaria`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const responseData = await response.json();
      console.log('[LOGIN][INMO] Respuesta backend', {
        ok: response.ok,
        status: response.status,
        hasToken: Boolean(responseData?.token),
      });

      if (!response.ok) {
        let errorMessage = 'Error en la validación';
        if (response.status === 400) {
          errorMessage = responseData.detail || 'Código de inmobiliaria no válido';
        } else if (response.status === 401) {
          errorMessage = responseData.detail || 'Cliente no encontrado';
        }
        console.warn('[LOGIN][INMO] Backend no OK', { status: response.status, errorMessage });
        throw new Error(errorMessage);
      }

      if (!responseData.token) {
        console.warn('[LOGIN][INMO] Falta token en respuesta backend');
        throw new Error('No se recibió token de autenticación');
      }

      await AsyncStorage.setItem('token', responseData.token);
      console.log('[LOGIN][INMO] Token almacenado, redirigiendo');

      // setClienteValidado(true); // ⬅️ Descomenta si usas un AuthProvider
      router.replace('/screens/Panel');

    } catch (error) {
      console.error('[LOGIN][INMO] Error inesperado', { error });
      let errorMsg = 'Ocurrió un error durante el proceso';

      if (error instanceof Error) {
        errorMsg = error.message;
      }

      setErrorMessage(errorMsg);
    } finally {
      console.log('[LOGIN][INMO] Finalizando proceso');
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.card}>
          <TouchableOpacity onPress={() => router.push('/auth/SelectionScreen')}>
            <Text style={styles.backButton}>&larr; Volver</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Acceso Inmobiliarias</Text>

          <TextInput
            style={styles.input}
            placeholder="Correo electrónico"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Contraseña"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Iniciar Sesión</Text>
            )}
          </TouchableOpacity>

          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          <TouchableOpacity
            onPress={() => router.push('/auth/register?tipo=inmobiliaria')}
            style={styles.linkContainer}
          >
            <Text style={styles.linkText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  backButton: {
    color: '#3b82f6',
    fontSize: 16,
    marginBottom: 16,
    textDecorationLine: 'underline',
    alignSelf: 'flex-start',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#2c3e50',
    textAlign: 'center',
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#e0e6ed',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: '#f8fafc',
  },
  primaryButton: {
    backgroundColor: '#10b981',
    borderRadius: 8,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  linkContainer: {
    alignItems: 'center',
    marginTop: 16,
  },
  linkText: {
    color: '#3b82f6',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
});
