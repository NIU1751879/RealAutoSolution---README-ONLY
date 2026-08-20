import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import '../styles/GestionIncidencia.css';
import Layout from '../components/Layout';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useOAuth } from '../hooks/useOAuth';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  ArrowLeftIcon,
  EyeIcon,
  PlusIcon,
  UserGroupIcon,
  PaperClipIcon,
  DocumentTextIcon,
  ClockIcon,
  CogIcon,
  DocumentArrowUpIcon,
  CalendarDaysIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  XCircleIcon,
  PencilSquareIcon,
  XMarkIcon,
  CheckIcon,
  XMarkIcon as XIcon,
  LockClosedIcon,
  GlobeAltIcon,
  PhoneIcon,
  EnvelopeIcon,
  ShieldCheckIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PlayIcon,
  ArrowDownTrayIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { UserIcon, XMarkIcon as XSolid } from '@heroicons/react/24/solid';
import { NotifyPopup } from '../components/NotifyPopup';

interface IncidenciaDetalle {
  incidencia_id: string;
  titulo: string;
  descripcion: string;
  direccion?: string;
  estado: string;
  fecha_creacion: string;
  tipo: string;
  imagen_base64: string;
  urgencia: string;
  archivos?: Array<{ url: string; type: string }>|string|null;
  contrato_direccion?: string | null;
  inquilino_nombre?: string | null;
  inquilino_email?: string | null;
  inquilino_telefono?: string | null;
  aseguranza?: boolean;
}

interface Gestion {
  id: string;
  fecha: string;
  descripcion: string;
  usuario?: string;
  visibility?: string;
}

interface Industrial {
  Codigo_Proveedor: number;
  Empresa: string;
  Actiu: string;
  Industrial_Cafur: string;
  Tipus: string;
  NIF: string;
  Proveedor_Tel1: string | null;
  Proveedor_Mov: string;
  Proveedor_Mail1: string;
}

interface IndustrialAsignado {
  id: number | string;
  incidencia_id: string;
  correo_gestion: string;
  nombre_industrial: string | null;
  correo_industrial: string | null;
  archivos: Record<string, unknown>;
  telefono_industrial: string | null;
  estado?: string; // 'pendiente' | 'aceptado' | 'rechazado'
  created_at: string;
}

interface jsPDFWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

export default function GestionIncidencia() {
  const [mostrarGestion, setMostrarGestion] = useState(false);
  const [mostrarDetalles, setMostrarDetalles] = useState(false);
  const [mostrarProveedores, setMostrarProveedores] = useState(false);
  const [mostrarNuevoPresupuesto, setMostrarNuevoPresupuesto] = useState(false);
  const [mostrarConfirmacionSeguro, setMostrarConfirmacionSeguro] = useState(false);
  const [isClosingConfirmacion, setIsClosingConfirmacion] = useState(false);
  const [isClosingPresupuesto, setIsClosingPresupuesto] = useState(false);
  const [incidencia, setIncidencia] = useState<IncidenciaDetalle | null>(null);
  const [gestiones, setGestiones] = useState<Gestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nuevaGestion, setNuevaGestion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [enviandoSeguro, setEnviandoSeguro] = useState(false);
  const [visibilityOption, setVisibilityOption] = useState('todos');
  const [isClosing, setIsClosing] = useState(false);
  const [industriales, setIndustriales] = useState<Industrial[]>([]);
  const [industrialSeleccionado, setIndustrialSeleccionado] = useState<Industrial | null>(null);
  const [busquedaIndustrial, setBusquedaIndustrial] = useState('');
  const [filtroTipus, setFiltroTipus] = useState('');
  const tipusOptions = useMemo(() => Array.from(new Set((industriales || []).map(i => i.Tipus).filter(Boolean))).map(String).sort((a,b) => a.localeCompare(b)), [industriales]);
  const [filtroOpen, setFiltroOpen] = useState(false);
  const filtroMenuRef = useRef<HTMLDivElement | null>(null);
  const [cargandoIndustriales, setCargandoIndustriales] = useState(false);
  const [industrialesAsignados, setIndustrialesAsignados] = useState<IndustrialAsignado[]>([]);
  const [asignandoIndustrial, setAsignandoIndustrial] = useState(false);
  const [statusMenuOpenId, setStatusMenuOpenId] = useState<string | null>(null);
  const [changingStatusId, setChangingStatusId] = useState<string | null>(null);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);
  const [archivosPorIndustrial, setArchivosPorIndustrial] = useState<Record<string, number>>({});
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState('');
  const [notifyType, setNotifyType] = useState<'success' | 'warning' | 'error' | 'info'>('info');
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [viewerMedia, setViewerMedia] = useState<Array<{ url: string; type: string }>>([]);
  const [videoThumbs, setVideoThumbs] = useState<Record<string, string>>({});
  const [insuranceYes, setInsuranceYes] = useState(false);
  const [insuranceNo, setInsuranceNo] = useState(true); // Default to "No" (true)
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isConfigured: oauthConfigured, iniciarConfiguracionOAuth } = useOAuth();

  const [proveedoresAsignados] = useState<string[]>([]);
  
  // Insurance checkbox handlers
  const handleInsuranceYes = () => {
    console.log('🔍 Debug - handleInsuranceYes ejecutado');
    setInsuranceYes(true);
    setInsuranceNo(false);
  };

  const handleInsuranceNo = () => {
    console.log('🔍 Debug - handleInsuranceNo ejecutado');
    setInsuranceYes(false);
    setInsuranceNo(true);
  };
  
  const cargarIndustrialesAsignados = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Token no encontrado');
      }

      const res = await fetch(`https://appibackend.onrender.com/industriales-asignados/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 404) {
          // No hay industriales asignados
          setIndustrialesAsignados([]);
          return;
        }
        const errorData = await res.json().catch(() => ({ detail: 'Error al cargar industriales asignados' }));
        throw new Error(errorData.detail || 'Error al cargar industriales asignados');
      }

      const result = await res.json();
      console.log('Industriales asignados:', result);
      setIndustrialesAsignados(Array.isArray(result.industriales) ? result.industriales : []);
    } catch (err: unknown) {
      console.error('Error al cargar industriales asignados:', err);
      setIndustrialesAsignados([]);
      const errorMsg = err instanceof Error ? err.message : 'Error al cargar industriales asignados';
      console.error(errorMsg);
    }
  }, [id]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('Token no encontrado');

        // Obtener detalles de incidencia
        const resIncidencia = await fetch(
          `https://appibackend.onrender.com/detalles-incidencia?id_incidencia=${id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const resultIncidencia = await resIncidencia.json();
        if (!resIncidencia.ok) throw new Error(resultIncidencia.detail || 'Error al cargar los datos de la incidencia');

        const enriched = { ...resultIncidencia.incidencia } as IncidenciaDetalle;
        // Enriquecer con datos de PanelScreen si vienen en location.state
        const st = (location.state || {}) as { contratoDireccion?: string; inquilinoNombre?: string; inquilinoEmail?: string };
        if (st?.contratoDireccion) enriched.contrato_direccion = st.contratoDireccion;
        if (st?.inquilinoNombre) enriched.inquilino_nombre = st.inquilinoNombre;
        if (st?.inquilinoEmail) enriched.inquilino_email = st.inquilinoEmail;
        setIncidencia(enriched);

        // Initialize insurance checkboxes based on database value
        // If aseguranza field exists and is true, set Yes checked, otherwise default to No
        if (enriched.aseguranza === true) {
          setInsuranceYes(true);
          setInsuranceNo(false);
        } else {
          setInsuranceYes(false);
          setInsuranceNo(true);
        }

        // Obtener gestiones
        const resGestiones = await fetch(
          `https://appibackend.onrender.com/historial-gestiones/${id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (resGestiones.status === 404) {
          // No hay gestiones, ponemos array vacío y no error
          setGestiones([]);
        } else {
          const resultGestiones = await resGestiones.json();
          if (!resGestiones.ok) throw new Error(resultGestiones.detail || 'Error al cargar las gestiones');
          
          // Mapear visible_para a visibility para todas las gestiones
          const gestionesConVisibility = (resultGestiones.gestiones || []).map((gestion: Gestion & { visible_para?: string }) => ({
            ...gestion,
            visibility: gestion.visible_para || gestion.visibility || 'todos'
          }));
          
          setGestiones(gestionesConVisibility);
        }

        // Obtener industriales asignados
        await cargarIndustrialesAsignados();

        } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Error desconocido');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, cargarIndustrialesAsignados, location.state]);

  const cargarIndustriales = async () => {
    setCargandoIndustriales(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Token no encontrado');
      }

      const res = await fetch('https://appibackend.onrender.com/industriales', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: 'Error al cargar los industriales' }));
        throw new Error(errorData.detail || 'Error al cargar los industriales');
      }

      const result = await res.json();
      console.log('Respuesta de industriales:', result);
      console.log('Industriales:', result.industriales);
      setIndustriales(Array.isArray(result.industriales) ? result.industriales : []);
    } catch (err: unknown) {
      console.error('Error al cargar industriales:', err);
      setIndustriales([]);
      // Mostrar error de forma más sutil
      const errorMsg = err instanceof Error ? err.message : 'Error al cargar proveedores';
      console.error(errorMsg);
    } finally {
      setCargandoIndustriales(false);
    }
  };

  const handleAsignarIndustrial = async () => {
    if (!industrialSeleccionado) return;

    setAsignandoIndustrial(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');

      const correoGestion = localStorage.getItem('email') || 'gestion@bimatro.com';

      // Generar PDF para adjuntar al email
      const pdfBlob = await generarPDFBlob();
      
      // Convertir PDF a base64 para enviar
      const pdfBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(pdfBlob);
      });

      // 1. Asignar el industrial
      const res = await fetch('https://appibackend.onrender.com/asignar-industrial', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          correo_gestion: correoGestion,
          nombre_industrial: industrialSeleccionado.Empresa,
          correo_industrial: industrialSeleccionado.Proveedor_Mail1,
          archivos: {},
          telefono_industrial: industrialSeleccionado.Proveedor_Mov,
          // Datos planos del inquilino requeridos por backend
          inquilino_nombre: incidencia?.inquilino_nombre || null,
          inquilino_email: incidencia?.inquilino_email || null,
          inquilino_telefono: incidencia?.inquilino_telefono || null,
          pdf_adjunto: {
            nombre: `Incidencia_${incidencia?.titulo.replace(/[^a-z0-9]/gi, '_')}.pdf`,
            contenido: pdfBase64,
            tipo: 'application/pdf'
          }
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Error al asignar industrial');

      // Mostrar resultado de envío de correo al industrial
      if (typeof result?.email_industrial === 'string') {
        if (result.email_industrial === 'enviado') {
          setNotifyType('success');
          setNotifyMsg(t('notify.provider_email_sent'));
          setNotifyOpen(true);
        } else if (result.email_industrial === 'error') {
          setNotifyType('warning');
          setNotifyMsg(t('notify.provider_email_failed'));
          setNotifyOpen(true);
        }
      }

      // 2. Crear gestión automática
      const nombreIndustrial = industrialSeleccionado.Empresa || 'proveedor';
      const resGestion = await fetch('https://appibackend.onrender.com/nueva-gestion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          descripcion: `S'ha demanat un nou pressupost a ${nombreIndustrial}`,
          visibility: 'todos'
        }),
      });

      const resultGestion = await resGestion.json();
      if (!resGestion.ok) throw new Error(resultGestion.detail || 'Error al crear la gestión');

      // 3. Cambiar estado de la incidencia
      const resEstado = await fetch('https://appibackend.onrender.com/cambiar-estado', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          nuevo_estado: 'Pressupost Sol·licitat',
        }),
      });

      if (!resEstado.ok) {
        const errorEstado = await resEstado.json();
        throw new Error(errorEstado.detail || 'Error al cambiar el estado');
      }

      // Actualizar estados locales
      setIncidencia(prev => prev ? { ...prev, estado: 'Pressupost Sol·licitat' } : null);
      setGestiones((prev) => [resultGestion.gestion, ...prev]);
      
      // Actualizar lista de industriales asignados
      await cargarIndustrialesAsignados();
      
      // Cerrar popup
      handleCerrarPresupuesto();
      
      if (typeof result?.email_industrial !== 'string') {
        setNotifyType('success');
        setNotifyMsg(t('notify.provider_assigned'));
        setNotifyOpen(true);
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Error al asignar industrial';
      alert(errorMsg);
    } finally {
      setAsignandoIndustrial(false);
    }
  };

  const handleToggleStatusMenu = (idIndustrialAsignado: string) => {
    setStatusMenuOpenId(prev => prev === idIndustrialAsignado ? null : idIndustrialAsignado);
  };

  const handleCambiarEstadoIndustrial = async (
    nuevoEstado: 'pendiente' | 'aceptado' | 'rechazado',
    item: IndustrialAsignado
  ) => {
    try {
      setChangingStatusId(String(item.id));
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');

      const res = await fetch('https://appibackend.onrender.com/cambiar-estado-industrial', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          industrial_asignado_id: typeof item.id === 'string' ? parseInt(item.id, 10) : item.id,
          nuevo_estado: nuevoEstado
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Error al cambiar el estado');

      setIndustrialesAsignados(prev => prev.map(p => p.id === item.id ? { ...p, estado: nuevoEstado } : p));

      // Crear gestión pública cuando se acepta o se rechaza
      if (nuevoEstado === 'aceptado' || nuevoEstado === 'rechazado') {
        const descripcion = nuevoEstado === 'aceptado'
          ? `S'ha acceptat el pressupost de ${item.nombre_industrial || 'proveïdor'}`
          : `S'ha rebutjat el pressupost de ${item.nombre_industrial || 'proveïdor'}`;

        const resGestion = await fetch('https://appibackend.onrender.com/nueva-gestion', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            incidencia_id: id,
            descripcion,
            visibility: 'todos'
          }),
        });

        const resultGestion = await resGestion.json();
        if (!resGestion.ok) throw new Error(resultGestion.detail || 'Error al crear la gestión');
        setGestiones(prev => [resultGestion.gestion, ...prev]);
      }

      // Actualizar el estado global de la incidencia según el conjunto de presupuestos
      // Regla:
      // - Si existe algún presupuesto aceptado => "Pressupost Acceptat"
      // - Si no hay aceptados y tampoco hay pendientes => "Pressupost Rebutjat"
      // - En otro caso (queda alguno pendiente) => "Pressupost Sol·licitat"
      const updatedEstados = (industrialesAsignados || []).map(p => (
        p.id === item.id ? nuevoEstado : (p.estado || 'pendiente')
      ));

      let nuevoEstadoIncidencia: string = 'Pressupost Sol·licitat';
      if (updatedEstados.includes('aceptado')) {
        nuevoEstadoIncidencia = 'Pressupost Acceptat';
      } else if (!updatedEstados.some(s => s === 'pendiente' || s === 'aceptado')) {
        nuevoEstadoIncidencia = 'Pressupost Rebutjat';
      }

      if (incidencia?.estado !== nuevoEstadoIncidencia) {
        const resEstadoGlobal = await fetch('https://appibackend.onrender.com/cambiar-estado', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            incidencia_id: id,
            nuevo_estado: nuevoEstadoIncidencia,
          }),
        });

        if (!resEstadoGlobal.ok) {
          const errorEstado = await resEstadoGlobal.json();
          throw new Error(errorEstado.detail || 'Error al cambiar el estado global de la incidencia');
        }

        setIncidencia(prev => prev ? { ...prev, estado: nuevoEstadoIncidencia } : prev);
      }

      setStatusMenuOpenId(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setChangingStatusId(null);
    }
  };

  // Cerrar menú al hacer click fuera o pulsar Esc
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!statusMenuOpenId) return;
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpenId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && statusMenuOpenId) setStatusMenuOpenId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [statusMenuOpenId]);

  // Cerrar menú de filtro al hacer click fuera o pulsar Esc
  useEffect(() => {
    const handleClickOutsideFiltro = (e: MouseEvent) => {
      if (!filtroOpen) return;
      if (filtroMenuRef.current && !filtroMenuRef.current.contains(e.target as Node)) {
        setFiltroOpen(false);
      }
    };
    const handleKeyDownFiltro = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && filtroOpen) setFiltroOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutsideFiltro);
    document.addEventListener('keydown', handleKeyDownFiltro);
    return () => {
      document.removeEventListener('mousedown', handleClickOutsideFiltro);
      document.removeEventListener('keydown', handleKeyDownFiltro);
    };
  }, [filtroOpen]);

  const handleVisibilityChange = (option: string) => {
    setVisibilityOption(option);
  };

  // Genera miniatura de vídeo (dataURL) usando canvas
  const generarMiniaturaVideo = useCallback(async (url: string): Promise<string | null> => {
    return new Promise((resolve) => {
      try {
        const video = document.createElement('video');
        // Intentar CORS; si el servidor no permite, caerá a null
        video.crossOrigin = 'anonymous';
        video.preload = 'auto';
        video.muted = true;
        video.src = url;

        const onLoaded = () => {
          try {
            const canvas = document.createElement('canvas');
            const w = video.videoWidth || 320;
            const h = video.videoHeight || 180;
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.drawImage(video, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg');
            resolve(dataUrl);
          } catch {
            resolve(null);
          }
        };

        const onError = () => resolve(null);

        // Avanza a 0.1s para obtener frame
        video.addEventListener('loadeddata', onLoaded, { once: true });
        video.addEventListener('error', onError, { once: true });
        // fallback por si 'loadeddata' no dispara
        setTimeout(() => resolve(null), 4000);
        // Algunas plataformas requieren esperar a metadata y luego seek
        video.addEventListener('loadedmetadata', () => {
          try { video.currentTime = Math.min(0.1, (video.duration || 1) / 10); } catch {
            // Ignorar errores de seek
          }
        }, { once: true });
      } catch {
        // No se pudo crear/generar miniatura
        resolve(null);
      }
    });
  }, []);

  // Cuando abrimos detalles, pre-generar miniaturas de vídeos
  useEffect(() => {
    if (!mostrarDetalles || !incidencia) return;
    let media: Array<{ url: string; type: string }> = [];
    try {
      if (Array.isArray(incidencia.archivos)) media = incidencia.archivos as Array<{ url: string; type: string }>;
      else if (typeof incidencia.archivos === 'string') media = JSON.parse(incidencia.archivos || '[]');
    } catch {
      // Ignorar errores de parseo
    }
    const videos = media.filter(m => m && m.type === 'video');
    if (videos.length === 0) return;
    (async () => {
      const updates: Record<string, string> = {};
      for (const v of videos) {
        if (!videoThumbs[v.url]) {
          const thumb = await generarMiniaturaVideo(v.url);
          if (thumb) updates[v.url] = thumb;
        }
      }
      if (Object.keys(updates).length > 0) {
        setVideoThumbs(prev => ({ ...prev, ...updates }));
      }
    })();
  }, [mostrarDetalles, incidencia, generarMiniaturaVideo, videoThumbs]);

  const handleAñadirArchivoIndustrial = (industrialId: string | number, event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const key = String(industrialId);
    setArchivosPorIndustrial(prev => ({
      ...prev,
      [key]: (prev[key] || 0) + files.length
    }));
    // Reset input value to allow re-adding same file if needed
    event.target.value = '';
  };

  const handleCerrarGestion = () => {
    setIsClosing(true);
    setTimeout(() => {
      setMostrarGestion(false);
      setIsClosing(false);
      setNuevaGestion('');
      // No resetear visibilityOption para mantener la selección del usuario
    }, 300);
  };

  const handleCerrarConfirmacion = () => {
    setIsClosingConfirmacion(true);
    setTimeout(() => {
      setMostrarConfirmacionSeguro(false);
      setIsClosingConfirmacion(false);
    }, 300);
  };

  const handleCerrarPresupuesto = () => {
    setIsClosingPresupuesto(true);
    setTimeout(() => {
      setMostrarNuevoPresupuesto(false);
      setIsClosingPresupuesto(false);
      setIndustrialSeleccionado(null);
      setBusquedaIndustrial('');
    }, 300);
  };

  const handleGuardarGestion = async () => {
    if (!nuevaGestion.trim()) return;

    setGuardando(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');

      // Si no se selecciona "interno", se envía "todos" por defecto
      const visibility = visibilityOption === 'interno' ? 'interno' : 'todos';

      const res = await fetch('https://appibackend.onrender.com/nueva-gestion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          descripcion: nuevaGestion,
          visibility: visibility
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Error al guardar la gestión');

      // Mapear el campo visible_para del backend a visibility para el frontend
      const gestionConVisibility = {
        ...result.gestion,
        visibility: result.gestion.visible_para || result.gestion.visibility || 'todos'
      };

      // Añadir la nueva gestión al estado local (al inicio)
      setGestiones((prev) => [gestionConVisibility, ...prev]);
      handleCerrarGestion();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setGuardando(false);
    }
  };

  const handleEnviarSeguro = async () => {
    console.log('🔍 Debug - insuranceYes:', insuranceYes);
    console.log('🔍 Debug - insuranceNo:', insuranceNo);
    
    setEnviandoSeguro(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');
      
      // Verificar si OAuth está configurado
      if (!oauthConfigured) {
        const confirmar = window.confirm(
          'Para enviar correos a aseguradoras necesitas configurar OAuth primero.\n\n' +
          '¿Deseas configurarlo ahora? Serás redirigido a Microsoft para autorizar la aplicación.'
        );
        
        if (confirmar) {
          await iniciarConfiguracionOAuth();
        }
        return;
      }

      // Generar PDF para adjuntar al email
      const pdfBlob = await generarPDFBlob();
      
      // Convertir PDF a base64 para enviar
      const pdfBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(pdfBlob);
      });

      // Enviar email a aseguradoras usando OAuth
      const emailResponse = await fetch('https://appibackend.onrender.com/enviar-email-aseguranza', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          destinatario_aseguranza: 'ignorado@ejemplo.com', // Se ignora en el backend
          asunto_aseguranza: incidencia?.titulo || 'Nueva incidencia',
          mensaje_aseguranza: incidencia?.descripcion || '',
          incidencia_id: id,
          adjuntos: [{
            nombre: `Incidencia_${incidencia?.titulo.replace(/[^a-z0-9]/gi, '_')}.pdf`,
            contenido: pdfBase64,
            tipo: 'application/pdf'
          }]
        }),
      });

      const emailResult = await emailResponse.json();
      
      if (!emailResponse.ok) {
        // Si el error es por token OAuth no configurado, ofrecer configurarlo
        if (emailResult.detail?.includes('OAuth') || emailResult.detail?.includes('token')) {
          const confirmar = window.confirm(
            'El token OAuth ha expirado o no está configurado.\n\n' +
            '¿Deseas configurarlo nuevamente?'
          );
          
          if (confirmar) {
            await iniciarConfiguracionOAuth();
          }
          return;
        }
        
        throw new Error(emailResult.detail || 'Error al enviar email a aseguradoras');
      }

      console.log('✅ Email enviado a aseguradoras:', emailResult);
      // Popup de confirmación (restaurado)
      setNotifyType('success');
      setNotifyMsg(t('gestion.insurance_sent'));
      setNotifyOpen(true);

      // Crear gestión
      const resGestion = await fetch('https://appibackend.onrender.com/nueva-gestion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          descripcion: t('gestion.insurance_sent'),
          visibility: 'todos' // Gestión automática, visible para todos
        }),
      });

      const resultGestion = await resGestion.json();
      if (!resGestion.ok) throw new Error(resultGestion.detail || 'Error al enviar al seguro');

      // Cambiar estado de la incidencia
      console.log('🔍 Debug - Enviando aseguranza_input:', insuranceYes);
      const resEstado = await fetch('https://appibackend.onrender.com/cambiar-estado', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          nuevo_estado: t('gestion.insurance_state'),
          aseguranza_input: insuranceYes
        }),
      });

      if (!resEstado.ok) {
        const errorEstado = await resEstado.json();
        throw new Error(errorEstado.detail || 'Error al cambiar el estado');
      }


      // Actualizar estado local
      setIncidencia(prev => prev ? { 
        ...prev, 
        estado: t('gestion.insurance_state'),
        aseguranza: insuranceYes 
      } : null);
      setGestiones((prev) => [resultGestion.gestion, ...prev]);
      // Notificado arriba al enviar email
      
      // (sin alert) — ya se notifica por UI
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setEnviandoSeguro(false);
    }
  };

  const handleInsuranceAction = async (action: 'accept' | 'reject') => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');

      const descripcion = action === 'accept' 
        ? t('gestion.insurance_accepted')
        : t('gestion.insurance_rejected');

      const nuevoEstado = action === 'accept'
        ? t('gestion.insurance_accepted_state')
        : t('gestion.insurance_rejected_state');

      // Crear gestión
      const resGestion = await fetch('https://appibackend.onrender.com/nueva-gestion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          descripcion: descripcion,
          visibility: 'todos' // Gestión automática, visible para todos
        }),
      });

      const resultGestion = await resGestion.json();
      if (!resGestion.ok) throw new Error(resultGestion.detail || 'Error al guardar la gestión');

      // Cambiar estado de la incidencia
      const resEstado = await fetch('https://appibackend.onrender.com/cambiar-estado', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          incidencia_id: id,
          nuevo_estado: nuevoEstado,
        }),
      });

      if (!resEstado.ok) {
        const errorEstado = await resEstado.json();
        throw new Error(errorEstado.detail || 'Error al cambiar el estado');
      }

      // Actualizar estado local
      setIncidencia(prev => prev ? { ...prev, estado: nuevoEstado } : null);
      setGestiones((prev) => [resultGestion.gestion, ...prev]);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error desconocido');
    }
  };

  const generarPDFBlob = async (): Promise<Blob> => {
    if (!incidencia) throw new Error('No hay incidencia cargada');

    const doc = new jsPDF() as jsPDFWithAutoTable;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let currentY = 20;

    // Función auxiliar para añadir nueva página si es necesario
    const checkPageBreak = (requiredSpace: number) => {
      if (currentY + requiredSpace > pageHeight - 20) {
        doc.addPage();
        currentY = 20;
        return true;
      }
      return false;
    };

    // Encabezado minimalista
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, pageWidth, 25, 'F');
    
    doc.setTextColor(31, 41, 55);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text("Incidència", 14, 15);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(`Generat: ${new Date().toLocaleDateString('ca-ES')}`, pageWidth - 14, 15, { align: 'right' });

    currentY = 35;

    // 1. Título de la incidencia
    doc.setTextColor(17, 24, 39);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(incidencia.titulo, 14, currentY);
    currentY += 12;

    // 2. Descripción
    if (incidencia.descripcion) {
      checkPageBreak(30);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(55, 65, 81);
      doc.text('Descripció', 14, currentY);
      currentY += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(17, 24, 39);
      const descripcionLineas = doc.splitTextToSize(
        incidencia.descripcion,
        pageWidth - 28
      );
      doc.text(descripcionLineas, 14, currentY);
      currentY += descripcionLineas.length * 4.5 + 15;
    }

    // 3. Dades de la incidència
    checkPageBreak(30);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(55, 65, 81);
    doc.text('Dades de la incidència', 14, currentY);
    currentY += 8;

    const datosBasicos = [
      ['Estat', incidencia.estado],
      ['Tipus', incidencia.tipo],
      ['Urgència', incidencia.urgencia || 'No especificat'],
      ['Adreça', incidencia.contrato_direccion || incidencia.direccion || 'No especificat'],
      ['Data de creació', new Date(incidencia.fecha_creacion).toLocaleString('ca-ES')],
    ];

    autoTable(doc, {
      startY: currentY,
      head: [],
      body: datosBasicos,
      theme: 'plain',
      styles: { 
        fontSize: 10, 
        cellPadding: 4,
        lineColor: [229, 231, 235],
        lineWidth: 0.5
      },
      columnStyles: {
        0: { 
          fontStyle: 'bold', 
          fillColor: [249, 250, 251], 
          cellWidth: 40,
          textColor: [55, 65, 81]
        },
        1: { 
          cellWidth: 'auto',
          textColor: [17, 24, 39]
        }
      },
      margin: { left: 14, right: 14 },
      tableLineColor: [229, 231, 235]
    });

    currentY = (doc.lastAutoTable?.finalY || currentY) + 15;

    // 4. Dades de l'inquilí
    if (incidencia.inquilino_nombre || incidencia.inquilino_email) {
      checkPageBreak(30);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(55, 65, 81);
      doc.text("Dades de l'inquilí", 14, currentY);
      currentY += 8;

      const datosInquilino = [] as Array<[string, string]>;
      if (incidencia.inquilino_nombre) datosInquilino.push(['Nom', incidencia.inquilino_nombre]);
      if (incidencia.inquilino_email) datosInquilino.push(['Email', incidencia.inquilino_email]);
      if (incidencia.inquilino_telefono) datosInquilino.push(['Telèfon', incidencia.inquilino_telefono]);

      autoTable(doc, {
        startY: currentY,
        body: datosInquilino,
        theme: 'plain',
        styles: { 
          fontSize: 10, 
          cellPadding: 4,
          lineColor: [229, 231, 235],
          lineWidth: 0.5
        },
        columnStyles: {
          0: { 
            fontStyle: 'bold', 
            fillColor: [249, 250, 251], 
            cellWidth: 40,
            textColor: [55, 65, 81]
          },
          1: { 
            cellWidth: 'auto',
            textColor: [17, 24, 39]
          }
        },
        margin: { left: 14, right: 14 },
        tableLineColor: [229, 231, 235]
      });

      currentY = (doc.lastAutoTable?.finalY || currentY) + 15;
    }

    // 5. Arxius adjunts (última sección) - Forzar nueva página
    let media: Array<{ url: string; type: string }> = [];
    try {
      if (Array.isArray(incidencia.archivos)) {
        media = incidencia.archivos as Array<{ url: string; type: string }>;
      } else if (typeof incidencia.archivos === 'string') {
        media = JSON.parse(incidencia.archivos || '[]');
      }
    } catch {
      // Ignore parsing errors
    }

    if (media.length > 0 || incidencia.imagen_base64) {
      // Forzar nueva página para archivos adjuntos
      doc.addPage();
      currentY = 20;
      
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(55, 65, 81);
      doc.text('Arxius adjunts', 14, currentY);
      currentY += 8;
      
      // Construir lista unificada de ítems (imatges i vídeos)
      const unifiedItems: Array<{ kind: 'image' | 'video'; url: string }> = [];
      media.forEach(m => unifiedItems.push({ kind: m.type === 'video' ? 'video' : 'image', url: m.url }));
      if (unifiedItems.length === 0 && incidencia.imagen_base64) {
        unifiedItems.push({ kind: 'image', url: `data:image/png;base64,${incidencia.imagen_base64}` });
      }

      // Render en dues columnes con mejor diseño
      const gapX = 12;
      const cardHeight = 60;
      const cardWidth = Math.floor((pageWidth - 28 - gapX) / 2);
      let colIndex = 0;
      let rowStartY = currentY;

      for (let i = 0; i < unifiedItems.length; i++) {
        const item = unifiedItems[i];
        const x = 14 + colIndex * (cardWidth + gapX);
        const y = rowStartY;

        // Salt de pàgina si no hi ha espai per a una nova fila
        if (colIndex === 0) {
          checkPageBreak(cardHeight + 20);
          rowStartY = currentY;
        }

        if (item.kind === 'image') {
          try {
            // Càrrega d'imatge
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            await new Promise((resolve, reject) => {
              img.onload = resolve;
              img.onerror = reject;
              img.src = item.url;
            });

            // Fit amb aspect ratio dins la targeta
            const maxW = cardWidth;
            const maxH = cardHeight;
            let w = img.width;
            let h = img.height;
            if (w > maxW) { h = (h * maxW) / w; w = maxW; }
            if (h > maxH) { w = (w * maxH) / h; h = maxH; }

            const offsetX = x + (cardWidth - w) / 2;
            const offsetY = y + (cardHeight - h) / 2;
            doc.addImage(img, 'JPEG', offsetX, offsetY, w, h);
          } catch {
            // Si falla, dibuixar marc buit
            doc.setDrawColor(209, 213, 219);
            doc.setFillColor(249, 250, 251);
            doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'FD');
            doc.setTextColor(107, 114, 128);
            doc.setFontSize(9);
            doc.text('Imatge no disponible', x + cardWidth / 2, y + cardHeight / 2, { align: 'center' });
          }
        } else {
          // Targeta de vídeo simple sin iconos
          doc.setDrawColor(209, 213, 219);
          doc.setFillColor(249, 250, 251);
          doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'FD');
          
          // Text descriptivo centrado
          doc.setFontSize(10);
          doc.setTextColor(75, 85, 99);
          doc.setFont('helvetica', 'normal');
          doc.text('Vídeo', x + cardWidth / 2, y + cardHeight / 2 - 2, { align: 'center' });
          
          // Text de descarga
          doc.setFontSize(8);
          doc.setTextColor(107, 114, 128);
          doc.text('Clic per descarregar', x + cardWidth / 2, y + cardHeight / 2 + 8, { align: 'center' });
          
          // Enllaç sobre tota la targeta
          doc.link(x, y, cardWidth, cardHeight, { url: item.url });
        }

        // Avanç de columna/fila
        if (colIndex === 1) {
          colIndex = 0;
          rowStartY += cardHeight + 20;
          currentY = rowStartY;
        } else {
          colIndex = 1;
        }
      }
      
      // Si queda una targeta en la fila (colIndex=1), moure el cursor sota la fila
      if (colIndex === 1) {
        currentY = rowStartY + cardHeight + 20;
      }
    }

    // Pie de página minimalista
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175);
      doc.text(
        `${i} / ${totalPages}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: 'center' }
      );
      doc.text(
        'Bimatro',
        pageWidth - 14,
        pageHeight - 8,
        { align: 'right' }
      );
    }

    // Devolver como blob
    return doc.output('blob');
  };

  const generarPDF = async () => {
    if (!incidencia) return;

    try {
      const doc = new jsPDF() as jsPDFWithAutoTable;
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let currentY = 20;

      // Función auxiliar para añadir nueva página si es necesario
      const checkPageBreak = (requiredSpace: number) => {
        if (currentY + requiredSpace > pageHeight - 20) {
          doc.addPage();
          currentY = 20;
          return true;
        }
        return false;
      };

      // Encabezado minimalista
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, pageWidth, 25, 'F');
      
      doc.setTextColor(31, 41, 55);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text("Incidència", 14, 15);
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(107, 114, 128);
      doc.text(`Generat: ${new Date().toLocaleDateString('ca-ES')}`, pageWidth - 14, 15, { align: 'right' });

      currentY = 35;

      // 1. Título de la incidencia
      doc.setTextColor(17, 24, 39);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(incidencia.titulo, 14, currentY);
      currentY += 12;

      // 2. Descripción
      if (incidencia.descripcion) {
        checkPageBreak(30);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(55, 65, 81);
        doc.text('Descripció', 14, currentY);
        currentY += 8;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(17, 24, 39);
        const descripcionLineas = doc.splitTextToSize(
          incidencia.descripcion,
          pageWidth - 28
        );
        doc.text(descripcionLineas, 14, currentY);
        currentY += descripcionLineas.length * 4.5 + 15;
      }

      // 3. Dades de la incidència
      checkPageBreak(30);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(55, 65, 81);
      doc.text('Dades de la incidència', 14, currentY);
      currentY += 8;

      const datosBasicos = [
        ['Estat', incidencia.estado],
        ['Tipus', incidencia.tipo],
        ['Urgència', incidencia.urgencia || 'No especificat'],
        ['Adreça', incidencia.contrato_direccion || incidencia.direccion || 'No especificat'],
        ['Data de creació', new Date(incidencia.fecha_creacion).toLocaleString('ca-ES')],
      ];

      autoTable(doc, {
        startY: currentY,
        head: [],
        body: datosBasicos,
        theme: 'plain',
        styles: { 
          fontSize: 10, 
          cellPadding: 4,
          lineColor: [229, 231, 235],
          lineWidth: 0.5
        },
        columnStyles: {
          0: { 
            fontStyle: 'bold', 
            fillColor: [249, 250, 251], 
            cellWidth: 40,
            textColor: [55, 65, 81]
          },
          1: { 
            cellWidth: 'auto',
            textColor: [17, 24, 39]
          }
        },
        margin: { left: 14, right: 14 },
        tableLineColor: [229, 231, 235]
      });

      currentY = (doc.lastAutoTable?.finalY || currentY) + 15;

      // 4. Dades de l'inquilí
      if (incidencia.inquilino_nombre || incidencia.inquilino_email) {
        checkPageBreak(30);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(55, 65, 81);
        doc.text("Dades de l'inquilí", 14, currentY);
        currentY += 8;

        const datosInquilino = [] as Array<[string, string]>;
        if (incidencia.inquilino_nombre) datosInquilino.push(['Nom', incidencia.inquilino_nombre]);
        if (incidencia.inquilino_email) datosInquilino.push(['Email', incidencia.inquilino_email]);
        if (incidencia.inquilino_telefono) datosInquilino.push(['Telèfon', incidencia.inquilino_telefono]);

        autoTable(doc, {
          startY: currentY,
          body: datosInquilino,
          theme: 'plain',
          styles: { 
            fontSize: 10, 
            cellPadding: 4,
            lineColor: [229, 231, 235],
            lineWidth: 0.5
          },
          columnStyles: {
            0: { 
              fontStyle: 'bold', 
              fillColor: [249, 250, 251], 
              cellWidth: 40,
              textColor: [55, 65, 81]
            },
            1: { 
              cellWidth: 'auto',
              textColor: [17, 24, 39]
            }
          },
          margin: { left: 14, right: 14 },
          tableLineColor: [229, 231, 235]
        });

        currentY = (doc.lastAutoTable?.finalY || currentY) + 15;
      }

      // (Se omiten historial de gestiones y proveedores asignados en el PDF)

      // Arxius aportats (imatges i vídeos)
      let media: Array<{ url: string; type: string }> = [];
      try {
        if (Array.isArray(incidencia.archivos)) {
          media = incidencia.archivos as Array<{ url: string; type: string }>;
        } else if (typeof incidencia.archivos === 'string') {
          media = JSON.parse(incidencia.archivos || '[]');
        }
      } catch (error) {
        console.warn('Error parsing archivos:', error);
        // Ignore parsing errors
      }
      
      console.log('Media files found:', media.length);
      console.log('Has imagen_base64:', !!incidencia.imagen_base64);

      // 5. Arxius adjunts (última sección) - Forzar nueva página
      if (media.length > 0 || incidencia.imagen_base64) {
        // Forzar nueva página para archivos adjuntos
        doc.addPage();
        currentY = 20;
        
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(55, 65, 81);
        doc.text('Arxius adjunts', 14, currentY);
        currentY += 8;
        
        // Construir lista unificada de ítems (imatges i vídeos)
        const unifiedItems: Array<{ kind: 'image' | 'video'; url: string }> = [];
        media.forEach(m => unifiedItems.push({ kind: m.type === 'video' ? 'video' : 'image', url: m.url }));
        
        // Siempre incluir la imagen base64 si existe
        if (incidencia.imagen_base64) {
          unifiedItems.push({ kind: 'image', url: `data:image/png;base64,${incidencia.imagen_base64}` });
        }
        
        console.log('Total unified items to render:', unifiedItems.length);

        // Render en dues columnes con mejor diseño
        const gapX = 12;
        const cardHeight = 60;
        const cardWidth = Math.floor((pageWidth - 28 - gapX) / 2);
        let colIndex = 0;
        let rowStartY = currentY;

        for (let i = 0; i < unifiedItems.length; i++) {
          const item = unifiedItems[i];
          const x = 14 + colIndex * (cardWidth + gapX);
          const y = rowStartY;

          // Salt de pàgina si no hi ha espai per a una nova fila
          if (colIndex === 0) {
            checkPageBreak(cardHeight + 20);
            rowStartY = currentY;
          }

          if (item.kind === 'image') {
            try {
              // Càrrega d'imatge
              const img = new Image();
              img.crossOrigin = 'Anonymous';
              await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
                img.src = item.url;
              });

              // Fit amb aspect ratio dins la targeta
              const maxW = cardWidth;
              const maxH = cardHeight;
              let w = img.width;
              let h = img.height;
              if (w > maxW) { h = (h * maxW) / w; w = maxW; }
              if (h > maxH) { w = (w * maxH) / h; h = maxH; }

              const offsetX = x + (cardWidth - w) / 2;
              const offsetY = y + (cardHeight - h) / 2;
              doc.addImage(img, 'JPEG', offsetX, offsetY, w, h);
            } catch {
              // Si falla, dibuixar marc buit
              doc.setDrawColor(209, 213, 219);
              doc.setFillColor(249, 250, 251);
              doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'FD');
              doc.setTextColor(107, 114, 128);
              doc.setFontSize(9);
              doc.text('Imatge no disponible', x + cardWidth / 2, y + cardHeight / 2, { align: 'center' });
            }
          } else {
            // Targeta de vídeo simple sin iconos
            doc.setDrawColor(209, 213, 219);
            doc.setFillColor(249, 250, 251);
            doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'FD');
            
            // Text descriptivo centrado
            doc.setFontSize(10);
            doc.setTextColor(75, 85, 99);
            doc.setFont('helvetica', 'normal');
            doc.text('Vídeo', x + cardWidth / 2, y + cardHeight / 2 - 2, { align: 'center' });
            
            // Text de descarga
            doc.setFontSize(8);
            doc.setTextColor(107, 114, 128);
            doc.text('Clic per descarregar', x + cardWidth / 2, y + cardHeight / 2 + 8, { align: 'center' });
            
            // Enllaç sobre tota la targeta
            doc.link(x, y, cardWidth, cardHeight, { url: item.url });
          }

          // Avanç de columna/fila
          if (colIndex === 1) {
            colIndex = 0;
            rowStartY += cardHeight + 20;
            currentY = rowStartY;
          } else {
            colIndex = 1;
          }
        }
        
        // Si queda una targeta en la fila (colIndex=1), moure el cursor sota la fila
        if (colIndex === 1) {
          currentY = rowStartY + cardHeight + 20;
        }
      }

      // Pie de página minimalista
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(156, 163, 175);
        doc.text(
          `${i} / ${totalPages}`,
          pageWidth / 2,
          pageHeight - 8,
          { align: 'center' }
        );
        doc.text(
          'Bimatro',
          pageWidth - 14,
          pageHeight - 8,
          { align: 'right' }
        );
      }

      // Descargar PDF
      doc.save(`Incidencia_${incidencia.titulo.replace(/[^a-z0-9]/gi, '_')}_${new Date().getTime()}.pdf`);

      // Notificar éxito
      setNotifyType('success');
      setNotifyMsg('PDF generado correctamente');
      setNotifyOpen(true);
    } catch (error) {
      console.error('Error al generar PDF:', error);
      setNotifyType('error');
      setNotifyMsg('Error al generar el PDF');
      setNotifyOpen(true);
    }
  };

  // Derivar estado de aseguradora a partir del historial de gestiones
  // Prioridad: aceptado > rechazado > enviado
  const insuranceStatusMemo = useMemo<null | 'sent' | 'accepted' | 'rejected'>(() => {
    if (!gestiones || gestiones.length === 0) return null;
    const textSent = t('gestion.insurance_sent');
    const textAccepted = t('gestion.insurance_accepted');
    const textRejected = t('gestion.insurance_rejected');

    let latest: { status: 'sent' | 'accepted' | 'rejected'; fecha: number } | null = null;
    for (const g of gestiones) {
      if (!g || typeof g.descripcion !== 'string' || !g.fecha) continue;
      const fechaMs = new Date(g.fecha).getTime();
      const desc = g.descripcion;
      let match: 'sent' | 'accepted' | 'rejected' | null = null;
      if (desc.includes(textAccepted)) match = 'accepted';
      else if (desc.includes(textRejected)) match = 'rejected';
      else if (desc.includes(textSent)) match = 'sent';
      if (match) {
        if (!latest || fechaMs > latest.fecha) {
          latest = { status: match, fecha: fechaMs };
        }
      }
    }
    return latest ? latest.status : null;
  }, [gestiones, t]);

  if (loading) return <div className="cargando">{t('common.loading')}</div>;
  if (error)
    return (
      <div className="error">
        <p>{error}</p>
        <button onClick={() => navigate(-1)}>{t('common.back')}</button>
      </div>
    );
  if (!incidencia) return <p>{t('gestion.incident_not_found')}</p>;

  // Estado mostrado
  const estadoActual = incidencia.estado;

  return (
    <Layout title={t('header.management')}>
      <div className="gestion-container">
        <NotifyPopup
          isOpen={notifyOpen}
          message={notifyMsg}
          type={notifyType}
          icon={notifyType === 'success' ? <CheckCircleIcon /> : notifyType === 'warning' ? <ExclamationTriangleIcon /> : undefined}
          onClose={() => setNotifyOpen(false)}
        />
        <div className="gestion-header-main">
          <div className="gestion-header-content">
            <button className="volver-header" onClick={() => navigate(-1)}>
              <ArrowLeftIcon style={{ width: '16px', height: '16px' }} />
              {t('gestion.back')}
            </button>
            <div className="gestion-titulo-header">
              <h1>{incidencia.titulo}</h1>
              <p className="fecha-header">
                <CalendarDaysIcon style={{ width: '14px', height: '14px', marginRight: '6px' }} />
                {t('gestion.created')} {new Date(incidencia.fecha_creacion).toLocaleDateString('es-ES')}
              </p>
            </div>
            <div className="estado-display-header">
              <span
                className={`estado-badge-header estado-badge estado-${estadoActual.toLowerCase().replace(/\s+/g, '')}`}
              >
                {estadoActual}
              </span>
            </div>
          </div>
        </div>

      <div className="contenido-dos-columnas">
        <div className="columna izquierda">
          <section className="bloque">
            <div className="bloque-header">
              <h2 className="titulo-con-icono">
                {t('gestion.data')}
                <DocumentTextIcon style={{ width: '18px', height: '18px' }} />
              </h2>
              <button className="boton-ver-detalles" onClick={() => setMostrarDetalles(true)}>
                <EyeIcon style={{ width: '16px', height: '16px' }} />
                {t('gestion.view_details')}
              </button>
            </div>
            <div className="datos-incidencia-content">
              <div className="datos-grid">
                <div className="datos-columna">
                  <p className="dato-item">
                    <strong>{t('gestion.title')}:</strong> {incidencia.titulo}
                  </p>
                  <p className="dato-item">
                    <strong>{t('gestion.state')}:</strong> {incidencia.estado}
                  </p>
                  <p className="dato-item">
                    <strong>{t('gestion.type')}:</strong> {incidencia.tipo}
                  </p>
                  <p className="dato-item">
                    <strong>{t('gestion.urgency')}:</strong> {incidencia.urgencia || t('gestion.no_specified')}
                  </p>
                </div>
                <div className="datos-columna">
                  <p className="dato-item">
                    <strong>{t('gestion.contract_address')}:</strong> {incidencia.contrato_direccion || incidencia.direccion || t('gestion.no_specified')}
                  </p>
                  {incidencia.inquilino_nombre && (
                    <p className="dato-item">
                      <strong>{t('gestion.tenant_label')}:</strong> {incidencia.inquilino_nombre}
                    </p>
                  )}
                  {incidencia.inquilino_email && (
                    <p className="dato-item">
                      <strong>{t('gestion.tenant_email_label') || 'Correo del inquilino / Correu del llogater'}:</strong> {incidencia.inquilino_email}
                    </p>
                  )}
                  {incidencia.inquilino_telefono && (
                    <p className="dato-item">
                      <strong>{t('gestion.tenant_phone')}:</strong> {incidencia.inquilino_telefono}
                    </p>
                  )}
                </div>
              </div>
              <div className="descripcion-section">
                <p className="dato-item">
                  <strong>{t('gestion.description')}:</strong> {incidencia.descripcion || t('gestion.no_specified')}
                </p>
                {/* Vista reducida de archivos (imágenes/videos) debajo de la descripción */}
                {(() => {
                  // Normalizar archivos: puede venir como string JSON o array
                        let media: Array<{ url: string; type: string }>=[];
                        try {
                          if (Array.isArray(incidencia.archivos)) media = incidencia.archivos as Array<{url:string;type:string}>;
                          else if (typeof incidencia.archivos === 'string') media = JSON.parse(incidencia.archivos || '[]');
                        } catch {
                          // Ignore parsing errors
                        }
                  const preview = media.filter(m => m && m.url).slice(0, 3);
                  if (preview.length === 0) return null;
                  return (
                    <div style={{ marginTop: '10px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {preview.map((m, idx) => (
                          <div key={idx} style={{ width: '96px', height: '64px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #e5e7eb', background: '#fff', position: 'relative' }}>
                            {m.type === 'video' ? (
                              <>
                                <video src={m.url} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} muted playsInline />
                                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)' }} />
                                <PlayIcon
                                  style={{
                                    width: '16px', height: '16px', color: '#ffffff', opacity: 0.95,
                                    position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)'
                                  }}
                                />
                              </>
                            ) : (
                              <img src={m.url} alt={`media-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            )}
                          </div>
                        ))}
                        {media.length > preview.length && (
                          <div style={{
                            width: '96px', height: '64px', borderRadius: '6px', border: '1px dashed #d1d5db', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: '#6b7280'
                          }}>
                            +{media.length - preview.length}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </section>

          <section className="bloque">
            <h2 className="titulo-con-icono">
              {t('gestion.tracking')}
              <ClockIcon style={{ width: '18px', height: '18px' }} />
            </h2>
            {gestiones.length === 0 ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '20px',
                background: '#f7fafc',
                borderRadius: '4px',
                border: '1px solid #e2e8f0'
              }}>
                <p style={{ 
                  color: '#a0aec0', 
                  fontSize: '13px', 
                  margin: 0 
                }}>
                  {t('gestion.no_tracking')}
                </p>
              </div>
            ) : (
              <div className="historial-gestiones">
                {gestiones.map(({ id, fecha, descripcion, usuario, visibility }) => {
                  console.log('Gestión en UI:', { id, visibility, descripcion, usuario }); // Debug temporal
                  return (
                  <article key={id} className="gestion-historial-item">
                    <div className="gestion-descripcion">
                      {descripcion}
                    </div>
                    <div className="gestion-meta">
                      <span className="gestion-fecha">
                        {new Date(fecha).toLocaleDateString('es-ES', { 
                          day: '2-digit', 
                          month: 'short', 
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      <span className="gestion-usuario">
                        {usuario || 'Usuario del Sistema'}
                      </span>
                      <span className={`gestion-visibility ${(visibility || 'todos') === 'interno' ? 'visibility-interno' : 'visibility-publico'}`}>
                        {(visibility || 'todos') === 'interno' ? (
                          <>
                            <LockClosedIcon style={{ width: '10px', height: '10px' }} />
                            {t('gestion.visibility_internal')}
                          </>
                        ) : (
                          <>
                            <GlobeAltIcon style={{ width: '10px', height: '10px' }} />
                            {t('gestion.visibility_all')}
                          </>
                        )}
                      </span>
                    </div>
                  </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="columna derecha">
          <section className="bloque">
            <h2 className="titulo-con-icono">
              {t('gestion.actions')}
              <CogIcon style={{ width: '18px', height: '18px' }} />
            </h2>
            <button 
              className="boton-principal" 
              onClick={() => setMostrarGestion(true)}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px'
              }}
            >
              <PlusIcon style={{ width: '16px', height: '16px' }} />
              {t('gestion.new_management')}
            </button>
            <p style={{ 
              fontSize: '12px', 
              color: '#718096', 
              textAlign: 'center',
              margin: 0,
              lineHeight: '1.4'
            }}>
              {t('gestion.new_management_desc')}
            </p>
          </section>

          <section className="bloque">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 className="titulo-con-icono" style={{ margin: 0 }}>
                {t('gestion.insurance_title')}
                <DocumentTextIcon style={{ width: '18px', height: '18px' }} />
              </h2>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  fontSize: '12px', 
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: insuranceYes ? '#f0f9ff' : 'transparent',
                  border: insuranceYes ? '1px solid #0ea5e9' : '1px solid #d1d5db',
                  transition: 'all 0.15s ease',
                  fontWeight: insuranceYes ? '500' : '400',
                  color: insuranceYes ? '#0369a1' : '#6b7280'
                }}>
                  <input
                    type="checkbox"
                    checked={insuranceYes}
                    onChange={handleInsuranceYes}
                    style={{ 
                      margin: 0,
                      width: '14px',
                      height: '14px',
                      accentColor: '#0ea5e9',
                      cursor: 'pointer'
                    }}
                  />
                  {t('gestion.insurance_yes')}
                </label>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  fontSize: '12px', 
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: insuranceNo ? '#f0f9ff' : 'transparent',
                  border: insuranceNo ? '1px solid #0ea5e9' : '1px solid #d1d5db',
                  transition: 'all 0.15s ease',
                  fontWeight: insuranceNo ? '500' : '400',
                  color: insuranceNo ? '#0369a1' : '#6b7280'
                }}>
                  <input
                    type="checkbox"
                    checked={insuranceNo}
                    onChange={handleInsuranceNo}
                    style={{ 
                      margin: 0,
                      width: '14px',
                      height: '14px',
                      accentColor: '#0ea5e9',
                      cursor: 'pointer'
                    }}
                  />
                  {t('gestion.insurance_no')}
                </label>
              </div>
            </div>
            
            {insuranceStatusMemo ? (
              <div className="insurance-sent-container">
                <div className="insurance-sent-status">
                  <span className="insurance-sent-text">
                    {insuranceStatusMemo === 'accepted' ? (
                      <>
                        <CheckCircleIcon style={{ width: '16px', height: '16px', marginRight: '8px', color: '#10B981' }} />
                        {t('gestion.insurance_dept_accepted')}
                      </>
                    ) : insuranceStatusMemo === 'rejected' ? (
                      <>
                        <XCircleIcon style={{ width: '16px', height: '16px', marginRight: '8px', color: '#EF4444' }} />
                        {t('gestion.insurance_dept_rejected')}
                      </>
                    ) : (
                      <>
                        <PaperAirplaneIcon style={{ width: '16px', height: '16px', marginRight: '8px', color: '#3B82F6' }} />
                        {t('gestion.insurance_state')}
                      </>
                    )}
                  </span>
                  <div className="insurance-actions">
                    <button 
                      className={`insurance-action-btn insurance-accept ${insuranceStatusMemo === 'accepted' ? 'insurance-selected' : ''}`}
                      onClick={() => handleInsuranceAction('accept')}
                    >
                      {t('gestion.insurance_accept')}
                    </button>
                    <button 
                      className={`insurance-action-btn insurance-reject ${insuranceStatusMemo === 'rejected' ? 'insurance-selected' : ''}`}
                      onClick={() => handleInsuranceAction('reject')}
                    >
                      {t('gestion.insurance_reject')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <button 
                  className="boton-principal" 
                  onClick={() => setMostrarConfirmacionSeguro(true)}
                  disabled={enviandoSeguro || !insuranceYes}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontWeight: '500',
                    marginBottom: '8px',
                    opacity: !insuranceYes ? 0.5 : 1
                  }}
                >
                  <PaperAirplaneIcon style={{ width: '16px', height: '16px' }} />
                  {enviandoSeguro ? t('gestion.sending') : t('gestion.send_to_insurance')}
                </button>
                <p style={{ 
                  fontSize: '12px', 
                  color: '#718096', 
                  textAlign: 'center',
                  margin: 0,
                  lineHeight: '1.4'
                }}>
                  {t('gestion.insurance_desc')}
                </p>
              </>
            )}
          </section>

          <section className="bloque">
            <h2 className="titulo-con-icono">
              {t('gestion.providers')}
              <UserGroupIcon style={{ width: '18px', height: '18px' }} />
            </h2>
            <button 
              className="boton-principal" 
              onClick={async () => {
                try {
                  setMostrarNuevoPresupuesto(true);
                  await cargarIndustriales();
                } catch (error) {
                  console.error('Error al abrir menú de presupuesto:', error);
                }
              }}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px'
              }}
            >
              <PlusIcon style={{ width: '16px', height: '16px' }} />
              {t('gestion.assign_provider')}
            </button>
            
            {/* Lista de Presupuestos */}
            <div className="lista-presupuestos">
              <h3 className="titulo-lista-presupuestos">{t('gestion.budgets_requested')}</h3>
              {industrialesAsignados.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '20px',
                  background: '#f7fafc',
                  borderRadius: '4px',
                  border: '1px solid #e2e8f0'
                }}>
                  <p style={{ 
                    color: '#a0aec0', 
                    fontSize: '13px', 
                    margin: 0 
                  }}>
                    {t('gestion.no_budgets')}
                  </p>
                </div>
              ) : (
                industrialesAsignados.map((industrial) => (
                  <div key={industrial.id} className="presupuesto-item">
                  <div className="presupuesto-header">
                    <div className="presupuesto-proveedor">
                        <h4>{industrial.nombre_industrial || 'Sin nombre'}</h4>
                    </div>
                      <div style={{ position: 'relative' }}>
                        <button
                          className={`presupuesto-estado estado-${(industrial.estado || 'pendiente').toLowerCase()}`}
                          onClick={() => handleToggleStatusMenu(String(industrial.id))}
                          style={{ cursor: 'pointer' }}
                          title={t('gestion.change_status')}
                        >
                          {(industrial.estado || 'pendiente').toLowerCase() === 'pendiente' && t('gestion.budget_pending')}
                          {(industrial.estado || 'pendiente').toLowerCase() === 'aceptado' && t('gestion.budget_accepted')}
                          {(industrial.estado || 'pendiente').toLowerCase() === 'rechazado' && t('gestion.budget_rejected')}
                        </button>
                        {statusMenuOpenId === String(industrial.id) && (
                          <div
                            style={{
                              position: 'absolute',
                              right: 0,
                              marginTop: '6px',
                              background: '#ffffff',
                              border: '1px solid #e5e7eb',
                              borderRadius: '8px',
                              boxShadow: '0 8px 20px rgba(16,24,40,0.10), 0 2px 6px rgba(16,24,40,0.06)',
                              zIndex: 20,
                              minWidth: '160px',
                              overflow: 'hidden'
                            }}
                            ref={statusMenuRef}
                          >
                            {(['pendiente','aceptado','rechazado'] as const).map(opcion => {
                              const isSelected = (industrial.estado || 'pendiente').toLowerCase() === opcion;
                              const label = opcion === 'pendiente' ? t('gestion.budget_pending') : opcion === 'aceptado' ? t('gestion.budget_accepted') : t('gestion.budget_rejected');
                              const color = opcion === 'pendiente' ? '#F59E0B' : opcion === 'aceptado' ? '#10B981' : '#EF4444';
                              return (
                                <button
                                  key={opcion}
                                  onClick={() => handleCambiarEstadoIndustrial(opcion, industrial)}
                                  disabled={changingStatusId === industrial.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    width: '100%',
                                    textAlign: 'left',
                                    padding: '8px 10px',
                                    fontSize: '12px',
                                    color: '#111827',
                                    background: isSelected ? 'rgba(59,130,246,0.08)' : '#ffffff',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontWeight: isSelected ? 600 : 500
                                  }}
                                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = isSelected ? 'rgba(59,130,246,0.12)' : '#f9fafb'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isSelected ? 'rgba(59,130,246,0.08)' : '#ffffff'; }}
                                >
                                  <span
                                    style={{
                                      width: '6px',
                                      height: '6px',
                                      borderRadius: '999px',
                                      backgroundColor: color,
                                      flexShrink: 0
                                    }}
                                  />
                                  <span style={{ flex: 1 }}>{label}</span>
                                  {isSelected && (
                                    <CheckIcon style={{ width: '12px', height: '12px', color: '#3B82F6' }} />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                    </div>
                  </div>
                  <div className="presupuesto-fecha">
                      {new Date(industrial.created_at).toLocaleDateString('es-ES', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        {industrial.telefono_industrial && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <PhoneIcon style={{ width: '12px', height: '12px' }} />
                            {industrial.telefono_industrial}
                          </span>
                        )}
                        {industrial.correo_industrial && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <EnvelopeIcon style={{ width: '12px', height: '12px' }} />
                            {industrial.correo_industrial}
                          </span>
                        )}
                      </div>
                      {industrial.correo_gestion && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#9ca3af' }}>
                          <UserIcon style={{ width: '12px', height: '12px' }} />
                          {industrial.correo_gestion}
                        </div>
                      )}
                    </div>
                  <div className="presupuesto-archivo-container">
                    <input
                      type="file"
                        id={`archivo-industrial-${industrial.id}`}
                      className="presupuesto-input-archivo"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleAñadirArchivoIndustrial(industrial.id, e)}
                        multiple
                    />
                      <label htmlFor={`archivo-industrial-${industrial.id}`} className="presupuesto-boton-archivo" title={t('gestion.add_budget_file')}>
                      <DocumentArrowUpIcon style={{ width: '12px', height: '12px' }} />
                        {archivosPorIndustrial[String(industrial.id)] > 0 && (
                          <span className="presupuesto-contador">{archivosPorIndustrial[String(industrial.id)]}</span>
                      )}
                    </label>
                  </div>
                </div>
                ))
              )}
            </div>
          </section>

          <section className="bloque">
            <h2 className="titulo-con-icono">
              {t('gestion.attachments')}
              <PaperClipIcon style={{ width: '18px', height: '18px' }} />
            </h2>
            <button className="boton-secundario">
              {t('gestion.add_file')}
            </button>
          </section>

        </div>
      </div>

      {/* Pop-up Nueva Gestión */}
      {mostrarGestion && (
        <div className={`gestion-sidebar-overlay ${isClosing ? 'closing' : ''}`} onClick={handleCerrarGestion}>
          <div className={`gestion-sidebar ${isClosing ? 'closing' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="gestion-sidebar-header">
              <h3 className="gestion-sidebar-title">
                <PencilSquareIcon style={{ width: '16px', height: '16px' }} />
                {t('gestion.new_management')}
              </h3>
              <button className="gestion-sidebar-close" onClick={handleCerrarGestion}>
                <XMarkIcon style={{ width: '14px', height: '14px' }} />
              </button>
            </div>
            <div className="gestion-sidebar-content">
              <p style={{ 
                margin: '0 0 12px 0', 
                fontSize: '13px', 
                color: '#64748b',
                lineHeight: '1.5'
              }}>
                {t('gestion.management_description')}
              </p>
              <div className="textarea-container">
                <textarea
                  value={nuevaGestion}
                  onChange={(e) => setNuevaGestion(e.target.value)}
                  placeholder={t('gestion.management_placeholder')}
                />
              </div>
              
              <div className="visibility-options">
                <div className="visibility-left">
                  <h4>{t('gestion.visibility_title')}:</h4>
                  <div className="visibility-checkboxes">
                    <div className="visibility-checkbox">
                      <input
                        type="radio"
                        id="todos"
                        name="visibility"
                        value="todos"
                        checked={visibilityOption === 'todos'}
                        onChange={() => handleVisibilityChange('todos')}
                      />
                      <label htmlFor="todos">{t('gestion.visibility_all')}</label>
                    </div>
                    <div className="visibility-checkbox">
                      <input
                        type="radio"
                        id="interno"
                        name="visibility"
                        value="interno"
                        checked={visibilityOption === 'interno'}
                        onChange={() => handleVisibilityChange('interno')}
                      />
                      <label htmlFor="interno">{t('gestion.visibility_internal')}</label>
                    </div>
                  </div>
                </div>
                
                <div className="action-buttons">
                    <button 
                      className="boton-secundario" 
                      onClick={handleCerrarGestion}
                    >
                    <XIcon style={{ width: '12px', height: '12px' }} />
                    {t('common.cancel')}
                  </button>
                  <button 
                    className="boton-principal" 
                    onClick={handleGuardarGestion} 
                    disabled={guardando || !nuevaGestion.trim()}
                  >
                    <CheckIcon style={{ width: '12px', height: '12px' }} />
                    {guardando ? t('gestion.saving') : t('gestion.save_management')}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Espai per a noves accions */}
            <div style={{ 
              padding: '16px 20px', 
              borderTop: '1px solid #e2e8f0', 
              backgroundColor: '#f8fafc' 
            }}>
              <div style={{
                padding: '12px',
                textAlign: 'center',
                backgroundColor: '#ffffff',
                border: '2px dashed #cbd5e1',
                borderRadius: '6px',
                color: '#64748b',
                fontSize: '12px',
                fontStyle: 'italic'
              }}>
                Espai per a noves accions
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Ver Detalles */}
      {mostrarDetalles && (
        <div className="overlay" onClick={() => setMostrarDetalles(false)}>
          <div className="popup-detalles" onClick={(e) => e.stopPropagation()}>
            <div className="popup-detalles-header">
              <h2 className="popup-detalles-title">
                <EyeIcon style={{ width: '16px', height: '16px' }} />
                {t('gestion.incident_details')}
              </h2>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button 
                  className="boton-principal" 
                  onClick={generarPDF}
                  style={{
                    padding: '8px 12px',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  title="Descargar PDF"
                >
                  <ArrowDownTrayIcon style={{ width: '14px', height: '14px' }} />
                  {t('gestion.download_pdf') || 'Descargar PDF'}
                </button>
                <button className="popup-detalles-close" onClick={() => setMostrarDetalles(false)}>
                  <XMarkIcon style={{ width: '14px', height: '14px' }} />
                </button>
              </div>
            </div>
            
            <div className="popup-detalles-content">
              <div className="detalles-grid">
                <div className="detalle-item">
                  <div className="detalle-label">{t('gestion.title')}</div>
                  <div className="detalle-value">{incidencia.titulo}</div>
                </div>
                
                <div className="detalle-item">
                  <div className="detalle-label">{t('gestion.state')}</div>
                  <div className="detalle-value">
                    <span className={`estado-badge estado-${incidencia.estado.toLowerCase().replace(/\s+/g, '')}`}>
                      {incidencia.estado}
                    </span>
                  </div>
                </div>
                
                <div className="detalle-item">
                  <div className="detalle-label">{t('gestion.type')}</div>
                  <div className="detalle-value">{incidencia.tipo || t('gestion.no_specified')}</div>
                </div>
                
                <div className="detalle-item">
                  <div className="detalle-label">{t('gestion.urgency')}</div>
                  <div className="detalle-value">{incidencia.urgencia || t('gestion.no_specified')}</div>
                </div>
                
                <div className="detalle-item">
                  <div className="detalle-label">{t('gestion.contract_address')}</div>
                  <div className="detalle-value">{incidencia.contrato_direccion || incidencia.direccion || t('gestion.no_specified')}</div>
                </div>

                {incidencia.inquilino_nombre && (
                  <div className="detalle-item">
                    <div className="detalle-label">{t('gestion.tenant_label')}</div>
                    <div className="detalle-value">{incidencia.inquilino_nombre}</div>
                  </div>
                )}
                {incidencia.inquilino_email && (
                  <div className="detalle-item">
                    <div className="detalle-label">{t('gestion.tenant_email_label') || 'Correo del inquilino / Correu del llogater'}</div>
                    <div className="detalle-value">{incidencia.inquilino_email}</div>
                  </div>
                )}
                {incidencia.inquilino_telefono && (
                  <div className="detalle-item">
                    <div className="detalle-label">{t('gestion.tenant_phone')}</div>
                    <div className="detalle-value">{incidencia.inquilino_telefono}</div>
                  </div>
                )}
                
                <div className="detalle-item">
                  <div className="detalle-label">{t('gestion.creation_date')}</div>
                  <div className="detalle-value">
                    {incidencia.fecha_creacion ? new Date(incidencia.fecha_creacion).toLocaleString('es-ES') : t('gestion.no_specified')}
                  </div>
                </div>
                
                <div className="detalle-item detalle-full">
                  <div className="detalle-label">{t('gestion.description')}</div>
                  <div className="detalle-value detalle-description">
                    {incidencia.descripcion || t('gestion.no_specified')}
                  </div>
                </div>
                
                {/* Sección de archivos (imágenes y vídeos) */}
                <div className="detalle-item detalle-full">
                  <div className="images-section">
                    <h4>{t('gestion.incident_files_title') || 'Archivos de la incidencia / Arxius de la incidència'}</h4>
                    <div className="images-grid">
                      {(() => {
                        let media: Array<{ url: string; type: string }>=[];
                        try {
                          if (Array.isArray(incidencia.archivos)) media = incidencia.archivos as Array<{url:string;type:string}>;
                          else if (typeof incidencia.archivos === 'string') media = JSON.parse(incidencia.archivos || '[]');
                        } catch {
                          // Ignore parsing errors
                        }
                        // fallback a imagen_base64 si no hay archivos
                        if (media.length === 0 && incidencia.imagen_base64) {
                          return (
                            <div className="image-item">
                              <img
                                src={`data:image/png;base64,${incidencia.imagen_base64}`}
                                alt={t('gestion.incident_image')}
                              />
                            </div>
                          );
                        }
                        return media.map((m, idx) => (
                          <div key={idx} className="image-item" style={{ cursor: m.type === 'video' ? 'default' : 'zoom-in', position: 'relative' }}
                            onClick={() => {
                              if (m.type !== 'video') {
                                setViewerOpen(true);
                                setViewerIndex(idx);
                                setViewerMedia(media);
                              }
                            }}
                          >
                            {m.type === 'video' ? (
                              <div
                                onClick={() => { setViewerOpen(true); setViewerIndex(idx); setViewerMedia(media); }}
                                style={{
                                  width: '100%', height: '80px', position: 'relative', overflow: 'hidden', cursor: 'pointer'
                                }}
                              >
                                {videoThumbs[m.url] ? (
                                  <img
                                    src={videoThumbs[m.url]}
                                    alt={`thumb-video-${idx}`}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                  />
                                ) : (
                                  <img
                                    src={m.url + '#t=0.1'}
                                    alt={`thumb-video-${idx}`}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                  />
                                )}
                                <div
                                  style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)' }}
                                />
                                <PlayIcon
                                  style={{
                                    width: '22px', height: '22px', color: '#ffffff', opacity: 0.95,
                                    position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)'
                                  }}
                                />
                              </div>
                            ) : (
                              <img src={m.url} alt={`media-${idx}`} />
                            )}
                            {/* Botón de descarga */}
                            <div style={{ position: 'absolute', top: '6px', right: '6px' }}>
                              <button
                                title="Descargar"
                                onClick={(e) => { e.stopPropagation(); window.open(m.url, '_blank'); }}
                                style={{
                                  background: 'rgba(255,255,255,0.92)', border: '1px solid #e5e7eb', borderRadius: '6px',
                                  padding: '2px', width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                  color: '#374151', cursor: 'pointer'
                                }}
                              >
                                <ArrowDownTrayIcon style={{ width: '14px', height: '14px' }} />
                              </button>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Visor grande de media */}
      {viewerOpen && (
        <div
          className="overlay"
          onClick={() => setViewerOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setViewerIndex(i => Math.min(viewerMedia.length - 1, i + 1));
            if (e.key === 'ArrowLeft') setViewerIndex(i => Math.max(0, i - 1));
            if (e.key === 'Escape') setViewerOpen(false);
          }}
          tabIndex={-1}
        >
          <div className="popup" onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '920px', maxHeight: '86vh', display: 'flex', flexDirection: 'column' }}>

            <div style={{ padding: '8px 12px 8px', display: 'flex', flexDirection: 'column', gap: '8px', overflow: 'hidden' }}>
              <div style={{ position: 'relative', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e5e7eb', background: '#000', flex: '1 1 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {viewerMedia[viewerIndex]?.type === 'video' ? (
                  <video src={viewerMedia[viewerIndex]?.url} controls style={{ width: '100%', maxHeight: '65vh', display: 'block', zIndex: 1 }} />
                ) : (
                  <img src={viewerMedia[viewerIndex]?.url} alt="media-full" style={{ width: '100%', maxHeight: '65vh', objectFit: 'contain', display: 'block', background: '#000', zIndex: 1 }} />
                )}
                {/* Overlay: descargar (derecha) y cerrar (a su izquierda) */}
                <div
                  role="button"
                  onClick={() => setViewerOpen(false)}
                  title={t('button.close')}
                  style={{
                    position: 'absolute', top: 8, right: 8,
                    width: 36, height: 36,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(0,0,0,0.75)', border: '1px solid rgba(255,255,255,0.85)', borderRadius: 9999,
                    cursor: 'pointer', zIndex: 2147483647, pointerEvents: 'auto'
                  }}
                >
                  <XSolid style={{ width: '20px', height: '20px', color: '#ffffff' }} />
                </div>
                {viewerMedia[viewerIndex]?.url && (
                  <a
                    href={viewerMedia[viewerIndex]?.url}
                    target="_blank"
                    rel="noreferrer"
                    title={t('button.download')}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute', top: 8, right: 52,
                      width: 36, height: 36,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(0,0,0,0.75)', border: '1px solid rgba(255,255,255,0.85)', borderRadius: 9999,
                      color: '#ffffff', textDecoration: 'none', zIndex: 2147483647, pointerEvents: 'auto'
                    }}
                  >
                    <ArrowDownTrayIcon style={{ width: '20px', height: '20px', color: '#ffffff' }} />
                  </a>
                )}

                {/* (Flechas superpuestas eliminadas) */}
              </div>

              {/* Tira de miniaturas + flechas inferiores */}
              {viewerMedia.length > 0 && (
                <div style={{ position: 'relative', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '6px 2px' }}>
                  <button
                    onClick={() => setViewerIndex(i => Math.max(0, i - 1))}
                    title={t('button.previous')}
                    aria-label={t('button.previous')}
                    disabled={viewerIndex === 0 || viewerMedia.length <= 1}
                    style={{ width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, cursor: viewerIndex === 0 || viewerMedia.length <= 1 ? 'default' : 'pointer', opacity: viewerIndex === 0 || viewerMedia.length <= 1 ? 0.4 : 1 }}
                  >
                    <ChevronLeftIcon style={{ width: '20px', height: '20px', color: '#111827' }} />
                  </button>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '80%', overflow: 'hidden' }}>
                    {viewerMedia.map((m, i) => (
                      <button
                        key={`${m.url}-${i}`}
                        onClick={() => setViewerIndex(i)}
                        style={{
                          width: '70px', height: '48px', borderRadius: '6px', overflow: 'hidden', border: i === viewerIndex ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                          padding: 0, background: '#fff', cursor: 'pointer', flex: '0 0 auto'
                        }}
                        title={`#${i + 1}`}
                      >
                        {m.type === 'video' ? (
                          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                            <img src={videoThumbs[m.url] || (m.url + '#t=0.1')} alt={`thumb-${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)' }} />
                            <PlayIcon style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: '14px', height: '14px', color: '#fff' }} />
                          </div>
                        ) : (
                          <img src={m.url} alt={`thumb-${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        )}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setViewerIndex(i => Math.min(viewerMedia.length - 1, i + 1))}
                    title={t('button.next')}
                    aria-label={t('button.next')}
                    disabled={viewerIndex >= viewerMedia.length - 1 || viewerMedia.length <= 1}
                    style={{ width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, cursor: viewerIndex >= viewerMedia.length - 1 || viewerMedia.length <= 1 ? 'default' : 'pointer', opacity: viewerIndex >= viewerMedia.length - 1 || viewerMedia.length <= 1 ? 0.4 : 1 }}
                  >
                    <ChevronRightIcon style={{ width: '20px', height: '20px', color: '#111827' }} />
                  </button>
                </div>
              )}

              {/* Barra inferior derecha: contador */}
              {viewerMedia.length > 0 && (
                <div style={{ position: 'absolute', right: 12, bottom: 8, display: 'flex', alignItems: 'center', gap: '8px', zIndex: 30 }}>
                  <span style={{ fontSize: '10px', color: '#6b7280' }}>
                    {viewerIndex + 1} / {viewerMedia.length}
                  </span>
                </div>
              )}

              {/* Controles inferiores eliminados por preferencia de diseño */}
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Proveedores */}
      {mostrarProveedores && (
        <div className="overlay" onClick={() => setMostrarProveedores(false)}>
          <div className="popup" onClick={(e) => e.stopPropagation()}>
            <h2>{t('gestion.providers')}</h2>
            <div style={{ padding: '0 24px' }}>
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <p style={{ color: '#718096', fontSize: '14px', margin: '0 0 16px 0' }}>
                  {proveedoresAsignados.length > 0 
                    ? `${t('gestion.providers_assigned')}: ${proveedoresAsignados.join(', ')}`
                    : t('gestion.no_providers')
                  }
                </p>
                <p style={{ color: '#a0aec0', fontSize: '12px', margin: 0 }}>
                  {t('gestion.provider_functionality')}
                </p>
              </div>
            </div>
            <div className="popup-botones">
              <button onClick={() => setMostrarProveedores(false)}>{t('common.close')}</button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Nuevo Presupuesto */}
      {mostrarNuevoPresupuesto && (
        <div className={`gestion-sidebar-overlay ${isClosingPresupuesto ? 'closing' : ''}`} onClick={handleCerrarPresupuesto}>
          <div className={`gestion-sidebar ${isClosingPresupuesto ? 'closing' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="gestion-sidebar-header">
              <h3 className="gestion-sidebar-title">
                <DocumentTextIcon style={{ width: '16px', height: '16px' }} />
                {t('gestion.assign_provider')}
              </h3>
              <button className="gestion-sidebar-close" onClick={handleCerrarPresupuesto}>
                <XMarkIcon style={{ width: '14px', height: '14px' }} />
              </button>
            </div>
            <div className="gestion-sidebar-content">
              <p style={{ 
                margin: '0 0 12px 0', 
                fontSize: '13px', 
                color: '#64748b',
                lineHeight: '1.5'
              }}>
                {t('gestion.select_provider_for_budget')}
              </p>
              
              {/* Desplegable buscable de industriales */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', position: 'relative' }}>
                  <div style={{ position: 'relative', flex: 2 }}>
                    <MagnifyingGlassIcon style={{ position: 'absolute', width: '14px', height: '14px', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input
                  type="text"
                  value={busquedaIndustrial}
                  onChange={(e) => setBusquedaIndustrial(e.target.value)}
                      placeholder={t('gestion.search_provider_placeholder')}
                  style={{
                    width: '100%',
                        padding: '9px 12px 9px 30px',
                        fontSize: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                />
                  </div>
                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      onClick={() => setFiltroOpen(prev => !prev)}
                      title={t('gestion.filter_types')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '9px 10px',
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        background: '#fff',
                        color: '#374151',
                        cursor: 'pointer',
                        minWidth: '140px'
                      }}
                    >
                      <FunnelIcon style={{ width: '14px', height: '14px', color: '#6b7280' }} />
                      {filtroTipus ? filtroTipus : t('gestion.filter_types')}
                    </button>
                  </div>
                </div>
                {filtroOpen && (
                  <div
                    ref={filtroMenuRef}
                    style={{
                      marginTop: '8px',
                      background: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 8px 20px rgba(16,24,40,0.10), 0 2px 6px rgba(16,24,40,0.06)',
                      zIndex: 30,
                      padding: '12px',
                      minHeight: '120px'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => { setFiltroTipus(''); setFiltroOpen(false); }}
                        style={{
                          padding: '6px 10px',
                          fontSize: '11px',
                          borderRadius: '999px',
                          border: '1px solid ' + (filtroTipus === '' ? '#3b82f6' : '#e5e7eb'),
                          background: filtroTipus === '' ? 'rgba(59,130,246,0.08)' : '#fff',
                          color: filtroTipus === '' ? '#1d4ed8' : '#374151',
                          cursor: 'pointer'
                        }}
                      >{t('common.all')}</button>
                      {tipusOptions.map((tipus) => (
                        <button
                          key={tipus}
                          type="button"
                          onClick={() => { setFiltroTipus(tipus); setFiltroOpen(false); }}
                          style={{
                            padding: '6px 10px',
                            fontSize: '11px',
                            borderRadius: '999px',
                            border: '1px solid ' + (filtroTipus === tipus ? '#3b82f6' : '#e5e7eb'),
                            background: filtroTipus === tipus ? 'rgba(59,130,246,0.08)' : '#fff',
                            color: filtroTipus === tipus ? '#1d4ed8' : '#374151',
                            cursor: 'pointer'
                          }}
                        >{tipus}</button>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Lista de industriales */}
                <div style={{
                  maxHeight: '300px',
                  overflowY: 'auto',
                  marginTop: '8px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  backgroundColor: '#ffffff'
                }}>
                  {cargandoIndustriales ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
                        {t('gestion.loading_providers')}
                    </div>
                  ) : !industriales || industriales.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
                      {t('gestion.no_providers_available')}
                    </div>
                  ) : industriales.filter(ind => {
                    const matchTexto = (ind.Empresa || '').toLowerCase().includes(busquedaIndustrial.toLowerCase()) ||
                    (ind.NIF || '').toLowerCase().includes(busquedaIndustrial.toLowerCase()) ||
                      (ind.Industrial_Cafur || '').toLowerCase().includes(busquedaIndustrial.toLowerCase());
                    const matchTipus = !filtroTipus || String(ind.Tipus || '') === filtroTipus;
                    return matchTexto && matchTipus;
                  }).length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
                      {t('gestion.no_results')}
                    </div>
                  ) : (
                    industriales
                      .filter(ind => {
                        const matchTexto = (ind.Empresa || '').toLowerCase().includes(busquedaIndustrial.toLowerCase()) ||
                        (ind.NIF || '').toLowerCase().includes(busquedaIndustrial.toLowerCase()) ||
                          (ind.Industrial_Cafur || '').toLowerCase().includes(busquedaIndustrial.toLowerCase());
                        const matchTipus = !filtroTipus || String(ind.Tipus || '') === filtroTipus;
                        return matchTexto && matchTipus;
                      })
                      .map((industrial) => (
                        <div
                          key={industrial.Codigo_Proveedor}
                          onClick={() => setIndustrialSeleccionado(industrial)}
                          style={{
                            padding: '12px',
                            borderBottom: '1px solid #f3f4f6',
                            cursor: 'pointer',
                            backgroundColor: industrialSeleccionado?.Codigo_Proveedor === industrial.Codigo_Proveedor ? '#eff6ff' : '#ffffff',
                            transition: 'background-color 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            if (industrialSeleccionado?.Codigo_Proveedor !== industrial.Codigo_Proveedor) {
                              e.currentTarget.style.backgroundColor = '#f9fafb';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (industrialSeleccionado?.Codigo_Proveedor !== industrial.Codigo_Proveedor) {
                              e.currentTarget.style.backgroundColor = '#ffffff';
                            }
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                            <div style={{ fontWeight: '500', fontSize: '13px', color: '#111827', flex: '1', minWidth: '0' }}>
                              {industrial.Empresa || 'Sin nombre'}
                            </div>
                            {industrial.Tipus && (
                              <span 
                                title={industrial.Tipus}
                                style={{
                                  fontSize: '9px',
                                  fontWeight: '500',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  backgroundColor: '#dbeafe',
                                  color: '#1e40af',
                                  whiteSpace: 'nowrap',
                                  maxWidth: '180px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  flexShrink: 0,
                                  cursor: 'help'
                                }}>
                                {industrial.Tipus}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '11px', color: '#6b7280', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                            {industrial.Proveedor_Mov && (
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <PhoneIcon style={{ width: '12px', height: '12px' }} />
                                {industrial.Proveedor_Mov}
                              </span>
                            )}
                            {industrial.Proveedor_Mail1 && (
                              <span style={{ color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <EnvelopeIcon style={{ width: '12px', height: '12px' }} />
                                {industrial.Proveedor_Mail1}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div className="action-buttons" style={{ marginTop: '20px' }}>
                <button 
                  className="boton-secundario" 
                  onClick={handleCerrarPresupuesto}
                >
                  <XIcon style={{ width: '12px', height: '12px' }} />
                  {t('common.cancel')}
                </button>
                <button 
                  className="boton-principal"
                  disabled={!industrialSeleccionado || asignandoIndustrial}
                  onClick={handleAsignarIndustrial}
                >
                  <CheckIcon style={{ width: '12px', height: '12px' }} />
                  {asignandoIndustrial ? t('gestion.assigning') : t('gestion.request_budget')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Confirmación Envío al Seguro */}
      {mostrarConfirmacionSeguro && (
        <div className={`overlay ${isClosingConfirmacion ? 'closing' : ''}`} onClick={handleCerrarConfirmacion}>
          <div className={`popup ${isClosingConfirmacion ? 'closing' : ''}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div style={{ textAlign: 'center', padding: '20px 24px' }}>
              <div style={{ 
                width: '80px', 
                height: '80px', 
                margin: '0 auto 0px',
                backgroundColor: '#dbeafe',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <ShieldCheckIcon style={{ width: '48px', height: '48px', color: '#3b82f6', display: 'block', strokeWidth: 1.5 }} />
              </div>
              
              <h2 style={{ 
                fontSize: '20px', 
                fontWeight: '600', 
                color: '#111827',
                margin: '0 0 12px 0'
              }}>
                {t('gestion.confirm_send_insurance_title')}
              </h2>
              
              <p style={{ 
                fontSize: '14px', 
                color: '#6b7280',
                margin: '0 0 24px 0',
                lineHeight: '1.6'
              }}>
                {t('gestion.confirm_send_insurance_message')}
              </p>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px', padding: 0, background: 'transparent', borderTop: 'none' }}>
                <button 
                  className="boton-secundario"
                  onClick={handleCerrarConfirmacion}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <XMarkIcon style={{ width: '14px', height: '14px' }} />
                  {t('common.cancel')}
                </button>
                <button 
                  className="boton-principal"
                  onClick={() => {
                    handleCerrarConfirmacion();
                    handleEnviarSeguro();
                  }}
                  disabled={enviandoSeguro}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <PaperAirplaneIcon style={{ width: '14px', height: '14px' }} />
                  {t('gestion.send')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </Layout>
  );
}
