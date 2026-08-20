import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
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
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../providers/AuthProvider';
import { supabase } from '@/lib/supabase';
import { usePropiedad } from '../../src/context/PropiedadContext';
import { API_BASE_URL } from '@/lib/config';


export default function ClienteLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();
  const { setClienteValidado, setUserEmail } = useAuth();
  const { setPropiedades } = usePropiedad();
  
  // Código fijo para todas las inmobiliarias
  const codigo = 'INMOBILIARIA1';

  const handleSubmit = async () => {
    setErrorMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Por favor, introduce email y contraseña.');
      return;
    }

    setLoading(true);

    try {
      // Paso 1: autenticación Supabase
      const { error: authError, data } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setErrorMessage(authError.message);
        console.warn('[LOGIN] Error Supabase', authError);
        return;
      }

      // Guardar email en contexto
      setUserEmail(email);

      // Paso 2: Validación backend
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, codigo }),
      });

      const responseData = await response.json();

      if (!response.ok || !responseData.token) {
        setErrorMessage(responseData.detail || 'Error en la validación');
        return;
      }

      await AsyncStorage.setItem('token', responseData.token);
      setClienteValidado(true);
      
      // Cargar propiedades directamente
      try {
        const res = await fetch(`${API_BASE_URL}/get_user_properties`, {
          headers: { Authorization: `Bearer ${responseData.token}` },
        });

        const result = await res.json();
        console.log('[LOGIN] Propiedades cargadas:', result);

        if (result.properties && result.properties.length > 0) {
          const propiedadesData = result.properties.map((p: any) => ({
            id: p.departamento_id,
            descripcion: p.descripcion,
            referenciaCatastral: p.referencia_catastral,
            direccion: p.finca_direccion,
            poblacion: p.finca_poblacion,
            provincia: p.finca_provincia,
            codigoPostal: p.finca_codigopostal,
          }));

          setPropiedades(propiedadesData);
          // Navegar directamente a la pantalla de propiedades
          router.push('/screens/SeleccionPropiedad');
        } else {
          // Si no hay propiedades, ir a la pantalla de selección de todas formas
          setPropiedades([]);
          router.push('/screens/SeleccionPropiedad');
        }
      } catch (propError) {
        console.error('[LOGIN] Error cargando propiedades:', propError);
        // Aún así navegar, pero con propiedades vacías
        setPropiedades([]);
        router.push('/screens/SeleccionPropiedad');
      }
    } catch (error) {
      console.error('[LOGIN] Error inesperado', error);
      setErrorMessage(error instanceof Error ? error.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.header}>
            <Text style={styles.welcomeText}>Bienvenido</Text>
            <Text style={styles.subtitleText}>Inicia sesión para continuar</Text>
          </View>

          <View style={styles.card}>
            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              placeholderTextColor="#9ca3af"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Contraseña"
                placeholderTextColor="#9ca3af"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#888" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={handleSubmit} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Iniciar Sesión</Text>}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/auth/register')} style={styles.signUpContainer}>
              <Text style={styles.signUpText}>¿No tienes cuenta? Regístrate</Text>
            </TouchableOpacity>

            {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20 },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    paddingTop: 20,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 8,
  },
  subtitleText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  card: { 
    backgroundColor: 'white', 
    borderRadius: 20, 
    padding: 32, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  input: { 
    height: 56, 
    borderWidth: 2, 
    borderColor: '#e5e7eb', 
    borderRadius: 12, 
    paddingHorizontal: 20, 
    marginBottom: 20,
    fontSize: 16,
    backgroundColor: '#f9fafb',
  },
  passwordContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 2, 
    borderColor: '#e5e7eb', 
    borderRadius: 12, 
    paddingHorizontal: 20, 
    height: 56, 
    marginBottom: 20,
    backgroundColor: '#f9fafb',
  },
  passwordInput: { flex: 1, fontSize: 16 },
  primaryButton: { 
    backgroundColor: '#3b82f6', 
    borderRadius: 12, 
    height: 56, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginTop: 8,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  signUpContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  signUpText: { color: '#3b82f6', fontSize: 14, fontWeight: '500' },
  errorText: { color: '#dc2626', textAlign: 'center', marginTop: 16, fontSize: 14 },
});
