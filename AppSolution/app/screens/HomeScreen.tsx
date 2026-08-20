import {
  StyleSheet,
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Modal,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { Stack, useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { usePropiedad } from '../../src/context/PropiedadContext';
import LottieView from 'lottie-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { ActionSheetIOS } from 'react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { getCategoriaByName } from '../../lib/categorias';
import { API_BASE_URL } from '@/lib/config';
import * as Crypto from 'expo-crypto';
import * as ImageManipulator from 'expo-image-manipulator';




type Archivo = {
  uri: string;
  type: 'image' | 'video';
  base64?: string;
};

type MediaOption = 'photo' | 'video' | 'gallery';

type CustomActionSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (option: MediaOption) => void;
  t: (key: string) => string;
};

// 🔹 Modal personalizado (solo Android)
function CustomActionSheet({ visible, onClose, onSelect }: CustomActionSheetProps) {
  const { t } = useLanguage(); 
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalContainer}>
        
        <View style={styles.sheet}>
          <TouchableOpacity onPress={() => { onSelect('photo'); onClose(); }}>
            <Text style={styles.option}>{t('home.take_photo')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { onSelect('video'); onClose(); }}>
            <Text style={styles.option}>{t('home.take_video')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { onSelect('gallery'); onClose(); }}>
            <Text style={styles.option}>{t('home.select_gallery')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose}>
            <Text style={[styles.option, { color: 'red' }]}>{t('home.cancel')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

export default function HomeScreen() {
  const params = useLocalSearchParams();
  const tipoSeleccionado = (params.tipo as string) || '';
  const [loading, setLoading] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [urgencia, setUrgencia] = useState('media');
  const router = useRouter();
  const navigation = useNavigation();
  const { t } = useLanguage(); 
  

  const [archivos, setArchivos] = useState<Archivo[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const { propiedadId } = usePropiedad();
  const [paso, setPaso] = useState<number>(0);
  
  //  Procesar resultados del picker
  const handleResult = (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled && result.assets) {
      const nuevos = result.assets.map((asset) => ({
        uri: asset.uri,
        type: (asset.type === 'video' ? 'video' : 'image') as 'image' | 'video',
        base64: asset.base64 || undefined,
      }));
      setArchivos((prev) => [...prev, ...nuevos]);
    }
  };

  //  Tomar foto
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('home.permission_denied'), t('home.camera_permission'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
      base64: true,
    });

    handleResult(result);
  };

  //  Grabar video
  const takeVideo = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('home.permission_denied'), t('home.camera_permission'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      quality: 1,
    });

    handleResult(result);
  };

  //  Elegir de galería
  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      return Alert.alert('Permiso denegado', 'Se necesita acceso a la galería.');
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: false,
      allowsMultipleSelection: true,
      quality: 1,
      base64: true,
    });

    handleResult(result);
  };

  //  Mostrar opciones (iOS nativo o Android modal)
  const showMediaPicker = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Tomar foto', 'Grabar video', 'Seleccionar de galería', 'Cancelar'],
          cancelButtonIndex: 3,
        },
        (index) => {
          if (index === 0) takePhoto();
          else if (index === 1) takeVideo();
          else if (index === 2) pickFromGallery();
        }
      );
    } else {
      setModalVisible(true);
    }
  };

  //  Mostrar opciones de cámara (solo foto/video)
  const showCameraOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Tomar foto', 'Grabar video', 'Cancelar'],
          cancelButtonIndex: 2,
        },
        (index) => {
          if (index === 0) takePhoto();
          else if (index === 1) takeVideo();
        }
      );
    } else {
      // Para Android, mostrar modal solo con opciones de cámara
      setModalVisible(true);
    }
  };

  //  Eliminar archivo
  const eliminarArchivo = (index: number) => {
    setArchivos((prev) => prev.filter((_, i) => i !== index));
  };

  // ⬆ Subir archivo (lo mantienes igual)
  const uploadToBackend = async (file: Archivo,incidenciaTempId: string) => {

    const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert(t('common.error'), t('home.auth_error'));
        setLoading(false);
        return;
      }
    let uri = file.uri;

    if (Platform.OS === 'ios' && uri.startsWith('ph://')) {
      const tempDir = '/tmp/';
      const tempPath = `${tempDir}temp.${file.type === 'video' ? 'mp4' : 'jpg'}`;

      try {
        await FileSystem.copyAsync({ from: uri, to: tempPath });
        uri = tempPath;
      } catch (error) {
        console.error('Error copiando archivo temporal:', error);
      }
    }

    const formData = new FormData();
    formData.append('file', {
      uri,
      name: file.type === 'video' ? 'video.mp4' : 'archivo.jpg',
      type: file.type === 'video' ? 'video/mp4' : 'image/jpeg',
    } as any);

    formData.append('incidencia_temp_id', incidenciaTempId);

    const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    body: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${token}`, 
    },
  });

   
    let result;
    try {
      result = await response.json();
    } catch {
      console.error(" Error al parsear JSON del backend");
      return null;
    }

    console.log(" Respuesta backend RAW:", result);

    if (!response.ok) {
      console.warn(" Error backend:", result.detail);
      return null;
    }

    console.log("URL devuelta por backend:", result.url);
    return result; 
  };

   // Pasos fijos simplificados
   const pasos: Array<{ clave: string; render: () => React.ReactNode; requerido?: boolean; validar?: () => boolean } > = [
     {
       clave: 'titulo_descripcion',
       requerido: true,
       validar: () => !!titulo.trim() && !!descripcion.trim(),
       render: () => (
         <>
           <Text style={styles.compactLabel}>{t('home.incident_title')}</Text>
           <TextInput
             style={styles.compactInput}
             value={titulo}
             onChangeText={setTitulo}
             placeholder={t('home.title_placeholder')}
             placeholderTextColor="#9ca3af"
             editable={!loading}
           />
           <Text style={[styles.compactLabel, { marginTop: 12 }]}>{t('home.describe_what_happens')}</Text>
           <TextInput
             style={[styles.compactInput, styles.compactTextArea]}
             value={descripcion}
             onChangeText={setDescripcion}
             placeholder={t('home.description_placeholder')}
             placeholderTextColor="#9ca3af"
             editable={!loading}
             multiline
           />
         </>
       ),
     },
     {
   clave: 'adjuntos',
   render: () => (
     <>
       <Text style={styles.preguntaTitulo}>{t('home.add_photos_videos')}</Text>

       {/* Botones separados */}
       <View style={styles.buttonContainer}>
         <TouchableOpacity onPress={showCameraOptions} style={styles.mediaButton}>
           <MaterialCommunityIcons name="camera" size={24} color="#3b82f6" />
           <Text style={styles.mediaButtonText}>Cámara</Text>
         </TouchableOpacity>

         <TouchableOpacity onPress={pickFromGallery} style={styles.mediaButton}>
           <MaterialCommunityIcons name="image-multiple" size={24} color="#3b82f6" />
           <Text style={styles.mediaButtonText}>Galería</Text>
         </TouchableOpacity>
       </View>

       {/* Solo visible en Android */}
       {Platform.OS === 'android' && (
         <CustomActionSheet
           visible={modalVisible}
           onClose={() => setModalVisible(false)}
           onSelect={async (option: MediaOption) => {
             setModalVisible(false);
             if (option === 'photo') await takePhoto();
             else if (option === 'video') await takeVideo();
             else if (option === 'gallery') await pickFromGallery();
           }}
           t={t}
         />
       )}

       <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
         {archivos.map((archivo, idx) => (
           <View key={idx} style={{ margin: 5, alignItems: 'center' }}>
             {archivo.type === 'image' ? (
               <Image
                 source={{ uri: archivo.uri }}
                 style={{ width: 80, height: 80, borderRadius: 8 }}
                 resizeMode="cover"
               />
             ) : (
               <View
                 style={{
                   width: 80,
                   height: 80,
                   borderRadius: 8,
                   backgroundColor: '#222',
                   alignItems: 'center',
                   justifyContent: 'center',
                 }}
               >
                 <MaterialCommunityIcons name="video" size={40} color="#fff" />
               </View>
             )}
             <TouchableOpacity
               onPress={() => eliminarArchivo(idx)}
               style={{
                 position: 'absolute',
                 top: -8,
                 right: -8,
                 backgroundColor: '#f00',
                 borderRadius: 10,
                 width: 20,
                 height: 20,
                 alignItems: 'center',
                 justifyContent: 'center',
               }}
             >
               <Text style={{ color: '#fff', fontWeight: 'bold' }}>×</Text>
             </TouchableOpacity>
           </View>
         ))}
       </View>
     </>
   ),
 },
     {
       clave: 'urgencia',
       render: () => (
         <>
           <Text style={styles.preguntaTitulo}>{t('home.urgency_level')}</Text>
           <View style={styles.row}>
             {['baja', 'media', 'alta'].map((nivel) => {
               const isActive = urgencia === nivel;
               return (
                 <TouchableOpacity
                   key={nivel}
                   style={[styles.button, isActive ? styles.buttonActive : styles.buttonInactive]}
                   onPress={() => setUrgencia(nivel)}
                   disabled={loading}
                 >
                   <Text style={[styles.buttonText, isActive ? styles.textActive : styles.textInactive]}>
                     {nivel === 'baja' ? t('home.low') : nivel === 'media' ? t('home.medium') : t('home.high')}
                   </Text>
                 </TouchableOpacity>
               );
             })}
           </View>
         </>
       ),
     },
   ];

  const totalPasos = pasos.length;
  const pasoActual = pasos[paso];

  const puedeSiguiente = () => {
    if (pasoActual?.requerido && pasoActual.validar) {
      return pasoActual.validar();
    }
    return true;
  };

  const irSiguiente = () => {
    if (!puedeSiguiente()) {
      Alert.alert(t('home.required_field'), t('home.complete_field'));
      return;
    }
    if (paso < totalPasos - 1) setPaso((p) => p + 1);
  };

  const irAtras = () => {
    if (paso > 0) {
      setPaso((p) => p - 1);
    } else {
      router.back();
    }
  };

  
  const handleSubmit = async () => {
  setLoading(true);
  await AsyncStorage.setItem('is_uploading', 'true');

  // 1. GENERAMOS EL ID DEFINITIVO AQUÍ
  const idDefinitivo = Crypto.randomUUID(); 

  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      Alert.alert(t('common.error'), t('home.auth_error'));
      setLoading(false);
      return;
    }

    // --- PASO 1: CREAR LA INCIDENCIA PRIMERO (Inversión de orden) ---
    const bodyData = {
      id: idDefinitivo, 
      titulo,
      descripcion,
      tipo: tipoSeleccionado,
      propiedad_id: propiedadId,
      urgencia,
      estado: 'pendiente',
      archivos: [], // Se enviará vacío porque se llenará asíncronamente vía /upload
    };

    const responseIncidencia = await fetch(`${API_BASE_URL}/nueva-incidencia`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(bodyData),
    });

    if (!responseIncidencia.ok) {
      const errorJson = await responseIncidencia.json();
      throw new Error(errorJson.detail || "Error al crear la incidencia.");
    }

    // --- PASO 2: REDIRECCIÓN Y UI OPTIMISTA ---
    // Liberamos al usuario para que no espere a las fotos
    setLoading(false);
    Alert.alert(t('message.success'), t('home.success_created'));
    router.push('/MisIncidencias');

    // --- PASO 3: PROCESAR Y SUBIR ARCHIVOS EN PARALELO (Background) ---
    // No usamos 'await' aquí para que la función termine y deje navegar al usuario
    (async () => {
      try {
        const uploadPromises = archivos.map(async (archivo) => {
          let uri = archivo.uri;

          // Conversión de HEIC/HEIF a JPEG
          if (uri.toLowerCase().endsWith('.heic') || uri.toLowerCase().endsWith('.heif')) {
            const manipulated = await ImageManipulator.manipulateAsync(
              uri,
              [{ resize: { width: 1500 } }],
              { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
            );
            uri = manipulated.uri;
          }

          const formData = new FormData();
          formData.append('file', {
            uri,
            name: archivo.type === 'video' ? 'video.mp4' : 'archivo.jpg',
            type: archivo.type === 'video' ? 'video/mp4' : 'image/jpeg',
          } as any);
          
          formData.append('incidencia_temp_id', idDefinitivo);

          // Petición de subida (el backend se encarga de asociarla al ID)
          const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData,
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            console.error(`Error subiendo archivo: ${archivo.uri}`);
          }
        });

        // Esperamos a que todas las promesas de subida terminen
        await Promise.all(uploadPromises);
        console.log("Subida de archivos finalizada");

      } catch (uploadError) {
        console.error("Error en la subida asíncrona:", uploadError);
      } finally {
        // Solo quitamos el flag de carga cuando todo termine de verdad
        await AsyncStorage.removeItem('is_uploading');
      }
    })();

  } catch (error: any) {
    console.error('[PROCESS ERROR]:', error);
    await AsyncStorage.removeItem('is_uploading');

    Alert.alert(
      "Informació de la incidència",
      error.message || "S'ha produït un error inesperat.",
      [
        { 
          text: "Anar a Mis Incidències", 
          onPress: () => router.push('/MisIncidencias') 
        }
      ]
    );
    setLoading(false);
  }
};
  

return (
  <SafeAreaView style={styles.safeArea}>
    <Stack.Screen options={{ headerShown: false }} />
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
       <View style={styles.background}>
         {/* Flecha de retroceso */}
         <TouchableOpacity 
           style={styles.backArrow}
           onPress={() => router.back()}
         >
           <MaterialCommunityIcons 
             name="arrow-left" 
             size={24} 
             color="#3b82f6" 
           />
         </TouchableOpacity>

         {/* Categoría arriba de la barra */}
         {tipoSeleccionado ? (
           <View style={styles.tipoSeleccionadoContainerTop}>
             {(() => {
               const categoria = getCategoriaByName(tipoSeleccionado);
               return (
                 <MaterialCommunityIcons 
                   name={categoria?.icono as any || "alert-circle-outline"} 
                   size={24} 
                   color={categoria?.color || "#3b82f6"} 
                   style={styles.tipoIcon}
                 />
               );
             })()}
             <Text style={styles.tipoSeleccionado}>
               {t(`category.${tipoSeleccionado}`)}
             </Text>
           </View>
         ) : null}

         {/* Barra de progreso */}
         <View style={styles.progressBarTop}>
           <View
             style={{
               height: 6,
               backgroundColor: '#e5e7eb',
               borderRadius: 3,
             }}
           >
             <View
               style={{
                 width: `${((paso + 1) / totalPasos) * 100}%`,
                 height: '100%',
                 backgroundColor: '#10b981',
                 borderRadius: 3,
               }}
             />
           </View>
         </View>

         <View style={styles.container}>


          <View style={{ flex: 1, position: 'relative' }}>
            <ScrollView
              contentContainerStyle={styles.formulario}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.formInner}>
                {/* Render del paso actual */}
                {pasoActual && pasoActual.render()}

                {/* Botones de navegación compactos */}
                <View style={[styles.buttonContainer, { flexDirection: 'row', marginTop: 20, justifyContent: 'center', gap: 12 }]}>
                  {paso > 0 && (
                    <TouchableOpacity
                      onPress={irAtras}
                      style={styles.buttonCompact}
                    >
                      <MaterialCommunityIcons name="arrow-left" size={16} color="#3b82f6" />
                      <Text style={styles.buttonCompactText}>{t('home.back')}</Text>
                    </TouchableOpacity>
                  )}

                  {paso < totalPasos - 1 ? (
                    <TouchableOpacity
                      onPress={irSiguiente}
                      style={styles.buttonCompact}
                    >
                      <Text style={styles.buttonCompactText}>{t('home.next')}</Text>
                      <MaterialCommunityIcons name="arrow-right" size={16} color="#3b82f6" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.buttonCompactGreen,
                        loading && styles.buttonGreenDisabled,
                      ]}
                      onPress={handleSubmit}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <>
                          <MaterialCommunityIcons name="check" size={16} color="#fff" />
                          <Text style={styles.buttonCompactGreenText}>{t('home.publish')}</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                {/* Línea separadora */}
                <View style={styles.separatorLine} />

                {/* Texto explicativo */}
                <View style={styles.helpTextContainer}>
                  <Text style={styles.helpText}>
                    {paso === 0 
                      ? "Per crear una incidència, primer has d'escriure un títol clar i descriptiu que resumeixi el problema. Després, afegeix una descripció detallada de la situació, explicant què ha passat, quan ha començat el problema i qualsevol detall que pugui ajudar a entendre millor la incidència. Aquesta informació és essencial perquè l'equip tècnic pugui avaluar i resoldre el problema de manera eficient."
                      : paso === 1
                      ? "Ara pots afegir fotos o vídeos que mostrin el problema. Les imatges ajuden molt a entendre la situació i permeten una diagnosi més ràpida. Pots fer fotos noves amb la càmera o seleccionar-les de la galeria. Si no tens cap imatge, pots continuar sense problemes."
                      : "Finalment, selecciona el nivell d'urgència de la incidència. Això ajudarà a prioritzar la seva resolució. Una incidència d'urgència alta serà tractada abans que una de baixa urgència."
                    }
                  </Text>
                </View>

              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>

    <CustomActionSheet
      visible={modalVisible}
      onClose={() => setModalVisible(false)}
      onSelect={async (option: MediaOption) => {
      setModalVisible(false);

      // Esperar a que el modal se cierre completamente (solo necesario en iOS)
      if (Platform.OS === 'ios') {
        await new Promise(resolve => setTimeout(resolve, 300));
      }

      if (option === 'photo') {
        takePhoto();
      } else if (option === 'video') {
        takeVideo();
      } else if (option === 'gallery') {
        pickFromGallery();
      }
    }}
      t={t}
    />
  </SafeAreaView>
);
}

export const options = {
  title: 'Nueva incidencia',
};


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  background: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'flex-start',
  },
   container: {
     flex: 1,
     paddingHorizontal: 15,
     paddingTop: 0,
   },
   tipoSeleccionadoContainer: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'center',
     marginBottom: 5,
     paddingTop: 10,
     paddingHorizontal: 20,
   },
  tipoIcon: {
    marginRight: 8,
  },
  tipoSeleccionado: {
    fontSize: 18,
    color: '#3b82f6',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
   formulario: {
     paddingBottom: 100,
     alignItems: 'center',
     justifyContent: 'flex-start',
     flexGrow: 1,
     paddingTop: 40,
   },
  formInner: {
    width: '100%',
    maxWidth: 420,
  },
  preguntaTitulo: {
    color: '#1f2937',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 14,
  },
input: {
  backgroundColor: '#ffffff',      // igual que los botones
  borderRadius: 24,                // borde redondo premium
  paddingVertical: 16,
  paddingHorizontal: 20,
  fontSize: 16,
  fontWeight: '600',
  color: '#3b82f6',                // texto azul igual que botones
  shadowColor: '#000',             // sombra igual que buttonWhiteBlue
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.12,
  shadowRadius: 12,
  elevation: 6,                    // importante en Android
  width: '100%',
  marginBottom: 12,
  marginTop: 16,                   // 🔹 añade espacio arriba
  borderWidth: 1,
  borderColor: 'rgba(59, 130, 246, 0.3)', // borde azul suave
},
  urgenciaOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  urgenciaChip: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#f5faff',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e3f2fd',
  },
  urgenciaChipSelected: {
    backgroundColor: '#ffffff',
    borderColor: '#2196f3',
  },
  urgenciaChipText: {
    color: '#1e40af',
    fontWeight: '600',
  },
  urgenciaChipTextSelected: {
    color: '#1e40af',
  },
  buttonWhiteBlue: {
    backgroundColor: '#ffffff',
    borderRadius: 24, // redondeo premium
    paddingVertical: 16, // más espacio
    alignItems: 'center',
    marginVertical: 10,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
    width: '100%',
  },
  buttonWhiteBlueText: {
    color: '#3b82f6',
    fontWeight: '700',
    letterSpacing: 0.5,
    fontSize: 16,
  },
  buttonGreen: {
    backgroundColor: '#10b981',
    borderRadius: 24, // redondeo premium
    paddingVertical: 16, // más espacio
    alignItems: 'center',
    marginVertical: 10,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
    width: '100%',
  },
  buttonGreenDisabled: {
    backgroundColor: '#6ee7a0',
  },
  buttonGreenText: {
    color: 'white',
    fontWeight: '700',
    letterSpacing: 0.5,
    fontSize: 16,
  },
  imagePreview: {
    width: 200,
    height: 200,
    borderRadius: 12,
    alignSelf: 'center',
    marginVertical: 10,
  },
  fadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 25,
  },
  fadeBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 25,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
  },
  option: {
    fontSize: 18,
    paddingVertical: 12,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  button: {
    flexGrow: 1,
    minWidth: '30%',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: '#3b82f6',
  },
  buttonInactive: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  textActive: {
    color: '#fff',
  },
  textInactive: {
    color: '#3b82f6',
  },
  buttonRow: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonRowText: {
    color: '#3b82f6',
    fontWeight: '700',
    letterSpacing: 0.5,
    fontSize: 16,
  },
   buttonRowGreen: {
     flex: 1,
     backgroundColor: '#10b981',
     borderRadius: 24,
     paddingVertical: 16,
     alignItems: 'center',
     justifyContent: 'center',
     shadowColor: '#000',
     shadowOffset: { width: 0, height: 6 },
     shadowOpacity: 0.18,
     shadowRadius: 12,
     elevation: 8,
   },
   compactLabel: {
     color: '#374151',
     fontSize: 14,
     fontWeight: '600',
     marginBottom: 6,
     textAlign: 'left',
   },
   compactInput: {
     backgroundColor: '#ffffff',
     borderRadius: 8,
     paddingVertical: 10,
     paddingHorizontal: 12,
     fontSize: 14,
     fontWeight: '500',
     color: '#1f2937',
     borderWidth: 1,
     borderColor: '#d1d5db',
     width: '100%',
     marginBottom: 8,
   },
   compactTextArea: {
     minHeight: 120,
     textAlignVertical: 'top',
     paddingTop: 10,
   },
   backArrow: {
     position: 'absolute',
     top: 20,
     left: 20,
     zIndex: 10,
     backgroundColor: 'rgba(255, 255, 255, 0.9)',
     borderRadius: 20,
     padding: 8,
     shadowColor: '#000',
     shadowOffset: { width: 0, height: 2 },
     shadowOpacity: 0.1,
     shadowRadius: 4,
     elevation: 3,
   },
   tipoSeleccionadoContainerTop: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'center',
     paddingTop: 50,
     paddingBottom: 5,
     paddingHorizontal: 20,
   },
   progressBarTop: {
     paddingHorizontal: 20,
     paddingTop: 5,
     paddingBottom: 0,
   },
   buttonContainer: {
     flexDirection: 'row',
     justifyContent: 'space-between',
     marginVertical: 15,
     gap: 10,
     paddingBottom: 20,
     backgroundColor: 'transparent',
   },
   mediaButton: {
     flex: 1,
     backgroundColor: '#ffffff',
     borderRadius: 12,
     paddingVertical: 16,
     paddingHorizontal: 12,
     alignItems: 'center',
     justifyContent: 'center',
     borderWidth: 1,
     borderColor: '#d1d5db',
     shadowColor: '#000',
     shadowOffset: { width: 0, height: 2 },
     shadowOpacity: 0.1,
     shadowRadius: 4,
     elevation: 2,
   },
   mediaButtonText: {
     color: '#3b82f6',
     fontWeight: '600',
     fontSize: 14,
     marginTop: 4,
   },
   // Botones compactos con estilo backArrow
   buttonCompact: {
     flexDirection: 'row',
     alignItems: 'center',
     backgroundColor: 'rgba(255, 255, 255, 0.9)',
     borderRadius: 20,
     paddingVertical: 10,
     paddingHorizontal: 12,
     shadowColor: '#000',
     shadowOffset: { width: 0, height: 2 },
     shadowOpacity: 0.1,
     shadowRadius: 4,
     elevation: 3,
   },
   buttonCompactText: {
     color: '#3b82f6',
     fontWeight: '600',
     fontSize: 13,
     marginHorizontal: 4,
   },
   buttonCompactGreen: {
     flexDirection: 'row',
     alignItems: 'center',
     backgroundColor: 'rgba(16, 185, 129, 0.9)',
     borderRadius: 20,
     paddingVertical: 10,
     paddingHorizontal: 12,
     shadowColor: '#000',
     shadowOffset: { width: 0, height: 2 },
     shadowOpacity: 0.15,
     shadowRadius: 4,
     elevation: 3,
   },
   buttonCompactGreenText: {
     color: '#fff',
     fontWeight: '600',
     fontSize: 13,
     marginLeft: 4,
   },
   // Línea separadora
   separatorLine: {
     height: 1,
     backgroundColor: '#e5e7eb',
     marginHorizontal: 40,
     marginTop: 80,
     marginBottom: 10,
   },
   // Texto explicativo
   helpTextContainer: {
     marginTop: 0,
     paddingHorizontal: 40,
     paddingBottom: 40,
   },
   helpText: {
     color: '#6b7280',
     fontSize: 10,
     lineHeight: 14,
     textAlign: 'center',
     fontStyle: 'italic',
   },
 });
