import React, { useState, useRef, useMemo } from 'react';
import { 
  BuildingOfficeIcon,
  TagIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useLanguage } from '../contexts/LanguageContext';
import '../styles/NuevaIncidencia.css';

interface Inquilino {
  id: number;
  nombre: string;
  email: string;
}

interface ContratoConIncidencias {
  Contrato_Codigo: number;
  Finca_Direccion: string;
  Inquilino_NombreCompleto: string;
  Propietario_NombreCompleto: string;
  Inquilino_Mail: string;
  incidencias: unknown[];
}

const tiposIncidencia = [
  'Agua',
  'Gas',
  'Electricidad',
  'Calefacción',
  'Ascensor',
  'Otros',
];

export default function NuevaIncidencia() {
  const [inquilinoFiltro, setInquilinoFiltro] = useState('');
  const [inquilinoSeleccionado, setInquilinoSeleccionado] = useState<Inquilino | null>(null);
  const [contratos, setContratos] = useState<ContratoConIncidencias[]>([]);
  const [cargandoInquilinos, setCargandoInquilinos] = useState(false);
  const [tipo, setTipo] = useState('');
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [urgencia, setUrgencia] = useState('');
  const [estado] = useState('Pendiente');
  // Archivos eliminados de la UI; mantenemos estado si se requiere en el futuro
  const [archivos] = useState<{ url: string; type: string }[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [inmuebleFocus, setInmuebleFocus] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Cargar contratos con inquilinos
  const cargarContratos = async () => {
    setCargandoInquilinos(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');

      const response = await fetch('https://appibackend.onrender.com/obtener_incidencias', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Error al obtener contratos: ${response.statusText}`);
      }

      const data = await response.json();
      
      if ('contratos' in data && Array.isArray(data.contratos)) {
        setContratos(data.contratos);
      } else {
        setContratos([]);
      }
    } catch (error) {
      console.error('Error al cargar contratos:', error);
      setContratos([]);
    } finally {
      setCargandoInquilinos(false);
    }
  };

  // Extraer inquilinos únicos de los contratos
  const inquilinosDisponibles = useMemo(() => {
    const inquilinosMap = new Map<number, Inquilino>();
    
    contratos.forEach(contrato => {
      if (contrato.Inquilino_Mail && contrato.Inquilino_NombreCompleto) {
        inquilinosMap.set(contrato.Contrato_Codigo, {
          id: contrato.Contrato_Codigo,
          nombre: contrato.Inquilino_NombreCompleto,
          email: contrato.Inquilino_Mail
        });
      }
    });
    
    return Array.from(inquilinosMap.values());
  }, [contratos]);

  const inquilinosFiltrados = inquilinosDisponibles.filter((i: Inquilino) =>
    i.nombre.toLowerCase().includes(inquilinoFiltro.toLowerCase()) ||
    i.email.toLowerCase().includes(inquilinoFiltro.toLowerCase())
  );

  // Cargar contratos al montar el componente
  React.useEffect(() => {
    cargarContratos();
  }, []);

  // Cierra el dropdown si se hace click fuera
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (inputRef.current && !inputRef.current.contains(event.target as Node)) {
        setInmuebleFocus(false);
      }
    }
    if (inmuebleFocus) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [inmuebleFocus]);

  // add/update/remove de archivos eliminado de la UI para compactar la pantalla

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquilinoSeleccionado || !tipo || !titulo.trim() || !descripcion.trim()) {
      alert(t('new.error_required'));
      return;
    }
    try {
      setEnviando(true);
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token no encontrado');

      const fechaIso = new Date().toISOString();
      const body = {
        titulo: titulo,
        descripcion: descripcion,
        propiedad_id: inquilinoSeleccionado?.id ? String(inquilinoSeleccionado.id) : '',
        tipo: tipo,
        urgencia: urgencia || 'Media',
        estado: estado,
        fecha_creacion: fechaIso,
        actualizado_en: fechaIso,
        archivos: archivos.filter(a => a.url.trim()).map(a => ({ type: a.type || 'image', url: a.url.trim() })),
        correo_inquilino: inquilinoSeleccionado?.email || ''
      };

      const res = await fetch('https://appibackend.onrender.com/nueva-incidencia', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.detail || 'Error');

      alert(t('new.success_created'));
      navigate(-1);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t('new.error_generic'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Layout title={t('header.new')}>
      <div className="nueva-incidencia-content">
        <div className="nueva-incidencia-card">
          <div className="form-header">
            <h2 className="form-title">{t('new.form_title')}</h2>
            <p className="form-subtitle">{t('new.form_subtitle')}</p>
          </div>

        <form className="nueva-incidencia-form" autoComplete="off" onSubmit={handleSubmit}>
          <section className="bloque">
            <h2 className="titulo-con-icono">
              {t('gestion.data')}
              <DocumentTextIcon style={{ width: '18px', height: '18px' }} />
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Inquilino */}
              <div className="form-group" style={{ position: 'relative' }}>
                <label htmlFor="inquilino" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <BuildingOfficeIcon style={{ width: '14px', height: '14px', color: '#64748b' }} />
                  {t('new.assign_tenant')}
                </label>
                <input
                  id="inquilino"
                  type="text"
                  placeholder={t('new.search_tenant_placeholder')}
                  value={inquilinoFiltro}
                  onChange={e => setInquilinoFiltro(e.target.value)}
                  className="input"
                  ref={inputRef}
                  onFocus={() => setInmuebleFocus(true)}
                  autoComplete="off"
                />
                {inmuebleFocus && (
                  <div className="dropdown-menu-nueva" >
                    {cargandoInquilinos ? (
                      <div className="dropdown-item-nueva no-result">{t('common.loading')}</div>
                    ) : inquilinosFiltrados.length === 0 ? (
                      <div className="dropdown-item-nueva no-result">{t('new.no_results')}</div>
                    ) : (
                      inquilinosFiltrados.map((i: Inquilino) => (
                        <div
                          key={i.id}
                          className={`dropdown-item-nueva${inquilinoSeleccionado?.id === i.id ? ' selected' : ''}`}
                          onClick={() => {
                            setInquilinoSeleccionado(i);
                            setInquilinoFiltro(`${i.nombre} · ${i.email}`);
                            setInmuebleFocus(false);
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span>{i.nombre}</span>
                            <span style={{ color: '#9ca3af', fontSize: '11px' }}>{i.email}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Tipo de incidencia */}
              <div className="form-group">
                <label htmlFor="tipo" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <TagIcon style={{ width: '14px', height: '14px', color: '#64748b' }} />
                  {t('new.incident_type')}
                </label>
                <select
                  id="tipo"
                  value={tipo}
                  onChange={e => setTipo(e.target.value)}
                  className="input"
                >
                  <option value="">{t('new.select_incident_type')}</option>
                  {tiposIncidencia.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Urgencia */}
              <div className="form-group">
                <label htmlFor="urgencia" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ExclamationTriangleIcon style={{ width: '14px', height: '14px', color: '#64748b' }} />
                  {t('gestion.urgency')}
                </label>
                <select
                  id="urgencia"
                  value={urgencia}
                  onChange={e => setUrgencia(e.target.value)}
                  className="input"
                >
                  <option value="">{t('new.select_urgency')}</option>
                  <option value="Baixa">{t('new.urgency_low')}</option>
                  <option value="Mitjana">{t('new.urgency_medium')}</option>
                  <option value="Alta">{t('new.urgency_high')}</option>
                </select>
              </div>

              {/* Estado (fijo) */}
              <div className="form-group">
                <label className="form-label">{t('gestion.state')}</label>
                <input type="text" className="input" value={estado} disabled />
              </div>
            </div>
          </section>

          <section className="bloque">
            <h2 className="titulo-con-icono">
              {t('gestion.description')}
              <DocumentTextIcon style={{ width: '18px', height: '18px' }} />
            </h2>
            <div className="form-group">
              <label htmlFor="titulo" className="form-label">{t('new.incident_title_label')}</label>
              <input
                id="titulo"
                type="text"
                placeholder={t('new.incident_title_placeholder')}
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                className="input"
                style={{ width: '100%' }}
              />
            </div>
            <div className="form-group">
              <label htmlFor="descripcion" className="form-label">{t('new.incident_description')}</label>
              <textarea
                id="descripcion"
                placeholder={t('new.incident_description_placeholder')}
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                className="input"
                rows={10}
                style={{ width: '100%' }}
              />
            </div>
          </section>

          {/* Se elimina el bloque de medios para una UI más limpia */}

          <div className="form-actions" style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button type="button" className="boton-secundario" onClick={() => navigate(-1)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="boton-principal" disabled={enviando}>
              {enviando ? t('gestion.sending') : t('button.submit')}
            </button>
          </div>
        </form>
        </div>
      </div>
    </Layout>
  );
}