import { View, TextInput, Button, Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Image, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../providers/AuthProvider';
import { usePropiedad } from '../../src/context/PropiedadContext';
import { API_BASE_URL } from '@/lib/config';

export default function RegisterScreen() {
  const router = useRouter();
  const { tipo } = useLocalSearchParams();  // <-- obtienes el parámetro 'tipo' de la URL
  const { setLanguage, t } = useLanguage();
  const { setClienteValidado, setUserEmail } = useAuth();
  const { setPropiedades } = usePropiedad();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('cat');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('language');
      if (savedLanguage) {
        setCurrentLanguage(savedLanguage);
        setLanguage(savedLanguage);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const toggleLanguage = async () => {
    const newLanguage = currentLanguage === 'cat' ? 'esp' : 'cat';
    setCurrentLanguage(newLanguage);
    setLanguage(newLanguage);
    try {
      await AsyncStorage.setItem('language', newLanguage);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const getSupabaseErrorMessage = (error: any) => {
    const message = error.message?.toLowerCase() || '';
    
    if (message.includes('user already registered') || message.includes('email already exists')) {
      return t('auth.error_invalid_email');
    }
    if (message.includes('invalid email')) {
      return t('auth.error_invalid_email');
    }
    if (message.includes('password too short')) {
      return t('auth.error_password_length');
    }
    if (message.includes('email not confirmed')) {
      return t('auth.error_email_not_confirmed');
    }
    if (message.includes('too many requests') || message.includes('rate limit')) {
      return t('auth.error_too_many_requests');
    }
    if (message.includes('network') || message.includes('connection')) {
      return t('auth.error_network');
    }
    
    // Si no coincide con ningún patrón específico, devolver el mensaje original
    return error.message || t('auth.error_unexpected');
  };

  const handleRegister = async () => {
    setErrorMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage(t('auth.error_email_required'));
      return;
    }

    if (password.length < 6) {
      setErrorMessage(t('auth.error_password_length'));
      return;
    }

    setLoading(true);

    try {
      // Paso 1: Validación con backend (registro) - PRIMERO
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email, 
          password,
          codigo: 'INMOBILIARIA1' 
        }),
      });

      let responseData;
      try {
        responseData = await response.json();
      } catch (parseError) {
        console.error('[REGISTER] Error parsing JSON:', parseError);
        setErrorMessage(t('auth.error_connection'));
        return;
      }

      if (!response.ok || !responseData.token) {
        // Manejar error específico de cliente no encontrado
        if (response.status === 404 || responseData.detail?.includes('cliente')) {
          setErrorMessage(t('auth.error_client_not_found'));
        } else {
          setErrorMessage(responseData.detail || t('auth.error_register_backend'));
        }
        return;
      }

      // Paso 2: Solo si el backend es exitoso, crear cuenta en Supabase
      const { error: signUpError, data } = await supabase.auth.signUp({ email, password });
      if (signUpError) {
        setErrorMessage(getSupabaseErrorMessage(signUpError));
        return;
      }

      // Guardar email en contexto
      setUserEmail(email);

      await AsyncStorage.setItem('token', responseData.token);
      setClienteValidado(true);
      
      // Cargar propiedades directamente
      try {
        const res = await fetch(`${API_BASE_URL}/get_user_properties`, {
          headers: { Authorization: `Bearer ${responseData.token}` },
        });

        const result = await res.json();
        console.log('[REGISTER] Propiedades cargadas:', result);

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
        console.error('[REGISTER] Error cargando propiedades:', propError);
        // Aún así navegar, pero con propiedades vacías
        setPropiedades([]);
        router.push('/screens/SeleccionPropiedad');
      }
    } catch (error) {
      console.error('[REGISTER] Error inesperado', error);
      setErrorMessage(error instanceof Error ? error.message : t('auth.error_unexpected'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoToLogin = () => {
    router.back(); // Volver al login
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#2196f3" />
          </TouchableOpacity>
          
          <View style={styles.registerSection}>
            <Text style={styles.title}>{t('auth.register_title')}</Text>
            <Text style={styles.subtitle}>{t('auth.register_subtitle')}</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>{t('auth.email')}</Text>
              <View style={styles.inputWithIcon}>
                <Ionicons name="mail-outline" size={18} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={t('auth.email')}
                  placeholderTextColor="#999"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>{t('auth.password')}</Text>
              <View style={styles.inputWithIcon}>
                <Ionicons name="lock-closed-outline" size={18} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.passwordInput}
                  placeholder={t('auth.password')}
                  placeholderTextColor="#999"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={18}
                    color="#666"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.registerButton, loading && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.registerButtonText}>{t('auth.register_button')}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleGoToLogin}
            >
              <Text style={styles.loginButtonText}>{t('auth.login_link')}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={toggleLanguage} style={styles.languageButton}>
              <Ionicons name="language-outline" size={24} color="#2196f3" />
              <Text style={styles.languageText}>{currentLanguage === 'cat' ? 'CAT' : 'ESP'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.logoSection}>
            <Image 
              source={require('../../assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff'
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingVertical: 20,
  },
  logoSection: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  logo: { 
    width: 200,
    height: 60,
  },
  registerSection: {
    paddingHorizontal: 20,
    maxWidth: 320,
    alignSelf: 'center',
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 150,
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 1,
    padding: 8,
  },
  languageButton: {
    alignSelf: 'center',
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  languageText: {
    marginLeft: 4,
    fontSize: 10,
    fontWeight: '400',
    color: '#666',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  inputIcon: {
    paddingLeft: 12,
    paddingRight: 8,
  },
  input: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
    fontSize: 14,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
    fontSize: 14,
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 15,
  },
  registerButton: {
    backgroundColor: '#2196f3',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  registerButtonDisabled: {
    backgroundColor: '#ccc',
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loginButton: {
    alignItems: 'center',
    marginTop: 15,
    paddingVertical: 8,
  },
  loginButtonText: {
    color: '#2196f3',
    fontSize: 14,
    fontWeight: '500',
  },
});
