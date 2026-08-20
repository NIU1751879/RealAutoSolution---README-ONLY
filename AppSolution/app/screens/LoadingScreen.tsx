// LoadingScreen.tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';

interface Props {
  text?: string; // texto opcional de carga
}

export default function LoadingScreen({ text = 'Cargando...' }: Props) {
  const opacityAnim = useRef(new Animated.Value(0.3)).current;

  console.log('[LoadingScreen] Montado con texto:', text);

  useEffect(() => {
    console.log('[LoadingScreen] Iniciando animación fade in/out');

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );

    animation.start();

    return () => {
      console.log('[LoadingScreen] Desmontando LoadingScreen y deteniendo animación');
      animation.stop();
    };
  }, [opacityAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoContainer, { opacity: opacityAnim }]}>
        <Image 
          source={require('../../assets/images/logocafur2012-1024x356 (rectangular amb text).png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { 
    width: 300,
    height: 100,
  },
  text: { fontSize: 16, color: '#555', marginTop: 16 },
});
