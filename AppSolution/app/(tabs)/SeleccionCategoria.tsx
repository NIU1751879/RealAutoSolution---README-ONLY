// app/SeleccionCategoria.tsx
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLanguage } from '@/contexts/LanguageContext';
import { categorias } from '@/lib/categorias';

const screenWidth = Dimensions.get('window').width;
const spacing = 16;
const numColumnas = 2;
const totalSpacing = spacing * (numColumnas + 1);
const anchoBoton = Math.floor((screenWidth - totalSpacing) / numColumnas);

export default function SeleccionCategoria() {
  const router = useRouter();
  const { t } = useLanguage();

  const renderItem = ({ item }: { item: { nombre: string; icono: string; color: string } }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/screens/HomeScreen', params: { tipo: item.nombre } })}
      activeOpacity={0.85}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${item.color}20` }]}>
        <MaterialCommunityIcons name={item.icono as any} size={36} color={item.color} />
      </View>
      <Text style={styles.cardText}>{t(`category.${item.nombre}`)}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Selecciona una{'\n'}categoria</Text>
      <FlatList
        data={categorias}
        renderItem={renderItem}
        keyExtractor={(item) => item.nombre}
        numColumns={numColumnas}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 60,
    paddingHorizontal: spacing,
  },
  titulo: {
    fontSize: 26,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 60,
  },
  grid: {
    justifyContent: 'flex-start',
    alignItems: 'center', // ✅ centra la última fila horizontalmente
    flexGrow: 1,
    paddingBottom: 40,
  },
  card: {
    width: anchoBoton,
    height: 150,
    backgroundColor: '#fdfdfd',
    borderRadius: 22,
    marginHorizontal: 8,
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
  iconContainer: {
    borderRadius: 50,
    padding: 16,
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
});

export const options = {
  title: 'Categorías', // Este se maneja dinámicamente en _layout.tsx
};
