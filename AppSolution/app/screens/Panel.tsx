import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { API_BASE_URL } from '@/lib/config';

interface Incidencia {
  id: number;
  titulo: string;
  estado: string;
  fecha_creacion: string;
}

const windowHeight = Dimensions.get('window').height;

const estadosDisponibles = ['Todas', 'Pendiente', 'En proceso', 'Resuelto'];

export default function PanelScreen() {
  const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState('Todas');
  const [busqueda, setBusqueda] = useState('');
  const router = useRouter();

  useEffect(() => {
    const fetchIncidencias = async () => {
      setLoading(true);
      try {
        const token = await AsyncStorage.getItem('token');
        const email = await AsyncStorage.getItem('email');
        if (!email) {
          router.replace('/');
          return;
        }
        const response = await fetch(`${API_BASE_URL}/obtener_incidencias`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) {
          const err = await response.json();
          console.error('Error backend:', err.detail || err);
          setIncidencias([]);
          return;
        }
        const data = await response.json();
        setIncidencias(data);
      } catch (error) {
        console.error('Error al obtener incidencias:', error);
        setIncidencias([]);
      } finally {
        setLoading(false);
      }
    };
    fetchIncidencias();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    await AsyncStorage.removeItem('email');
    router.replace('/auth/SelectionScreen');
  };

  const verDetalle = (id: number) => {
    router.push({
      pathname: '/screens/DetallesIncidencia',
      params: { id: id.toString(), fromTab: 'MisIncidencias' },
    });
  };

  const estadoEstilo = (estado: string) => {
    switch (estado.toLowerCase()) {
      case 'pendiente':
        return { backgroundColor: '#f87171' };
      case 'en proceso':
        return { backgroundColor: '#fbbf24' };
      case 'resuelto':
        return { backgroundColor: '#34d399' };
      default:
        return { backgroundColor: '#9ca3af' };
    }
  };

  // Filtrar por estado y búsqueda en título (insensible a mayúsculas)
  const incidenciasFiltradas = useMemo(() => {
    return incidencias.filter(({ estado, titulo }) => {
      const matchesEstado = filtroEstado === 'Todas' || estado.toLowerCase() === filtroEstado.toLowerCase();
      const matchesBusqueda = titulo.toLowerCase().includes(busqueda.toLowerCase());
      return matchesEstado && matchesBusqueda;
    });
  }, [incidencias, filtroEstado, busqueda]);

  const renderItem = ({ item }: { item: Incidencia }) => (
    <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={() => verDetalle(item.id)}>
      <View style={styles.textContainer}>
        <Text style={styles.title} numberOfLines={1}>{item.titulo}</Text>
        <Text style={styles.date}>{new Date(item.fecha_creacion).toLocaleDateString()}</Text>
      </View>
      <View style={[styles.estadoContainer, estadoEstilo(item.estado)]}>
        <Text style={styles.estadoTexto}>{item.estado.charAt(0).toUpperCase() + item.estado.slice(1)}</Text>
      </View>
      <View style={styles.verContainer}>
        <Text style={styles.buttonText}>Ver</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titleHeader}>Lista de Incidencias</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logout}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterContainer}>
        <TextInput
          style={styles.input}
          placeholder="Buscar por título..."
          placeholderTextColor="#9ca3af"
          value={busqueda}
          onChangeText={setBusqueda}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
        <View style={styles.filterButtonsContainer}>
          {estadosDisponibles.map((estado) => (
            <TouchableOpacity
              key={estado}
              style={[
                styles.filterButton,
                filtroEstado === estado && styles.filterButtonActive
              ]}
              onPress={() => setFiltroEstado(estado)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  filtroEstado === estado && styles.filterButtonTextActive
                ]}
              >
                {estado}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.listContainer}>
        {loading ? (
          <ActivityIndicator size="large" color="#10b981" />
        ) : (
          <FlatList
            data={incidenciasFiltradas}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            ListEmptyComponent={<Text style={styles.empty}>No hay incidencias</Text>}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: windowHeight,
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  titleHeader: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#ef4444',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  logout: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '700',
  },
  filterContainer: {
    marginBottom: 16,
  },
  input: {
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#374151',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  filterButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  filterButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#3b82f6',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  listContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  textContainer: {
    flexShrink: 1,
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1f2937',
  },
  date: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  estadoContainer: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginHorizontal: 12,
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estadoTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
    textTransform: 'capitalize',
  },
  verContainer: {
    backgroundColor: '#3b82f6',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 30,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    color: '#6b7280',
    fontSize: 18,
  },
});
