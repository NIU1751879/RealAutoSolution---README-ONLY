// screens/NoPropiedades.tsx
import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function NoPropiedades() {
  const router = useRouter();

  useEffect(() => {
    console.log('[NoPropiedades] Montado, redirigiendo al inicio en 3s');
    const timer = setTimeout(() => {
      console.log('[NoPropiedades] Redirigiendo a SelectionScreen');
      router.replace('/auth/SelectionScreen');
    }, 3000); // 3 segundos antes de redirigir

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>No hay propiedad asignada</Text>
      <Text style={styles.subText}>Serás redirigido al inicio...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  text: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3b82f6',
    textAlign: 'center',
    marginBottom: 12,
  },
  subText: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
  },
});
