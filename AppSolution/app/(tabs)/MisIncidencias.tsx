import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  SafeAreaView,
  Platform,
  ActionSheetIOS,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useFocusEffect } from 'expo-router';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; // ✅ añadido
import { usePropiedad } from '../../src/context/PropiedadContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { API_BASE_URL } from '@/lib/config';


interface Incidencia {
  incidencia_id: string;
  property_id: string;
  titulo: string;
  descripcion: string;
  tipo: string;
  urgencia: string;
  estado: string;
  fecha_creacion: string;
  actualizado_en: string;
  archivos: any;
}

export default function MisIncidencias() {
  const insets = useSafeAreaInsets(); // ✅ obtiene márgenes seguros del dispositivo
  const { t } = useLanguage();

  const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
  const [filteredIncidencias, setFilteredIncidencias] = useState<Incidencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const { propiedadId } = usePropiedad();

  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      const checkInterruptedUpload = async () => {
        try {
          const isUploading = await AsyncStorage.getItem('is_uploading');
          if (isUploading === 'true') {
            Alert.alert(
              t('common.warning') || "Atención",
              t('message.upload_interrupted') || "Detectamos que el último envío se interrumpió inesperadamente. Por favor, verifica si la incidencia aparece en la lista.",
              [
                { 
                  text: t('common.ok') || "Entendido", 
                  onPress: async () => await AsyncStorage.removeItem('is_uploading') 
                }
              ]
            );
          }
        } catch (e) {
          console.error("Error checking upload flag", e);
        }
      };
      checkInterruptedUpload();
    }, [])
  );

  // Colores automáticos para los estados
  const colores = ['#e67e22', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#e74c3c'];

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

  // Genera estados dinámicos según incidencias
  const estadosDinamicos = [
    { label: t('common.all'), value: '' },
    ...Array.from(new Set(incidencias.map(i => i.estado)))
      .map(e => {
        const displayLabel = getTranslatedEstado(e);
        return { label: displayLabel, value: e.toLowerCase() };
      }),
  ];

  const fetchData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const token = await AsyncStorage.getItem('token');
      if (!token || !propiedadId) return;

      const res = await fetch(`${API_BASE_URL}/property-incidents/${propiedadId}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });

      const result = await res.json();
      if (!res.ok) {
        Alert.alert(t('common.error'), result.detail || t('incidents.loading'));
        return;
      }

      setIncidencias(result.incidents || []);
      setFilteredIncidencias(result.incidents || []);
    } catch (error) {
      Alert.alert(t('message.network_error'), t('home.network_error'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Función para refresh silencioso (sin efectos visuales)
  const silentRefresh = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token || !propiedadId) return;

      const res = await fetch(`${API_BASE_URL}/property-incidents/${propiedadId}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });

      const result = await res.json();
      if (!res.ok) {
        console.log('Error en refresh silencioso:', result.detail);
        return;
      }

      setIncidencias(result.incidents || []);
      setFilteredIncidencias(result.incidents || []);
    } catch (error) {
      console.log('Error de conexión en refresh silencioso:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, [propiedadId]);

  // Recarga automática cada 30 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      if (propiedadId) {
        silentRefresh(); // Refresh completamente silencioso
      }
    }, 30000); // 30 segundos

    return () => clearInterval(interval);
  }, [propiedadId]);

  const onRefresh = () => {
    fetchData(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      if (!/^[0-9a-fA-F-]{36}$/.test(id)) {
        Alert.alert(t('common.error'), t('common.error'));
        return;
      }

      const res = await fetch(`${API_BASE_URL}/eliminar-incidencias?incidencia_id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        Alert.alert(t('common.error'), err.detail || t('button.delete'));
        return;
      }

      setIncidencias(prev => prev.filter(i => i.incidencia_id !== id));
      setFilteredIncidencias(prev => prev.filter(i => i.incidencia_id !== id));
      Alert.alert(t('button.delete'), t('button.delete'));
    } catch (e) {
      Alert.alert(t('common.error'), t('common.error'));
    }
  };

  const handleLongPress = (item: Incidencia) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: item.titulo,
          options: [t('button.delete'), t('common.cancel')],
          cancelButtonIndex: 1,
          destructiveButtonIndex: 0,
        },
        (buttonIndex) => { if (buttonIndex === 0) handleDelete(item.incidencia_id); }
      );
    } else {
      Alert.alert(item.titulo, undefined, [
        { text: t('button.delete'), style: 'destructive', onPress: () => handleDelete(item.incidencia_id) },
        { text: t('common.cancel'), style: 'cancel' },
      ], { cancelable: true });
    }
  };

  useEffect(() => {
    const filtered = incidencias.filter(i => {
      const matchesTitle = i.titulo.toLowerCase().includes(searchText.toLowerCase());
      const matchesEstado = estadoFilter ? i.estado.toLowerCase() === estadoFilter.toLowerCase() : true;
      return matchesTitle && matchesEstado;
    });
    setFilteredIncidencias(filtered);
  }, [searchText, estadoFilter, incidencias]);

  const getEstadoDotStyle = (estado: string) => {
    const index = Array.from(new Set(incidencias.map(i => i.estado.toLowerCase())))
                       .indexOf(estado.toLowerCase());
    return { backgroundColor: colores[index % colores.length] || '#bdc3c7' };
  };

  const renderItem = ({ item }: { item: Incidencia }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => router.push({ pathname: '/screens/DetallesIncidencia', params: { id: item.incidencia_id, fromTab: 'MisIncidencias' } })}
      onLongPress={() => handleLongPress(item)}
      delayLongPress={300}
    >
      <View style={styles.headerItem}>
        <Text style={styles.titulo}>{item.titulo}</Text>
        <View style={styles.estadoContainer}>
          <View style={[styles.estadoDot, getEstadoDotStyle(item.estado)]} />
          <Text style={styles.estadoTexto}>{getTranslatedEstado(item.estado)}</Text>
        </View>
      </View>
      <Text style={styles.descripcion}>{item.descripcion}</Text>
      <Text style={styles.fecha}>{new Date(item.fecha_creacion).toLocaleDateString()}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safeContainer, { paddingTop: insets.top }]}> 
      {/* 👆 paddingTop dinámico según el notch o dispositivo */}
      <View style={styles.container}>
        <Text style={styles.header}>{t('incidents.my_incidents')}</Text>

        <TextInput
          style={styles.searchInput}
          placeholder={t('button.search')}
          placeholderTextColor="#aaa"
          value={searchText}
          onChangeText={setSearchText}
        />

        <View style={styles.dropdownWrapper}>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setMenuVisible(!menuVisible)}
            activeOpacity={0.8}
          >
            <Text style={styles.dropdownText}>
              {estadoFilter ? getTranslatedEstado(estadoFilter) : t('common.all')}
            </Text>
            <MaterialIcons name={menuVisible ? 'arrow-drop-up' : 'arrow-drop-down'} size={24} color="#555" />
          </TouchableOpacity>

          {menuVisible && (
            <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={styles.dropdownMenu}>
              {estadosDinamicos.map(op => (
                <TouchableOpacity
                  key={op.value}
                  style={[styles.dropdownItem, estadoFilter === op.value && styles.dropdownItemSelected]}
                  onPress={() => { setEstadoFilter(op.value); setMenuVisible(false); }}
                >
                  <Text style={[styles.dropdownItemText, estadoFilter === op.value && styles.dropdownItemTextSelected]}>
                    {op.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </Animated.View>
          )}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2196f3" />
        ) : (
          <FlatList
            data={filteredIncidencias}
            keyExtractor={item => item.incidencia_id}
            renderItem={renderItem}
            contentContainerStyle={[styles.lista, { paddingBottom: insets.bottom + 20 }]} // 👈 margen inferior dinámico también
            ListEmptyComponent={<Text style={styles.vacio}>{t('incidents.no_incidents')}</Text>}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#2196f3']} // Android
                tintColor="#2196f3" // iOS
                title={t('common.pull_to_refresh')} // iOS
                titleColor="#666" // iOS
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: '#fff' },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  header: { fontSize: 26, fontWeight: 'bold', marginBottom: 16, textAlign: 'center', color: '#333' },
  searchInput: { backgroundColor: '#f1f1f1', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 16, marginBottom: 12, fontSize: 14, color: '#333' },
  dropdownWrapper: { marginBottom: 18, borderRadius: 12, backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 5, elevation: 3 },
  dropdownButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12 },
  dropdownText: { fontSize: 14, color: '#333' },
  dropdownMenu: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 6, marginTop: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 4 },
  dropdownItem: { paddingVertical: 10, paddingHorizontal: 16 },
  dropdownItemText: { fontSize: 14, color: '#333' },
  dropdownItemSelected: { backgroundColor: '#e0f0ff', borderRadius: 8 },
  dropdownItemTextSelected: { color: '#007aff', fontWeight: 'bold' },
  lista: { paddingBottom: 20 },
  item: { backgroundColor: '#ffffff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 2 },
  headerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  titulo: { fontSize: 18, fontWeight: '600', color: '#222', flex: 1, marginRight: 12 },
  estadoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  estadoDot: { width: 10, height: 10, borderRadius: 5 },
  estadoTexto: { fontSize: 13, fontWeight: '500', color: '#555' },
  descripcion: { fontSize: 14, color: '#555', marginTop: 4, marginBottom: 8 },
  fecha: { fontSize: 12, color: '#999', textAlign: 'right' },
  vacio: { fontSize: 16, color: '#888', textAlign: 'center', marginTop: 60 },
});
