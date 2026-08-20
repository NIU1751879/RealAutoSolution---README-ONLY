# Guía para Publicar la App BIMATRO en Expo

## 📱 Opción 1: Build de Desarrollo (Recomendado para enseñar)

Esta opción crea un build que puedes instalar directamente en los dispositivos. Ideal para mostrar la app.

### Paso 1: Configurar el proyecto (ya hecho ✅)
- ✅ El archivo `eas.json` ya está creado
- ✅ El `projectId` ya está configurado en `app.config.ts`

### Paso 2: Crear un build de desarrollo para Android

Ejecuta en el directorio `BimatroApp-buena`:

```bash
eas build --profile preview --platform android
```

Esto:
- Compilará la app para Android
- Te dará un enlace para descargar el archivo `.apk`
- Podrás compartir ese enlace con tu padre

### Paso 3: Crear un build de desarrollo para iOS

Si necesitas también para iPhone/iPad:

```bash
eas build --profile preview --platform ios
```

**Nota:** Para iOS necesitas:
- Una cuenta de desarrollador de Apple ($99/año)
- O usar TestFlight (más complejo)

### Paso 4: Compartir el build

Una vez completado el build:
1. Expo te dará una URL de descarga
2. Comparte esa URL con tu padre (por WhatsApp, email, etc.)
3. Él descarga el `.apk` en su Android
4. Necesita permitir "instalar apps de fuentes desconocidas" en su Android

---

## 🚀 Opción 2: Expo Go (Más rápido, pero limitado)

Si solo quieres mostrar rápidamente la funcionalidad básica:

### Paso 1: Iniciar el servidor de desarrollo

```bash
cd BimatroApp-buena
npx expo start
```

### Paso 2: Compartir la URL

1. Expo mostrará un QR code
2. Ambos necesitan instalar "Expo Go" desde Google Play / App Store
3. Escanean el QR code con Expo Go
4. La app se cargará

**Limitaciones:** Algunas funcionalidades nativas (como notificaciones push personalizadas) no funcionarán en Expo Go.

---

## 📋 Resumen de comandos importantes

```bash
# Verificar que estás logueado
eas whoami

# Ver builds anteriores
eas build:list

# Crear build Android (para enseñar)
eas build --profile preview --platform android

# Crear build iOS (requiere cuenta Apple Developer)
eas build --profile preview --platform ios

# Ver estado de un build
eas build:view [BUILD_ID]

# Iniciar servidor desarrollo (Expo Go)
npx expo start
```

---

## ⚠️ Importante antes de hacer el build

1. **Variables de entorno:** Asegúrate de que tu archivo `.env` tiene:
   ```
   EXPO_PUBLIC_SUPABASE_URL=tu_url_aqui
   EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_key_aqui
   ```

2. **Icono y Splash:** Verifica que los archivos existen:
   - `assets/images/icon.png`
   - `assets/images/splash-icon.png`

3. **Permisos Android:** Ya están configurados (cámara, almacenamiento)

---

## 🔗 Compartir con tu padre

Una vez tengas el build:

**Para Android:**
- Comparte el enlace de descarga del `.apk`
- Él descarga e instala directamente

**Para iOS:**
- Necesitas agregarlo como tester en TestFlight
- O compartir el build directamente (más complejo)

---

## 💡 Recomendación

Para **enseñar la app** rápidamente, usa el **build de preview** (Opción 1):
- Es un build completo que incluye todas las funcionalidades
- No requiere que tengas el servidor corriendo
- Funciona offline (una vez descargado)
- Es la experiencia real de la app

¿Necesitas ayuda con algún paso específico?

