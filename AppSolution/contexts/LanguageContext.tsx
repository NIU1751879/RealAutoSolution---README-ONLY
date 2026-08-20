import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'cat' | 'esp';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Traducciones
const translations = {
  cat: {
    // Perfil
    'profile.title': 'Perfil',
    'profile.my_properties': 'Propietats',
    'profile.configuration': 'Configuració',
    'profile.language': 'Idioma',
    'profile.logout': 'Tancar Sessió',
    'profile.loading': 'Carregant perfil...',
    'profile.redirecting': 'Redirigint...',
    'profile.no_properties': 'No hi ha propietats assignades',
    'properties.welcome': 'Seleccioni la propietat on vol gestionar una incidència.',
    'properties.list_title': 'Llista de Propietats',
    
    // HomeScreen / Nueva Incidencia
    'home.new_incident': 'Nova Incidència',
    'home.incident_title': 'Títol de la incidència',
    'home.title_placeholder': 'Escriu un títol',
    'home.describe_what_happens': 'Descriu el que passa',
    'home.description_placeholder': 'Afegeix una descripció',
    'home.urgency_level': 'Nivell d\'urgència',
    'home.low': 'Baixa',
    'home.medium': 'Mitjana',
    'home.high': 'Alta',
    'home.add_photos_videos': 'Vols afegir fotos o vídeos?',
    'home.select_photos_videos': 'Seleccionar fotos o vídeos',
    'home.add_more_files': 'Afegir més arxius',
    'home.back': 'Enrere',
    'home.next': 'Següent',
    'home.publish': 'Publicar',
    'home.step': 'Pas',
    'home.of': 'de',
    'home.take_photo': 'Fer foto',
    'home.take_video': 'Fer vídeo',
    'home.select_gallery': 'Seleccionar de galeria',
    'home.cancel': 'Cancel·lar',
    'home.required_field': 'Camp obligatori',
    'home.complete_field': 'Completa aquest camp per continuar.',
    'home.auth_error': 'Error d\'autenticació no disponible',
    'home.success_created': 'Incidència creada correctament',
    'home.error_creating': 'No s\'ha pogut crear la incidència',
    'home.network_error': 'No s\'ha pogut connectar amb el servidor',
    'home.permission_denied': 'Permís denegat',
    'home.camera_permission': 'Necessites donar permís per utilitzar la càmera',
    
    // MisIncidencias
    'incidents.my_incidents': 'Les Meves Incidències',
    'incidents.no_incidents': 'No hi ha incidències',
    'incidents.loading': 'Carregant incidències...',
    'incidents.view_details': 'Veure detalls',
    'incidents.created': 'Creada el',
    'incidents.status': 'Estat',
    'incidents.urgency': 'Urgència',
    'incidents.type': 'Tipus',
    'incidents.description': 'Descripció',
    'incidents.videos': 'Vídeos',
    'incidents.images': 'Imatges',
    'incidents.no_managements': 'No hi ha gestions registrades encara',
    'incidents.details': 'Detalls',
    'incidents.managements': 'Gestions',
    'incidents.chat': 'Xat',
    'incidents.title': 'Títol',
    'incidents.attachments': 'Adjunts',
    'incidents.no_files_provided': 'No s\'han proporcionat arxius',
    
    // Tipos de incidencia (traducción visual)
    'type.Electricidad': 'Electricitat',
    'type.Fontanería': 'Fontaneria',
    'type.Clima': 'Clima',
    'type.Carpintería': 'Fusteria',
    'type.Cerrajería': 'Cerrajeria',
    'type.Otros': 'Altres',
    
    // Categorías con traducciones específicas
    'category.Electricidad': 'Electricitat',
    'category.Fontanería': 'Fontaneria',
    'category.Clima': 'Clima',
    'category.Carpintería': 'Fusteria',
    'category.Cerrajería': 'Cerrajeria',
    'category.Otros': 'Altres',
    
    // Estados
    'status.pending': 'Pendent',
    'status.pendiente': 'Pendent',
    'status.en_progreso': 'En procés',
    'status.en_proceso': 'En procés',
    'status.resuelta': 'Resolta',
    'status.resolved': 'Resolta',
    'status.pressupost_solicitat': 'Pressupost Sol·licitat',
    'status.presupuesto_solicitado': 'Pressupost Sol·licitat',
    'status.pressupost_aprovat': 'Pressupost Aprovat',
    'status.presupuesto_aprobado': 'Pressupost Aprovat',
    'status.pressupost_rebutjat': 'Pressupost Rebutjat',
    'status.presupuesto_rechazado': 'Pressupost Rebutjat',
    'status.treball_iniciat': 'Treball Iniciat',
    'status.trabajo_iniciado': 'Treball Iniciat',
    'status.treball_finalitzat': 'Treball Finalitzat',
    'status.trabajo_finalizado': 'Treball Finalitzat',
    'status.incidencia_tancada': 'Incidència Tancada',
    'status.incidencia_cerrada': 'Incidència Tancada',
    'status.enviado_departamento': 'Enviat al Departament',
    'status.enviado_al_departamento': 'Enviat al Departament',
    'status.enviado_dept_aseguranzas': 'Enviat al Dept. d\'Asegurances',
    'status.enviado_departamento_aseguranzas': 'Enviat al Departament d\'Asegurances',
    'status.enviat_al_dept_d_assegurances': 'Enviat al Dept. d\'Asegurances',
    'status.enviat_al_departament_d_assegurances': 'Enviat al Departament d\'Asegurances',
    'status.enviat_al_dept_dassegurances': 'Enviat al Dept. d\'Asegurances',
    'status.pressupost_sol·licitat': 'Pressupost Sol·licitat',
    'status.pressupost_sollicitat': 'Pressupost Sol·licitat',
    
    // Urgencias
    'urgency.low': 'Baixa',
    'urgency.medium': 'Mitjana',
    'urgency.high': 'Alta',
    
    
    // Títulos de pantallas
    'screen.home': 'Inici',
    'screen.incidents': 'Les Meves Incidències',
    'screen.profile': 'Perfil',
    'screen.new_incident': 'Nova Incidència',
    'screen.incident_details': 'Detalls de la Incidència',
    'screen.property_selection': 'Selecció de Propietat',
    'screen.category_selection': 'Selecció de Categoria',
    
    // Navegación
    'nav.home': 'Inici',
    'nav.incidents': 'Incidències',
    'nav.profile': 'Perfil',
    
    // Mensajes específicos
    'message.incident_created': 'Incidència creada correctament',
    'message.incident_updated': 'Incidència actualitzada',
    'message.incident_deleted': 'Incidència eliminada',
    'message.incident_not_found': 'No s\'ha trobat la incidència',
    'message.property_required': 'Has de seleccionar una propietat',
    'message.title_required': 'El títol és obligatori',
    'message.description_required': 'La descripció és obligatòria',
    
    // Formularios
    'form.select_property': 'Selecciona una propietat',
    'form.select_category': 'Selecciona una categoria',
    'form.enter_title': 'Introdueix el títol',
    'form.enter_description': 'Introdueix la descripció',
    'form.select_urgency': 'Selecciona la urgència',
    'form.add_files': 'Afegeix arxius (opcional)',
    
    // Acciones específicas
    'action.create_incident': 'Crear Incidència',
    'action.edit_incident': 'Editar Incidència',
    'action.delete_incident': 'Eliminar Incidència',
    'action.view_incident': 'Veure Incidència',
    'action.close_incident': 'Tancar Incidència',
    'action.reopen_incident': 'Reobrir Incidència',
    
    // Botones comunes
    'button.save': 'Desar',
    'button.cancel': 'Cancel·lar',
    'button.close': 'Tancar',
    'button.add': 'Afegir',
    'button.remove': 'Eliminar',
    'button.search': 'Cercar',
    'button.filter': 'Filtrar',
    'button.clear': 'Netejar',
    'button.apply': 'Aplicar',
    'button.back': 'Tornar',
    'button.next': 'Següent',
    'button.previous': 'Anterior',
    'button.submit': 'Enviar',
    'button.reset': 'Reiniciar',
    'button.download': 'Descarregar',
    'button.view': 'Veure',
    'button.edit': 'Editar',
    'button.delete': 'Eliminar',
    
    // Mensajes del sistema
    'message.loading': 'Carregant...',
    'message.error': 'Error',
    'message.success': 'Èxit',
    'message.warning': 'Advertència',
    'message.info': 'Informació',
    'message.no_data': 'No hi ha dades disponibles',
    'message.no_results': 'No s\'han trobat resultats',
    'message.session_expired': 'La sessió ha expirat',
    'message.unauthorized': 'No autoritzat',
    'message.network_error': 'Error de xarxa',
    
    // Login y Registro
    'auth.login_title': 'Iniciar Sessió',
    'auth.login_subtitle': 'Accedeix al teu compte per gestionar les teves incidències',
    'auth.register_title': 'Crear Compte',
    'auth.register_subtitle': 'Registra\'t per començar a gestionar les teves incidències',
    'auth.email': 'Email',
    'auth.password': 'Contrasenya',
    'auth.show_password': 'Mostrar contrasenya',
    'auth.hide_password': 'Ocultar contrasenya',
    'auth.login_button': 'Iniciar Sessió',
    'auth.register_button': 'Crear Compte',
    'auth.login_link': 'Ja tens compte? Inicia sessió',
    'auth.register_link': 'No tens compte? Crea\'n un',
    'auth.back': 'Tornar',
    'auth.loading': 'Carregant...',
    'auth.error_email_required': 'Si us plau, introdueix email i contrasenya.',
    'auth.error_password_length': 'La contrasenya ha de tenir almenys 6 caràcters.',
    'auth.error_invalid_credentials': 'Credencials incorrectes.',
    'auth.error_invalid_email': 'Email no registrat.',
    'auth.error_invalid_password': 'Contrasenya incorrecta.',
    'auth.error_user_not_found': 'Usuari no trobat.',
    'auth.error_wrong_password': 'Contrasenya incorrecta.',
    'auth.error_email_not_confirmed': 'Email no confirmat.',
    'auth.error_too_many_requests': 'Massa intents. Torna-ho a provar més tard.',
    'auth.error_network': 'Error de xarxa. Torna-ho a provar.',
    'auth.error_client_not_found': 'No s\'ha trobat un client a Cafur amb aquest email.',
    'auth.error_backend_validation': 'Error en la validació.',
    'auth.error_register_backend': 'Error en el registre.',
    'auth.error_loading_properties': 'Error carregant les propietats.',
    'auth.error_connection': 'Error de connexió. Torna-ho a provar.',
    'auth.error_unexpected': 'Error inesperat.',
    'auth.success_login': 'Sessió iniciada correctament',
    'auth.success_register': 'Compte creat correctament',
    
    // Común
    'common.close': 'Tancar',
    'common.cancel': 'Cancel·lar',
    'common.save': 'Desar',
    'common.loading': 'Carregant...',
    'common.error': 'Error',
    'common.back': 'Tornar',
    'common.all': 'Tots',
    'common.yes': 'Sí',
    'common.no': 'No',
    'common.ok': 'D\'acord',
    'common.confirm': 'Confirmar',
    'common.continue': 'Continuar',
    'common.and': 'i',
  },
  esp: {
    // Perfil
    'profile.title': 'Perfil',
    'profile.my_properties': 'Propiedades',
    'profile.configuration': 'Configuración',
    'profile.language': 'Idioma',
    'profile.logout': 'Cerrar Sesión',
    'profile.loading': 'Cargando perfil...',
    'profile.redirecting': 'Redirigiendo...',
    'profile.no_properties': 'No hay propiedades asignadas',
    'properties.welcome': 'Seleccione la propiedad donde quiere gestionar una incidencia.',
    'properties.list_title': 'Lista de Propiedades',
    
    // HomeScreen / Nueva Incidencia
    'home.new_incident': 'Nueva Incidencia',
    'home.incident_title': 'Título de la incidencia',
    'home.title_placeholder': 'Escribe un título',
    'home.describe_what_happens': 'Describe lo que ocurre',
    'home.description_placeholder': 'Añade una descripción',
    'home.urgency_level': 'Nivel de urgencia',
    'home.low': 'Baja',
    'home.medium': 'Media',
    'home.high': 'Alta',
    'home.add_photos_videos': '¿Quieres añadir fotos o vídeos?',
    'home.select_photos_videos': 'Seleccionar fotos o vídeos',
    'home.add_more_files': 'Añadir más archivos',
    'home.back': 'Atrás',
    'home.next': 'Siguiente',
    'home.publish': 'Publicar',
    'home.step': 'Paso',
    'home.of': 'de',
    'home.take_photo': 'Tomar foto',
    'home.take_video': 'Tomar video',
    'home.select_gallery': 'Seleccionar de galería',
    'home.cancel': 'Cancelar',
    'home.required_field': 'Campo requerido',
    'home.complete_field': 'Completa este campo para continuar.',
    'home.auth_error': 'Token de autenticación no disponible',
    'home.success_created': 'Incidencia creada correctamente',
    'home.error_creating': 'No se pudo crear la incidencia',
    'home.network_error': 'No se pudo conectar con el servidor',
    'home.permission_denied': 'Permiso denegado',
    'home.camera_permission': 'Necesitas dar permiso para usar la cámara',
    
    // MisIncidencias
    'incidents.my_incidents': 'Mis Incidencias',
    'incidents.no_incidents': 'No hay incidencias',
    'incidents.loading': 'Cargando incidencias...',
    'incidents.view_details': 'Ver detalles',
    'incidents.created': 'Creada el',
    'incidents.status': 'Estado',
    'incidents.urgency': 'Urgencia',
    'incidents.type': 'Tipo',
    'incidents.description': 'Descripción',
    'incidents.videos': 'Videos',
    'incidents.images': 'Imágenes',
    'incidents.no_managements': 'No hay gestiones registradas aún',
    'incidents.details': 'Detalles',
    'incidents.managements': 'Gestiones',
    'incidents.chat': 'Chat',
    'incidents.title': 'Título',
    'incidents.attachments': 'Adjuntos',
    'incidents.no_files_provided': 'No se han proporcionado archivos',
    
    // Tipos de incidencia (traducción visual)
    'type.Electricidad': 'Electricidad',
    'type.Fontanería': 'Fontanería',
    'type.Clima': 'Clima',
    'type.Carpintería': 'Carpintería',
    'type.Cerrajería': 'Cerrajería',
    'type.Otros': 'Otros',
    
    // Categorías con traducciones específicas
    'category.Electricidad': 'Electricidad',
    'category.Fontanería': 'Fontanería',
    'category.Clima': 'Clima',
    'category.Carpintería': 'Carpintería',
    'category.Cerrajería': 'Cerrajería',
    'category.Otros': 'Otros',
    
    // Estados
    'status.pending': 'Pendiente',
    'status.pendiente': 'Pendiente',
    'status.en_progreso': 'En proceso',
    'status.en_proceso': 'En proceso',
    'status.resuelta': 'Resuelta',
    'status.resolved': 'Resuelta',
    'status.pressupost_solicitat': 'Presupuesto Solicitado',
    'status.presupuesto_solicitado': 'Presupuesto Solicitado',
    'status.pressupost_aprovat': 'Presupuesto Aprobado',
    'status.presupuesto_aprobado': 'Presupuesto Aprobado',
    'status.pressupost_rebutjat': 'Presupuesto Rechazado',
    'status.presupuesto_rechazado': 'Presupuesto Rechazado',
    'status.treball_iniciat': 'Trabajo Iniciado',
    'status.trabajo_iniciado': 'Trabajo Iniciado',
    'status.treball_finalitzat': 'Trabajo Finalizado',
    'status.trabajo_finalizado': 'Trabajo Finalizado',
    'status.incidencia_tancada': 'Incidencia Cerrada',
    'status.incidencia_cerrada': 'Incidencia Cerrada',
    'status.enviado_departamento': 'Enviado al Departamento',
    'status.enviado_al_departamento': 'Enviado al Departamento',
    'status.enviado_dept_aseguranzas': 'Enviado al Dept. de Aseguranzas',
    'status.enviado_departamento_aseguranzas': 'Enviado al Departamento de Aseguranzas',
    'status.enviat_al_dept_d_assegurances': 'Enviado al Dept. de Aseguranzas',
    'status.enviat_al_departament_d_assegurances': 'Enviado al Departamento de Aseguranzas',
    'status.enviat_al_dept_dassegurances': 'Enviado al Dept. de Aseguranzas',
    'status.pressupost_sol·licitat': 'Presupuesto Solicitado',
    'status.pressupost_sollicitat': 'Presupuesto Solicitado',
    
    // Urgencias
    'urgency.low': 'Baja',
    'urgency.medium': 'Media',
    'urgency.high': 'Alta',
    
    
    // Títulos de pantallas
    'screen.home': 'Inicio',
    'screen.incidents': 'Mis Incidencias',
    'screen.profile': 'Perfil',
    'screen.new_incident': 'Nueva Incidencia',
    'screen.incident_details': 'Detalles de la Incidencia',
    'screen.property_selection': 'Selección de Propiedad',
    'screen.category_selection': 'Selección de Categoría',
    
    // Navegación
    'nav.home': 'Inicio',
    'nav.incidents': 'Incidencias',
    'nav.profile': 'Perfil',
    
    // Mensajes específicos
    'message.incident_created': 'Incidencia creada correctamente',
    'message.incident_updated': 'Incidencia actualizada',
    'message.incident_deleted': 'Incidencia eliminada',
    'message.incident_not_found': 'No se encontró la incidencia',
    'message.property_required': 'Debes seleccionar una propiedad',
    'message.title_required': 'El título es obligatorio',
    'message.description_required': 'La descripción es obligatoria',
    
    // Formularios
    'form.select_property': 'Selecciona una propiedad',
    'form.select_category': 'Selecciona una categoría',
    'form.enter_title': 'Introduce el título',
    'form.enter_description': 'Introduce la descripción',
    'form.select_urgency': 'Selecciona la urgencia',
    'form.add_files': 'Añade archivos (opcional)',
    
    // Acciones específicas
    'action.create_incident': 'Crear Incidencia',
    'action.edit_incident': 'Editar Incidencia',
    'action.delete_incident': 'Eliminar Incidencia',
    'action.view_incident': 'Ver Incidencia',
    'action.close_incident': 'Cerrar Incidencia',
    'action.reopen_incident': 'Reabrir Incidencia',
    
    // Botones comunes
    'button.save': 'Guardar',
    'button.cancel': 'Cancelar',
    'button.close': 'Cerrar',
    'button.add': 'Añadir',
    'button.remove': 'Eliminar',
    'button.search': 'Buscar',
    'button.filter': 'Filtrar',
    'button.clear': 'Limpiar',
    'button.apply': 'Aplicar',
    'button.back': 'Volver',
    'button.next': 'Siguiente',
    'button.previous': 'Anterior',
    'button.submit': 'Enviar',
    'button.reset': 'Reiniciar',
    'button.download': 'Descargar',
    'button.view': 'Ver',
    'button.edit': 'Editar',
    'button.delete': 'Eliminar',
    
    // Mensajes del sistema
    'message.loading': 'Cargando...',
    'message.error': 'Error',
    'message.success': 'Éxito',
    'message.warning': 'Advertencia',
    'message.info': 'Información',
    'message.no_data': 'No hay datos disponibles',
    'message.no_results': 'No se han encontrado resultados',
    'message.session_expired': 'La sesión ha expirado',
    'message.unauthorized': 'No autorizado',
    'message.network_error': 'Error de red',
    
    // Login y Registro
    'auth.login_title': 'Iniciar Sesión',
    'auth.login_subtitle': 'Accede a tu cuenta para gestionar tus incidencias',
    'auth.register_title': 'Crear Cuenta',
    'auth.register_subtitle': 'Regístrate para comenzar a gestionar tus incidencias',
    'auth.email': 'Email',
    'auth.password': 'Contraseña',
    'auth.show_password': 'Mostrar contraseña',
    'auth.hide_password': 'Ocultar contraseña',
    'auth.login_button': 'Iniciar Sesión',
    'auth.register_button': 'Crear Cuenta',
    'auth.login_link': '¿Ya tienes cuenta? Inicia sesión',
    'auth.register_link': '¿No tienes cuenta? Crea una',
    'auth.back': 'Volver',
    'auth.loading': 'Cargando...',
    'auth.error_email_required': 'Por favor, introduce email y contraseña.',
    'auth.error_password_length': 'La contraseña debe tener al menos 6 caracteres.',
    'auth.error_invalid_credentials': 'Credenciales incorrectas.',
    'auth.error_invalid_email': 'Email no registrado.',
    'auth.error_invalid_password': 'Contraseña incorrecta.',
    'auth.error_user_not_found': 'Usuario no encontrado.',
    'auth.error_wrong_password': 'Contraseña incorrecta.',
    'auth.error_email_not_confirmed': 'Email no confirmado.',
    'auth.error_too_many_requests': 'Demasiados intentos. Inténtalo de nuevo más tarde.',
    'auth.error_network': 'Error de red. Inténtalo de nuevo.',
    'auth.error_client_not_found': 'No se ha encontrado un cliente en Cafur con este email.',
    'auth.error_backend_validation': 'Error en la validación.',
    'auth.error_register_backend': 'Error en el registro.',
    'auth.error_loading_properties': 'Error cargando las propiedades.',
    'auth.error_connection': 'Error de conexión. Inténtalo de nuevo.',
    'auth.error_unexpected': 'Error inesperado.',
    'auth.success_login': 'Sesión iniciada correctamente',
    'auth.success_register': 'Cuenta creada correctamente',
    
    // Común
    'common.close': 'Cerrar',
    'common.cancel': 'Cancelar',
    'common.save': 'Guardar',
    'common.loading': 'Cargando...',
    'common.error': 'Error',
    'common.back': 'Volver',
    'common.all': 'Todas',
    'common.yes': 'Sí',
    'common.no': 'No',
    'common.ok': 'De acuerdo',
    'common.confirm': 'Confirmar',
    'common.continue': 'Continuar',
    'common.and': 'y',
  }
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('cat');

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const savedLanguage = await AsyncStorage.getItem('language');
        if (savedLanguage && (savedLanguage === 'cat' || savedLanguage === 'esp')) {
          setLanguage(savedLanguage as Language);
        }
      } catch (error) {
        console.error('Error loading language:', error);
      }
    };
    
    loadLanguage();
  }, []);

  const handleSetLanguage = async (lang: Language) => {
    try {
      setLanguage(lang);
      await AsyncStorage.setItem('language', lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key: string): string => {
    return translations[language][key as keyof typeof translations[typeof language]] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
