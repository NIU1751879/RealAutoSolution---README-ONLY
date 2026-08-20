import { View, Text, TouchableOpacity, ActivityIndicator, SafeAreaView, StyleSheet, Dimensions, Alert, Image } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '@/contexts/LanguageContext';

const screenWidth = Dimensions.get('window').width;

export default function PerfilScreen() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const { tipo } = useLocalSearchParams();
  const { t, language, setLanguage } = useLanguage();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/auth/cliente-login');
  };

  const irSeleccionPropiedad = () => {
    router.push('/screens/SeleccionPropiedad');
  };


  const handleLanguageChange = () => {
    Alert.alert(
      t('profile.language'),
      'Selecciona un idioma / Selecciona un idioma',
      [
        {
          text: 'Català',
          onPress: () => setLanguage('cat'),
        },
        {
          text: 'Español',
          onPress: () => setLanguage('esp'),
        },
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196f3" />
        <Text style={styles.loadingText}>{t('profile.loading')}</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>{t('profile.redirecting')}</Text>
        <ActivityIndicator color="#2196f3" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.logoWrapper} pointerEvents="none">
        <Image
          source={require('@/assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
          style={styles.logoImage}
        />
      </View>
      <View style={styles.funciones}>
        <TouchableOpacity style={styles.propertyCard} activeOpacity={0.7} onPress={irSeleccionPropiedad}>
          <View style={styles.propertyIconContainer}>
            <MaterialCommunityIcons name="home-city" size={48} color="#2196f3" />
          </View>
          <Text style={styles.propertyCardText} numberOfLines={2}>
            {t('profile.my_properties')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.languageCard} activeOpacity={0.7} onPress={handleLanguageChange}>
          <MaterialCommunityIcons name="translate" size={24} color="#2196f3" />
          <Text style={styles.languageCardText}>{t('profile.language')}</Text>
        </TouchableOpacity>

        <View style={styles.emailContainer}>
          <MaterialCommunityIcons name="email" size={16} color="#666" />
          <Text style={styles.emailText}>{session.user?.email}</Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.8}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>{t('profile.logout')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const MARGIN_HORIZONTAL = 24;

const styles = StyleSheet.create({
  loadingContainer: {
    flex:1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#2196f3',
    fontWeight: '600',
  },

  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: MARGIN_HORIZONTAL,
    paddingTop: 20,
    paddingBottom: 20,
  },

  logoWrapper: {
    position: 'absolute',
    top: 120,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },

  logoImage: {
    width: 260,
    height: 80,
    resizeMode: 'contain',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },

  fotoContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e1e8f7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    shadowColor: '#2196f3',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },

  infoUsuario: {
    flex: 1,
  },

  email: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    flexWrap: 'wrap',
    textAlign: 'center',
  },

  funciones: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 40,
  },

  propertyCard: {
    width: 200,
    height: 150,
    backgroundColor: '#fdfdfd',
    borderRadius: 22,
    marginBottom: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },

  propertyIconContainer: {
    backgroundColor: '#e8f0fe',
    borderRadius: 50,
    padding: 16,
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  propertyCardText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },

  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fdfdfd',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 22,
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },

  languageCardText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },

  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
    marginBottom: 5,
  },

  emailText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    textAlign: 'center',
  },

  logoutButton: {
    backgroundColor: '#f44336',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 5,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },

  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
