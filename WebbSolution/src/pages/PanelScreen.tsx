// PanelScreen.tsx
import React, { useEffect, useState, useMemo } from 'react';
import '../styles/PanelScreen.css';
import Layout from '../components/Layout';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  FunnelIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  EyeIcon,
  XMarkIcon,
  BuildingOfficeIcon,
  UserIcon,
  UserGroupIcon,
  EnvelopeIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

interface Incidencia {
  id: number;
  titulo: string;
  estado: string;
  fecha_creacion: string;
  contrato_codigo: string;    // Código del contrato asociado
  inquilino_mail: string;     // Email del inquilino del contrato
  aseguranza?: boolean;       // Campo de aseguradoras
}

interface ContratoConIncidencias {
  Contrato_Codigo: number;
  Finca_Direccion: string;
  Inquilino_NombreCompleto: string;
  Propietario_NombreCompleto: string;
  Inquilino_Mail: string;
  incidencias: Incidencia[];
}

interface ApiResponse {
  contratos: ContratoConIncidencias[];
}

// Los estados se generarán dinámicamente usando las traducciones

export default function PanelScreen() {
  const [incidencias, setIncidencias] = useState<Incidencia[] | ContratoConIncidencias[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState('Todas');
  const [busqueda, setBusqueda] = useState('');
  const [contratosExpandidos, setContratosExpandidos] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [filtrosContrato, setFiltrosContrato] = useState({
    direccion: '',
    inquilino: '',
    propietario: '',
    email: ''
  });
  const [filtroAseguradoras, setFiltroAseguradoras] = useState(false);
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Estados traducidos
  const estadosDisponibles = [
    { key: 'all', label: t('status.all'), value: 'Todas' },
    { key: 'pending', label: t('status.pending'), value: 'Pendiente' },
    { key: 'in_progress', label: t('status.in_progress'), value: 'En proceso' },
    { key: 'resolved', label: t('status.resolved'), value: 'Resuelto' }
  ];

  useEffect(() => {
    async function fetchIncidencias() {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autorizado: falta token');

        const response = await fetch('https://appibackend.onrender.com/obtener_incidencias', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error(`Error al obtener incidencias: ${response.statusText}`);
        }

        const data: ApiResponse | Incidencia[] = await response.json();
        
        // Debug: Ver qué datos llegan del backend
        console.log('🔍 Debug - Datos del backend:', data);
        if ('contratos' in data && Array.isArray(data.contratos)) {
          console.log('🔍 Debug - Estructura de contratos:', data.contratos[0]);
          if (data.contratos[0]?.incidencias?.[0]) {
            console.log('🔍 Debug - Primera incidencia:', data.contratos[0].incidencias[0]);
            console.log('🔍 Debug - Campo aseguranza:', data.contratos[0].incidencias[0].aseguranza);
          }
        }
        
        // Si la API devuelve un objeto con contratos, extraer el array de contratos
        if ('contratos' in data && Array.isArray(data.contratos)) {
          setIncidencias(data.contratos);
        } else if (Array.isArray(data)) {
          // Si devuelve directamente un array (estructura anterior)
          console.log('🔍 Debug - Estructura anterior, primera incidencia:', data[0]);
          setIncidencias(data);
        } else {
          throw new Error('Formato de datos no válido');
        }
      } catch (error) {
        console.error(error);
        setIncidencias([]);
      } finally {
        setLoading(false);
      }
    }
    fetchIncidencias();
  }, []);


  const verDetalle = (id: number, contrato?: ContratoConIncidencias) => {
    navigate(`/GestionIncidencia/${id}` , {
      state: contrato ? {
        contratoDireccion: contrato.Finca_Direccion,
        inquilinoNombre: contrato.Inquilino_NombreCompleto,
        inquilinoEmail: contrato.Inquilino_Mail,
        propietarioNombre: contrato.Propietario_NombreCompleto
      } : undefined
    });
  };

  const colorEstado = (estado: string) => {
    switch (estado.toLowerCase()) {
      case 'pendiente': return '#dc2626';  // rojo más sutil
      case 'en proceso': return '#d97706'; // naranja más sutil
      case 'resuelto': return '#059669';   // verde más sutil
      default: return '#6b7280';           // gris
    }
  };

  const toggleContrato = (contratoKey: string) => {
    setContratosExpandidos(prev => {
      const newSet = new Set(prev);
      if (newSet.has(contratoKey)) {
        newSet.delete(contratoKey);
      } else {
        newSet.add(contratoKey);
      }
      return newSet;
    });
  };

  const handleFiltroContrato = (campo: string, valor: string) => {
    setFiltrosContrato(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const limpiarFiltros = () => {
    setFiltrosContrato({
      direccion: '',
      inquilino: '',
      propietario: '',
      email: ''
    });
    setBusqueda('');
    setFiltroEstado('Todas');
    setFiltroAseguradoras(false);
  };

  const limpiarFiltrosAvanzados = () => {
    setFiltrosContrato({
      direccion: '',
      inquilino: '',
      propietario: '',
      email: ''
    });
    // No limpiar filtroAseguradoras - es independiente
  };

  const hasActiveFilters = useMemo(() => {
    return Object.values(filtrosContrato).some(v => (v || '').trim() !== '');
  }, [filtrosContrato]);

  // Filtrar incidencias por estado, búsqueda y filtros de contrato
  const incidenciasFiltradas = useMemo(() => {
    // Si los datos vienen de la API con la estructura de contratos
    if (Array.isArray(incidencias) && incidencias.length > 0 && 'Contrato_Codigo' in incidencias[0]) {
      // Para la nueva estructura, devolvemos los contratos con incidencias filtradas
      return (incidencias as ContratoConIncidencias[]).map((contrato) => ({
        ...contrato,
        incidencias: (contrato.incidencias || []).filter((inc) => {
          const estadoLower = (inc.estado || '').toLowerCase().trim();
          const filtroLower = (filtroEstado || '').toLowerCase().trim();
          const matchEstado =
            filtroEstado === 'Todas'
              ? true
              : filtroLower === 'en proceso'
                ? (estadoLower !== 'pendiente' && estadoLower !== 'resuelto')
                : estadoLower === filtroLower;
          const matchBusqueda = inc.titulo.toLowerCase().includes(busqueda.toLowerCase());
          const matchAseguradoras = !filtroAseguradoras || inc.aseguranza === true;
          
          // Debug del filtro de aseguradoras
          if (filtroAseguradoras) {
            console.log('🔍 Debug - Filtro aseguradoras activo:', {
              titulo: inc.titulo,
              aseguranza: inc.aseguranza,
              matchAseguradoras
            });
          }
          
          return matchEstado && matchBusqueda && matchAseguradoras;
        }).sort((a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime())
      })).filter((contrato) => {
        // Filtros de contrato
        const matchDireccion = !filtrosContrato.direccion || 
          contrato.Finca_Direccion.toLowerCase().includes(filtrosContrato.direccion.toLowerCase());
        const matchInquilino = !filtrosContrato.inquilino || 
          contrato.Inquilino_NombreCompleto.toLowerCase().includes(filtrosContrato.inquilino.toLowerCase());
        const matchPropietario = !filtrosContrato.propietario || 
          contrato.Propietario_NombreCompleto.toLowerCase().includes(filtrosContrato.propietario.toLowerCase());
        const matchEmail = !filtrosContrato.email || 
          contrato.Inquilino_Mail.toLowerCase().includes(filtrosContrato.email.toLowerCase());
        
        return matchDireccion && matchInquilino && matchPropietario && matchEmail && contrato.incidencias.length > 0;
      });
    } else {
      // Estructura anterior: array plano de incidencias
      return (incidencias as Incidencia[]).filter((inc) => {
        const { estado, titulo } = inc;
        const estadoLower = (estado || '').toLowerCase().trim();
        const filtroLower = (filtroEstado || '').toLowerCase().trim();
        const matchEstado =
          filtroEstado === 'Todas'
            ? true
            : filtroLower === 'en proceso'
              ? (estadoLower !== 'pendiente' && estadoLower !== 'resuelto')
              : estadoLower === filtroLower;
        const matchBusqueda = titulo.toLowerCase().includes(busqueda.toLowerCase());
        const matchAseguradoras = !filtroAseguradoras || inc.aseguranza === true;
        
        // Debug del filtro de aseguradoras (estructura anterior)
        if (filtroAseguradoras) {
          console.log('🔍 Debug - Filtro aseguradoras activo (estructura anterior):', {
            titulo,
            aseguranza: inc.aseguranza,
            matchAseguradoras
          });
        }
        
        return matchEstado && matchBusqueda && matchAseguradoras;
      }).sort((a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime());
    }
  }, [incidencias, filtroEstado, busqueda, filtrosContrato, filtroAseguradoras]);

  // Agrupar incidencias por contrato
  const incidenciasPorContrato = useMemo(() => {
    const agrupadas: Record<string, { contrato_codigo: string; inquilino_mail: string; incidencias: Incidencia[] }> = {};

    // Si los datos vienen de la API con la estructura de contratos
    if (Array.isArray(incidenciasFiltradas) && incidenciasFiltradas.length > 0 && 'Contrato_Codigo' in incidenciasFiltradas[0]) {
      // Estructura de la API: array de contratos con incidencias anidadas ya filtradas
      (incidenciasFiltradas as ContratoConIncidencias[]).forEach((contrato) => {
        const contratoKey = contrato.Contrato_Codigo.toString();
        agrupadas[contratoKey] = {
          contrato_codigo: contrato.Contrato_Codigo.toString(),
          inquilino_mail: contrato.Inquilino_Mail,
          incidencias: contrato.incidencias || []
        };
      });
    } else {
      // Estructura anterior: array plano de incidencias
      (incidenciasFiltradas as Incidencia[]).forEach((inc) => {
        const contratoKey = inc.contrato_codigo;
        if (!agrupadas[contratoKey]) {
          agrupadas[contratoKey] = { 
            contrato_codigo: inc.contrato_codigo, 
            inquilino_mail: inc.inquilino_mail, 
            incidencias: [] 
          };
        }
        agrupadas[contratoKey].incidencias.push(inc);
      });
      // Ordenar incidencias dentro de cada contrato por fecha de creación (más recientes primero)
      Object.values(agrupadas).forEach((grupo) => {
        grupo.incidencias.sort((a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime());
      });
    }

    return agrupadas;
  }, [incidenciasFiltradas]);

  return (
    <Layout title={t('header.panel')}>

        <section className="filters">
          <div className="filters-row">
            <div className="filtersLeft">
              <input
                type="search"
                className="searchInput"
                placeholder={t('panel.search')}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                autoComplete="off"
                aria-label="Buscar incidencias por título"
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  onClick={() => setFiltroAseguradoras(!filtroAseguradoras)}
                  type="button"
                  aria-label="Filtrar por aseguradoras"
                  style={{
                    fontSize: '12px',
                    padding: '6px 12px',
                    minWidth: 'auto',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    borderRadius: '6px',
                    border: filtroAseguradoras ? '1px solid #059669' : '1px solid #d1d5db',
                    background: filtroAseguradoras ? '#ecfdf5' : '#ffffff',
                    color: filtroAseguradoras ? '#047857' : '#374151',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    fontWeight: filtroAseguradoras ? '500' : '400',
                    boxShadow: filtroAseguradoras ? '0 1px 2px rgba(5, 150, 105, 0.1)' : 'none'
                  }}
                  onMouseEnter={(e) => {
                    if (!filtroAseguradoras) {
                      e.currentTarget.style.background = '#f9fafb';
                      e.currentTarget.style.borderColor = '#9ca3af';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!filtroAseguradoras) {
                      e.currentTarget.style.background = '#ffffff';
                      e.currentTarget.style.borderColor = '#d1d5db';
                    }
                  }}
                >
                  <ShieldCheckIcon style={{ 
                    width: '14px', 
                    height: '14px',
                    color: filtroAseguradoras ? '#059669' : '#6b7280'
                  }} />
                  {t('panel.insurance_filter')}
                </button>
                
                <button
                  className="filtersBtn"
                  onClick={() => setShowFilters(true)}
                  type="button"
                  aria-label="Abrir filtros avanzados"
                  style={hasActiveFilters ? { background: '#eff6ff', border: '1px solid #3b82f6', color: '#1d4ed8' } : undefined}
                >
                  <FunnelIcon style={{ width: '16px', height: '16px' }} />
                  {t('panel.filters')}
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={limpiarFiltrosAvanzados}
                    title={t('panel.clear_filters')}
                    aria-label={t('panel.clear_filters')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      border: '1px solid #e5e7eb',
                      background: '#ffffff',
                      color: '#374151',
                      cursor: 'pointer'
                    }}
                  >
                    <XMarkIcon style={{ width: '16px', height: '16px' }} />
                  </button>
                )}
              </div>
            </div>
            
            <nav className="estadoFilters" aria-label="Filtrar por estado">
              {estadosDisponibles.map((estado) => (
                <button
                  key={estado.key}
                  type="button"
                  className={`estadoBtn ${filtroEstado === estado.value ? 'active' : ''}`}
                  onClick={() => setFiltroEstado(estado.value)}
                >
                  {estado.label}
                </button>
              ))}
            </nav>
          </div>
        </section>

        <section className="listContainer" aria-live="polite" aria-busy={loading}>
          {loading ? (
            <div className="loading">{t('panel.loading')}</div>
          ) : Object.keys(incidenciasPorContrato).length === 0 ? (
            <p className="emptyMessage">{t('panel.empty')}</p>
          ) : (
            Object.entries(incidenciasPorContrato).map(([contratoKey, { contrato_codigo, incidencias }]) => {
              // Get the full contract data from the filtered data
              const contrato = incidenciasFiltradas.find(c => 
                'Contrato_Codigo' in c && c.Contrato_Codigo.toString() === contratoKey
              ) as ContratoConIncidencias | undefined;
              
              const isExpanded = contratosExpandidos.has(contratoKey);
              
              return (
                <article key={contratoKey} className="contractBlock" aria-label={`Contrato ${contrato_codigo}`}>
                  <div 
                    className="contractHeader" 
                    onClick={() => toggleContrato(contratoKey)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="contractHeaderContent">
                      <h2 className="contractTitle">{contrato?.Finca_Direccion || t('panel.contract')}</h2>
                      <div className="contractSummary">
                        {contrato && (
                          <div className="contractInfoCompact">
                            <div className="contractInfoRow">
                              <span className="contractInfoItem">
                                <strong>{t('panel.code_short')}:</strong> #{contrato_codigo}
                              </span>
                              <span className="contractInfoItem">
                                <strong>{t('panel.tenant_short')}:</strong> {contrato.Inquilino_NombreCompleto}
                              </span>
                            </div>
                            <div className="contractInfoRow">
                              <span className="contractInfoItem">
                                <strong>{t('panel.owner_short')}:</strong> {contrato.Propietario_NombreCompleto}
                              </span>
                              <span className="contractInfoItem">
                                <strong>{t('panel.email_short')}:</strong> {contrato.Inquilino_Mail}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="contractActions">
                      <div className="incidenciasCount">
                        {incidencias.length} {incidencias.length === 1 ? t('panel.incidents_count') : t('panel.incidents_count_plural')}
                      </div>
                      <div className={`expandIcon ${isExpanded ? 'expanded' : ''}`}>
                        {isExpanded ? (
                          <ChevronUpIcon style={{ width: '16px', height: '16px' }} />
                        ) : (
                          <ChevronDownIcon style={{ width: '16px', height: '16px' }} />
                        )}
                      </div>
                    </div>
                  </div>
                  {isExpanded && (
                    <ul className="contractIncidenciasList">
                      {incidencias.map(({ id, titulo, estado, fecha_creacion }) => (
                        <li
                          key={id}
                          className="incidenciaItem"
                          tabIndex={0}
                          onClick={() => verDetalle(id, contrato)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              verDetalle(id, contrato);
                            }
                          }}
                          role="button"
                          aria-label={`Ver detalles de ${titulo}`}
                        >
                          <div className="textoInfo">
                            <h3 className="titulo">{titulo}</h3>
                            <p className="fecha">{new Date(fecha_creacion).toLocaleDateString('es-ES')}</p>
                          </div>
                          <div className="estadoBadge" style={{ backgroundColor: colorEstado(estado) }}>
                            {estado}
                          </div>
                          <button className="verBtn" type="button">
                            <EyeIcon style={{ width: '16px', height: '16px' }} />
                            {t('panel.view')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })
          )}
        </section>

      {/* Popup de Filtros */}
      {showFilters && (
        <div className="filtersOverlay" onClick={() => setShowFilters(false)}>
          <div className="filtersPopup" onClick={(e) => e.stopPropagation()}>
            <div className="filtersHeader">
              <h3>{t('panel.advanced_filters')}</h3>
              <button
                className="closeBtn"
                onClick={() => setShowFilters(false)}
                type="button"
                aria-label="Cerrar filtros"
              >
                <XMarkIcon style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            
            <div className="filtersContent">
              <div className="filterGroup">
                <label htmlFor="filtro-direccion">
                  <BuildingOfficeIcon style={{ width: '14px', height: '14px', marginRight: '6px' }} />
                  {t('panel.address')}
                </label>
                <input
                  id="filtro-direccion"
                  type="text"
                  className="filterInput"
                  placeholder={t('panel.filter_by_address')}
                  value={filtrosContrato.direccion}
                  onChange={(e) => handleFiltroContrato('direccion', e.target.value)}
                />
              </div>

              <div className="filterGroup">
                <label htmlFor="filtro-inquilino">
                  <UserIcon style={{ width: '14px', height: '14px', marginRight: '6px' }} />
                  {t('panel.tenant')}
                </label>
                <input
                  id="filtro-inquilino"
                  type="text"
                  className="filterInput"
                  placeholder={t('panel.filter_by_tenant')}
                  value={filtrosContrato.inquilino}
                  onChange={(e) => handleFiltroContrato('inquilino', e.target.value)}
                />
              </div>

              <div className="filterGroup">
                <label htmlFor="filtro-propietario">
                  <UserGroupIcon style={{ width: '14px', height: '14px', marginRight: '6px' }} />
                  {t('panel.owner')}
                </label>
                <input
                  id="filtro-propietario"
                  type="text"
                  className="filterInput"
                  placeholder={t('panel.filter_by_owner')}
                  value={filtrosContrato.propietario}
                  onChange={(e) => handleFiltroContrato('propietario', e.target.value)}
                />
              </div>

              <div className="filterGroup">
                <label htmlFor="filtro-email">
                  <EnvelopeIcon style={{ width: '14px', height: '14px', marginRight: '6px' }} />
                  {t('panel.email')}
                </label>
                <input
                  id="filtro-email"
                  type="email"
                  className="filterInput"
                  placeholder={t('panel.filter_by_email')}
                  value={filtrosContrato.email}
                  onChange={(e) => handleFiltroContrato('email', e.target.value)}
                />
              </div>
            </div>

            <div className="filtersActions">
              <button
                className="clearFiltersBtn"
                onClick={limpiarFiltros}
                type="button"
              >
                {t('panel.clear_filters')}
              </button>
              <button
                className="applyFiltersBtn"
                onClick={() => setShowFilters(false)}
                type="button"
              >
                {t('panel.apply')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
