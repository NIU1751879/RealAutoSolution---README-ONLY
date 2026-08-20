# 🚀 Solución Rápida para iPhone - Evento en París

## ⚡ Opción 1: Expo Go (LA MÁS RÁPIDA - Recomendada)

**Tiempo:** 5 minutos  
**Funciona en iPhone sin cuenta de desarrollador**

### Pasos:

1. **Asegúrate de tener el servidor corriendo:**
```bash
cd BimatroApp-buena
npx expo start --tunnel
```

El flag `--tunnel` es importante para que funcione desde París.

2. **Tu padre necesita:**
   - Instalar **"Expo Go"** desde el App Store (gratis)
   - Tener internet en el iPhone
   - Escanear el QR code que aparecerá en tu terminal

3. **Compartir el QR:**
   - Te aparecerá un QR code en la terminal
   - Envíale una captura de pantalla del QR por WhatsApp/email
   - O usa el link directo que aparece (ej: `exp://192.168.x.x:8081`)

**Ventajas:**
- ✅ Funciona AHORA MISMO
- ✅ No requiere cuenta de desarrollador de Apple
- ✅ Puedes hacer cambios y él los verá recargando
- ✅ Funciona desde cualquier lugar (con `--tunnel`)

**Limitaciones:**
- ⚠️ Necesita conexión a internet para usar la app
- ⚠️ Algunas funcionalidades nativas avanzadas pueden no funcionar
- ⚠️ Necesitas tener el servidor corriendo mientras la usa

---

## ⚡ Opción 2: EAS Update (Para cambios rápidos después)

Si ya tienes un build base, puedes usar EAS Update para actualizaciones OTA (sin reinstalar):

```bash
# Publicar actualización
eas update --branch production --message "Cambios para París"
```

Pero primero necesitas un build inicial, que tarda ~20-30 minutos y requiere cuenta de Apple Developer ($99/año).

---

## 🎯 RECOMENDACIÓN PARA PARÍS ESTA SEMANA

**Usa Expo Go (Opción 1)** porque:

1. ✅ Funciona inmediatamente
2. ✅ No requiere cuenta de desarrollador
3. ✅ Puedes hacer cambios y él los ve al instante
4. ✅ Funciona en iPhone sin problemas
5. ✅ El flag `--tunnel` permite conexión desde París

### Comando exacto:

```bash
cd BimatroApp-buena
npx expo start --tunnel
```

**Importante:** Con `--tunnel`, la conexión será más lenta pero funcionará desde cualquier lugar.

---

## 📱 Pasos para tu padre:

1. Descargar "Expo Go" desde App Store
2. Abrir Expo Go
3. Escanear el QR code que le envíes
4. La app se carga y funciona

---

## 🔄 Si necesitas hacer cambios mientras la usa:

1. Haces los cambios en tu código
2. Guardas los archivos
3. Expo recarga automáticamente
4. Él ve los cambios al instante (puede tardar unos segundos)

---

## ⚠️ Nota sobre el evento:

Si necesita usarla SIN internet en el evento:
- Expo Go NO funcionará offline
- Necesitarías un build completo (tarda tiempo y requiere cuenta Apple)
- Mejor opción: Usar Expo Go para DEMOSTRAR, y después hacer el build completo cuando tengas tiempo

---

¿Necesitas ayuda con el comando o configuración del túnel?

