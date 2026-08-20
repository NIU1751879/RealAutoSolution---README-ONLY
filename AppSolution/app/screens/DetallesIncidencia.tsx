import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Image,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Video, ResizeMode } from 'expo-av';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { API_BASE_URL } from '@/lib/config';

interface IncidenciaDetalle {
  incidencia_id: string;
  titulo: string;
  descripcion: string;
  estado: string;
  fecha_creacion: string;
  actualizado_en: string;
  tipo: string;
  urgencia: string;
  archivos: { type: string; url: string }[];
}

interface Gestion {
  id: string;
  fecha: string;
  descripcion: string;
  actualizado_en?: string;
  visibility: string;
}

export default function DetallesIncidencia() {
  const [incidencia, setIncidencia] = useState<IncidenciaDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabIndex, setTabIndex] = useState(0);
  const [gestiones, setGestiones] = useState<Gestion[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { id } = useLocalSearchParams();

  const getTranslatedEstado = (estado: string) => {
    // Normalizar el estado: quitar espacios, convertir a minúsculas, reemplazar caracteres especiales
    const normalizedEstado = estado.toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[áàäâ]/g, 'a')
      .replace(/[éèëê]/g, 'e')
      .replace(/[íìïî]/g, 'i')
      .replace(/[óòöô]/g, 'o')
      .replace(/[úùüû]/g, 'u')
      .replace(/[ñ]/g, 'n')
      .replace(/[ç]/g, 'c')
      .replace(/[·]/g, '')
      .replace(/[^a-z0-9_]/g, '');
    
    // Intentar diferentes variaciones de la clave de traducción
    const possibleKeys = [
      `status.${normalizedEstado}`,
      `status.${estado.toLowerCase()}`,
      `status.${estado.toLowerCase().replace(/\s+/g, '_')}`,
      `status.${estado.toLowerCase().replace(/\s+/g, '')}`,
    ];
    
    for (const key of possibleKeys) {
      const translatedLabel = t(key);
      if (translatedLabel !== key) {
        return translatedLabel;
      }
    }
    
    // Si no hay traducción, usar el estado original con primera letra mayúscula
    return estado.charAt(0).toUpperCase() + estado.slice(1);
  };

  const fetchGestiones = async (incidenciaId: string, token: string) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/historial-gestiones/${incidenciaId}`,
        { method: 'GET', headers: { Authorization: `Bearer ${token}` } }
      );
      const result = await res.json();
      if (!res.ok) {
        console.error('❌ Error al obtener gestiones:', result.detail);
        return [];
      }
      // Filtrar solo las gestiones visibles para todos
      const gestiones = result.gestiones || [];
      return gestiones.filter((gestion: Gestion) => gestion.visibility === 'todos');
    } catch (err) {
      console.error('❌ Error de conexión al obtener gestiones:', err);
      return [];
    }
  };

  const fetchIncidencia = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      setToken(storedToken);
      if (!storedToken) {
        setError('No se encontró el token de autenticación');
        setLoading(false);
        return;
      }

      const res = await fetch(
        `${API_BASE_URL}/detalles-incidencia?id_incidencia=${id}`,
        { method: 'GET', headers: { Authorization: `Bearer ${storedToken}` } }
      );
      const result = await res.json();
      if (!res.ok) {
        setError(result.detail || 'Error al obtener los detalles de la incidencia');
        setLoading(false);
        return;
      }

      setIncidencia(result.incidencia);

      const fetchedGestiones = await fetchGestiones(id as string, storedToken);
      setGestiones(fetchedGestiones);
    } catch (err) {
      setError('Error de conexión al servidor');
      console.error('❌ Error al obtener los detalles:', err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const storedToken = await AsyncStorage.getItem('token');
      if (storedToken && id) {
        const fetchedGestiones = await fetchGestiones(id as string, storedToken);
        setGestiones(fetchedGestiones);
      }
    } catch (err) {
      console.error('❌ Error al refrescar gestiones:', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchIncidencia();
  }, [id]);

  if (loading)
    return <CafurLoadingScreen />;

  if (error)
    return (
      <View style={[styles.container, { paddingTop: 50 }]}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );

  if (!incidencia)
    return (
      <View style={[styles.container, { paddingTop: 50 }]}>
        <Text style={styles.errorText}>No se encontró la incidencia</Text>
      </View>
    );

  const videoArchivos = incidencia.archivos?.filter((a) => a.type?.startsWith('video')) || [];
  const imagenArchivos = incidencia.archivos?.filter((a) => a.type?.startsWith('image')) || [];

  const renderGestionItem = ({ item }: { item: Gestion }) => (
    <View style={styles.gestionItem}>
      <Text style={styles.gestionFecha}>
        {new Date(item.fecha).toLocaleString('es-ES', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </Text>
      <Text style={styles.gestionDescripcion}>{item.descripcion}</Text>
      {item.actualizado_en && (
        <Text style={styles.gestionActualizado}>
          Última actualización:{' '}
          {new Date(item.actualizado_en).toLocaleString('es-ES', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="white" translucent={false} />
      {/* Header unificado con navegación, estado y pestañas */}
      <View style={[styles.unifiedHeader, { paddingTop: insets.top }]}>
        {/* Parte superior: navegación y estado */}
        <View style={styles.headerTop}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#2196f3" />
          </TouchableOpacity>
          
          <View style={[styles.estadoBadge, { backgroundColor: getEstadoColor(incidencia.estado) }]}>
            <Text style={styles.estadoText}>{getTranslatedEstado(incidencia.estado)}</Text>
          </View>
        </View>

        {/* Título y fecha centrados */}
        <View style={styles.titleSection}>
          <Text style={styles.headerTitle}>{incidencia.titulo}</Text>
          <Text style={styles.creationDate}>
            {new Date(incidencia.fecha_creacion).toLocaleDateString('es-ES', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })} - {new Date(incidencia.fecha_creacion).toLocaleTimeString('es-ES', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>

        {/* Pestañas integradas en el header */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabButton, tabIndex === 0 && styles.tabButtonActive]}
            onPress={() => setTabIndex(0)}
          >
            <MaterialCommunityIcons 
              name="information-outline" 
              size={20} 
              color={tabIndex === 0 ? '#2196f3' : '#6b7280'} 
            />
            <Text style={[styles.tabText, tabIndex === 0 && styles.tabTextActive]}>
              {t('incidents.details')}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tabButton, tabIndex === 1 && styles.tabButtonActive]}
            onPress={() => setTabIndex(1)}
          >
            <MaterialCommunityIcons 
              name="clipboard-list-outline" 
              size={20} 
              color={tabIndex === 1 ? '#2196f3' : '#6b7280'} 
            />
            <Text style={[styles.tabText, tabIndex === 1 && styles.tabTextActive]}>
              {t('incidents.managements')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {tabIndex === 0 && (
        <ScrollView
          style={styles.detailsContainer}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {/* Descripción */}
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>{t('incidents.description')}</Text>
            <Text style={styles.infoValue}>{incidencia.descripcion}</Text>
          </View>

          {/* Tipo y Urgencia */}
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>{t('incidents.type')} {t('common.and')} {t('incidents.urgency')}</Text>
            <View style={styles.typeUrgencyContainer}>
              <View style={styles.typeContainer}>
                <Text style={styles.typeText}>{t(`type.${incidencia.tipo}`)}</Text>
              </View>
              <View style={[styles.urgencyBadge, { backgroundColor: getUrgencyColor(incidencia.urgencia) }]}>
                <Text style={styles.urgencyText}>
                  {incidencia.urgencia === 'baja' ? t('home.low') : 
                   incidencia.urgencia === 'media' ? t('home.medium') : 
                   t('home.high')}
                </Text>
              </View>
            </View>
          </View>

          {/* Archivos */}
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>
              {t('incidents.attachments')} {videoArchivos.length + imagenArchivos.length > 0 && `(${videoArchivos.length + imagenArchivos.length})`}
            </Text>
            
            {videoArchivos.length > 0 || imagenArchivos.length > 0 ? (
              <>
                {videoArchivos.length > 0 && (
                  <View style={styles.mediaSection}>
                    <Text style={styles.mediaTitle}>{t('incidents.videos')}</Text>
                    {videoArchivos.map((archivo, index) => (
                      <Video
                        key={index}
                        source={{ uri: archivo.url }}
                        style={styles.video}
                        useNativeControls
                        resizeMode={ResizeMode.CONTAIN}
                        shouldPlay={false}
                      />
                    ))}
                  </View>
                )}

                {imagenArchivos.length > 0 && (
                  <View style={styles.mediaSection}>
                    <Text style={styles.mediaTitle}>{t('incidents.images')}</Text>
                    <View style={styles.imageGallery}>
                      {imagenArchivos.map((archivo, index) => (
                        <Image
                          key={index}
                          source={{ uri: archivo.url }}
                          style={styles.image}
                          resizeMode="cover"
                        />
                      ))}
                    </View>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.noFilesContainer}>
                <MaterialCommunityIcons name="file-document-outline" size={48} color="#9ca3af" />
                <Text style={styles.noFilesText}>{t('incidents.no_files_provided')}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {tabIndex === 1 && (
        <View style={styles.gestionesContainer}>
          {gestiones.length === 0 ? (
            <Text style={styles.noGestionesText}>
              {t('incidents.no_managements')}
            </Text>
          ) : (
            <FlatList
              data={gestiones}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => renderGestionItem({ item })}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#2196f3']}
                  tintColor="#2196f3"
                />
              }
            />
          )}
        </View>
      )}

    </View>
  );
}


function getEstadoColor(estado: string): string {
  switch (estado.toLowerCase()) {
    case 'pendiente':
      return '#FFA500';
    case 'en progreso':
      return '#2196F3';
    case 'resuelta':
      return '#4CAF50';
    default:
      return '#9E9E9E';
  }
}

function getUrgencyColor(urgencia: string): string {
  switch (urgencia.toLowerCase()) {
    case 'baja':
      return '#10b981';
    case 'media':
      return '#f59e0b';
    case 'alta':
      return '#ef4444';
    default:
      return '#6b7280';
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f9ff' },
  unifiedHeader: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f0f8ff',
  },
  titleSection: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 6,
  },
  creationDate: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  estadoBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  estadoText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  tabButtonActive: {
    backgroundColor: '#f0f8ff',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
    marginLeft: 8,
  },
  tabTextActive: { 
    color: '#2196f3', 
  },
  detailsContainer: { flex: 1, paddingHorizontal: 16 },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  infoLabel: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#6b7280', 
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: { 
    fontSize: 16, 
    fontWeight: '500', 
    color: '#111827',
    lineHeight: 22,
  },
  typeUrgencyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  typeContainer: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  typeText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  urgencyBadge: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  urgencyText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  mediaSection: {
    marginTop: 16,
  },
  mediaTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  gestionesContainer: {
    flex: 1,
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    padding: 16,
  },
  gestionItem: { borderBottomColor: '#e5e7eb', borderBottomWidth: 1, paddingVertical: 12 },
  gestionFecha: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
  gestionDescripcion: { marginTop: 4, fontSize: 15, color: '#374151' },
  gestionActualizado: { marginTop: 6, fontSize: 13, color: '#6b7280', fontStyle: 'italic' },
  noGestionesText: { fontSize: 16, color: '#9ca3af', textAlign: 'center', marginTop: 24 },
  errorText: { fontSize: 18, fontWeight: '600', color: 'red', textAlign: 'center', marginTop: 60 },
  video: { width: '100%', height: 220, backgroundColor: '#000', borderRadius: 12, marginTop: 8 },
  imageGallery: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  image: { width: '48%', height: 150, borderRadius: 12, marginVertical: 6 },
  noFilesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  noFilesText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '500',
  },
});

// Componente de carga con logo de Cafur
function CafurLoadingScreen() {
  const opacityAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [opacityAnim]);

  return (
    <View style={cafurLoadingStyles.container}>
      <Animated.View style={[cafurLoadingStyles.logoContainer, { opacity: opacityAnim }]}>
        <Image 
          source={require('../../assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
          style={cafurLoadingStyles.logo}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

const cafurLoadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 300,
    height: 100,
  },
});

