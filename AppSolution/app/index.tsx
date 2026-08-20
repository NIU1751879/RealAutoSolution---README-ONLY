import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Image, TextInput, TouchableOpacity, Text, ActivityIndicator, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '../contexts/LanguageContext';
import { usePropiedad } from '../src/context/PropiedadContext';
import { API_BASE_URL } from '@/lib/config';

export default function LoadingScreen() {
  const router = useRouter();
  const { session, loading, setClienteValidado, setUserEmail } = useAuth();
  const { setLanguage, t } = useLanguage();
  const { setPropiedades } = usePropiedad();

  const opacityAnim = useRef(new Animated.Value(0.3)).current;
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('cat');


  useEffect(() => {
    // Fade in / out constante solo si no se muestra el login
    if (!showLogin) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(opacityAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      // Cuando aparece el login, parar el parpadeo y poner opacidad fija
      opacityAnim.setValue(1);
    }

    // Mostrar login después de 2 segundos si no hay sesión
    if (!session) {
      const timeout = setTimeout(() => {
        setShowLogin(true);
      }, 2000);

      return () => clearTimeout(timeout);
    }
  }, [opacityAnim, session, showLogin]);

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
    
    if (message.includes('invalid login credentials')) {
      return t('auth.error_invalid_credentials');
    }
    if (message.includes('user not found') || message.includes('email not found')) {
      return t('auth.error_user_not_found');
    }
    if (message.includes('invalid password') || message.includes('wrong password')) {
      return t('auth.error_wrong_password');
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

  const handleSubmit = async () => {
    setErrorMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage(t('auth.error_email_required'));
      return;
    }

    setLoginLoading(true);

    try {
      // Paso 1: autenticación Supabase
      const { error: authError, data } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setErrorMessage(getSupabaseErrorMessage(authError));
        console.warn('[LOGIN] Error Supabase', authError);
        return;
      }

      // Guardar email en contexto
      setUserEmail(email);

      // Paso 2: Validación backend
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, codigo: 'INMOBILIARIA1' }),
      });

      let responseData;
      try {
        responseData = await response.json();
      } catch (parseError) {
        console.error('[LOGIN] Error parsing JSON:', parseError);
        setErrorMessage(t('auth.error_connection'));
        return;
      }

      if (!response.ok || !responseData.token) {
        // Manejar error específico de cliente no encontrado
        if (response.status === 404 || responseData.detail?.includes('cliente')) {
          setErrorMessage(t('auth.error_client_not_found'));
        } else {
          setErrorMessage(responseData.detail || t('auth.error_backend_validation'));
        }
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
      setErrorMessage(error instanceof Error ? error.message : t('auth.error_unexpected'));
    } finally {
      setLoginLoading(false);
    }
  };

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {showLogin ? (
            <>
              <View style={styles.loginSection}>
                <Text style={styles.title}>{t('auth.login_title')}</Text>
                <Text style={styles.subtitle}>{t('auth.login_subtitle')}</Text>
                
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
                  style={[styles.loginButton, loginLoading && styles.loginButtonDisabled]}
                  onPress={handleSubmit}
                  disabled={loginLoading}
                >
                  {loginLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.loginButtonText}>{t('auth.login_button')}</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.registerButton}
                  onPress={() => router.push('/auth/register')}
                >
                  <Text style={styles.registerButtonText}>{t('auth.register_link')}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={toggleLanguage} style={styles.languageButton}>
                  <Ionicons name="language-outline" size={24} color="#2196f3" />
                  <Text style={styles.languageText}>{currentLanguage === 'cat' ? 'CAT' : 'ESP'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.logoSection}>
                <Animated.View style={[styles.logoContainer, { opacity: opacityAnim }]}>
                  <Image 
                    source={require('../assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                </Animated.View>
              </View>
            </>
          ) : (
            <View style={styles.logoSection}>
              <Animated.View style={[styles.logoContainer, { opacity: opacityAnim }]}>
                <Image 
                  source={require('../assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </Animated.View>
            </View>
          )}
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
    justifyContent: 'center',
    flex: 1,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { 
    width: 200,
    height: 60,
  },
  loginSection: {
    paddingHorizontal: 20,
    maxWidth: 320,
    alignSelf: 'center',
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 150,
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
  loginButton: {
    backgroundColor: '#2196f3',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  loginButtonDisabled: {
    backgroundColor: '#ccc',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    alignItems: 'center',
    marginTop: 15,
    paddingVertical: 8,
  },
  registerButtonText: {
    color: '#2196f3',
    fontSize: 14,
    fontWeight: '500',
  },
});
