import { View, FlatList, TouchableOpacity, Text, StyleSheet, Dimensions, Image } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePropiedad } from '../../src/context/PropiedadContext';
import { useLanguage } from '../../contexts/LanguageContext';

const { width, height } = Dimensions.get('window');

export default function SeleccionPropiedades() {
  const router = useRouter();
  const { propiedades, setPropiedadId } = usePropiedad();
  const { t } = useLanguage();

  console.log('[SeleccionPropiedades] Propiedades desde contexto:', propiedades);

  const handleSeleccion = (id: string) => {
    setPropiedadId(id);
    router.replace('/(tabs)/MisIncidencias');
  };

  const renderItem = ({ item }: any) => (
    <TouchableOpacity style={styles.propertyCard} onPress={() => handleSeleccion(item.id)}>
      <View style={styles.cardHeader}>
        <MaterialCommunityIcons name="home-variant" size={28} color="#1e90ff" />
        <View style={styles.propertyInfo}>
          <Text style={styles.address}>{item.direccion}</Text>
          <View style={styles.locationRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={14} color="#6b7280" />
            <Text style={styles.location}>{item.poblacion} - {item.provincia}</Text>
          </View>
          <Text style={styles.postalCode}>{item.codigoPostal}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  // Si hay solo una propiedad, centramos la tarjeta
  const contentContainerStyle =
    propiedades.length === 1
      ? { flexGrow: 1, justifyContent: 'center' as const, alignItems: 'center' as const, paddingHorizontal: 20 }
      : { padding: 20, paddingTop: 5, paddingBottom: 40 };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Título de la lista */}
      <View style={styles.titleContainer}>
        <MaterialCommunityIcons name="home-city" size={28} color="#1e90ff" style={styles.titleIcon} />
        <Text style={styles.titleText}>{t('properties.list_title')}</Text>
      </View>
      
      {/* Texto informativo */}
      <View style={styles.infoContainer}>
        <Text style={styles.welcomeText}>{t('properties.welcome')}</Text>
      </View>

      {propiedades.length === 0 && (
        <View style={styles.noPropiedadesContainer}>
          <MaterialCommunityIcons name="home-off" size={48} color="#9ca3af" />
          <Text style={styles.predeterminado}>{t('profile.no_properties')}</Text>
        </View>
      )}
      
      <FlatList
        data={propiedades}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
      />
      
      {/* Logo de Cafur abajo de todo */}
      <View style={styles.logoSection}>
        <Image 
          source={require('../../assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  propertyCard: {
    width: width - 40,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  propertyInfo: {
    flex: 1,
    marginLeft: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  address: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
    lineHeight: 22,
  },
  location: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 6,
    fontWeight: '400',
  },
  postalCode: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '400',
    marginTop: 2,
  },
  noPropiedadesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  predeterminado: {
    fontSize: 18,
    color: '#ff4d4f',
    textAlign: 'center',
    fontWeight: '600',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#f8f9fa',
  },
  logo: {
    width: 200,
    height: 60,
  },
  titleContainer: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 5,
    backgroundColor: '#f8f9fa',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleIcon: {
    marginRight: 8,
  },
  titleText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
    textAlign: 'center',
  },
  infoContainer: {
    paddingHorizontal: 32,
    paddingTop: 10,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
  },
  logoSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
    paddingBottom: 60,
  },
  welcomeText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 20,
    fontStyle: 'italic',
  },
});

