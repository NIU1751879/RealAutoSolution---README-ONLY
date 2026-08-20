var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// PanelScreen.tsx
import { useEffect, useState, useMemo } from 'react';
import '../styles/PanelScreen.css';
import Layout from '../components/Layout';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { FunnelIcon, ChevronDownIcon, ChevronUpIcon, EyeIcon, XMarkIcon, BuildingOfficeIcon, UserIcon, UserGroupIcon, EnvelopeIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
// Los estados se generarán dinámicamente usando las traducciones
export default function PanelScreen() {
    const [incidencias, setIncidencias] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtroEstado, setFiltroEstado] = useState('Todas');
    const [busqueda, setBusqueda] = useState('');
    const [contratosExpandidos, setContratosExpandidos] = useState(new Set());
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
        function fetchIncidencias() {
            return __awaiter(this, void 0, void 0, function* () {
                var _a, _b;
                setLoading(true);
                try {
                    const token = localStorage.getItem('token');
                    if (!token)
                        throw new Error('No autorizado: falta token');
                    const response = yield fetch('https://appibackend.onrender.com/obtener_incidencias', {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`,
                        },
                    });
                    if (!response.ok) {
                        throw new Error(`Error al obtener incidencias: ${response.statusText}`);
                    }
                    const data = yield response.json();
                    // Debug: Ver qué datos llegan del backend
                    console.log('🔍 Debug - Datos del backend:', data);
                    if ('contratos' in data && Array.isArray(data.contratos)) {
                        console.log('🔍 Debug - Estructura de contratos:', data.contratos[0]);
                        if ((_b = (_a = data.contratos[0]) === null || _a === void 0 ? void 0 : _a.incidencias) === null || _b === void 0 ? void 0 : _b[0]) {
                            console.log('🔍 Debug - Primera incidencia:', data.contratos[0].incidencias[0]);
                            console.log('🔍 Debug - Campo aseguranza:', data.contratos[0].incidencias[0].aseguranza);
                        }
                    }
                    // Si la API devuelve un objeto con contratos, extraer el array de contratos
                    if ('contratos' in data && Array.isArray(data.contratos)) {
                        setIncidencias(data.contratos);
                    }
                    else if (Array.isArray(data)) {
                        // Si devuelve directamente un array (estructura anterior)
                        console.log('🔍 Debug - Estructura anterior, primera incidencia:', data[0]);
                        setIncidencias(data);
                    }
                    else {
                        throw new Error('Formato de datos no válido');
                    }
                }
                catch (error) {
                    console.error(error);
                    setIncidencias([]);
                }
                finally {
                    setLoading(false);
                }
            });
        }
        fetchIncidencias();
    }, []);
    const verDetalle = (id, contrato) => {
        navigate(`/GestionIncidencia/${id}`, {
            state: contrato ? {
                contratoDireccion: contrato.Finca_Direccion,
                inquilinoNombre: contrato.Inquilino_NombreCompleto,
                inquilinoEmail: contrato.Inquilino_Mail,
                propietarioNombre: contrato.Propietario_NombreCompleto
            } : undefined
        });
    };
    const colorEstado = (estado) => {
        switch (estado.toLowerCase()) {
            case 'pendiente': return '#dc2626'; // rojo más sutil
            case 'en proceso': return '#d97706'; // naranja más sutil
            case 'resuelto': return '#059669'; // verde más sutil
            default: return '#6b7280'; // gris
        }
    };
    const toggleContrato = (contratoKey) => {
        setContratosExpandidos(prev => {
            const newSet = new Set(prev);
            if (newSet.has(contratoKey)) {
                newSet.delete(contratoKey);
            }
            else {
                newSet.add(contratoKey);
            }
            return newSet;
        });
    };
    const handleFiltroContrato = (campo, valor) => {
        setFiltrosContrato(prev => (Object.assign(Object.assign({}, prev), { [campo]: valor })));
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
            return incidencias.map((contrato) => (Object.assign(Object.assign({}, contrato), { incidencias: (contrato.incidencias || []).filter((inc) => {
                    const estadoLower = (inc.estado || '').toLowerCase().trim();
                    const filtroLower = (filtroEstado || '').toLowerCase().trim();
                    const matchEstado = filtroEstado === 'Todas'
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
                }).sort((a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime()) }))).filter((contrato) => {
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
        }
        else {
            // Estructura anterior: array plano de incidencias
            return incidencias.filter((inc) => {
                const { estado, titulo } = inc;
                const estadoLower = (estado || '').toLowerCase().trim();
                const filtroLower = (filtroEstado || '').toLowerCase().trim();
                const matchEstado = filtroEstado === 'Todas'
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
        const agrupadas = {};
        // Si los datos vienen de la API con la estructura de contratos
        if (Array.isArray(incidenciasFiltradas) && incidenciasFiltradas.length > 0 && 'Contrato_Codigo' in incidenciasFiltradas[0]) {
            // Estructura de la API: array de contratos con incidencias anidadas ya filtradas
            incidenciasFiltradas.forEach((contrato) => {
                const contratoKey = contrato.Contrato_Codigo.toString();
                agrupadas[contratoKey] = {
                    contrato_codigo: contrato.Contrato_Codigo.toString(),
                    inquilino_mail: contrato.Inquilino_Mail,
                    incidencias: contrato.incidencias || []
                };
            });
        }
        else {
            // Estructura anterior: array plano de incidencias
            incidenciasFiltradas.forEach((inc) => {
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
    return (_jsxs(Layout, { title: t('header.panel'), children: [_jsx("section", { className: "filters", children: _jsxs("div", { className: "filters-row", children: [_jsxs("div", { className: "filtersLeft", children: [_jsx("input", { type: "search", className: "searchInput", placeholder: t('panel.search'), value: busqueda, onChange: (e) => setBusqueda(e.target.value), autoComplete: "off", "aria-label": "Buscar incidencias por t\u00EDtulo" }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px' }, children: [_jsxs("button", { onClick: () => setFiltroAseguradoras(!filtroAseguradoras), type: "button", "aria-label": "Filtrar por aseguradoras", style: {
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
                                            }, onMouseEnter: (e) => {
                                                if (!filtroAseguradoras) {
                                                    e.currentTarget.style.background = '#f9fafb';
                                                    e.currentTarget.style.borderColor = '#9ca3af';
                                                }
                                            }, onMouseLeave: (e) => {
                                                if (!filtroAseguradoras) {
                                                    e.currentTarget.style.background = '#ffffff';
                                                    e.currentTarget.style.borderColor = '#d1d5db';
                                                }
                                            }, children: [_jsx(ShieldCheckIcon, { style: {
                                                        width: '14px',
                                                        height: '14px',
                                                        color: filtroAseguradoras ? '#059669' : '#6b7280'
                                                    } }), t('panel.insurance_filter')] }), _jsxs("button", { className: "filtersBtn", onClick: () => setShowFilters(true), type: "button", "aria-label": "Abrir filtros avanzados", style: hasActiveFilters ? { background: '#eff6ff', border: '1px solid #3b82f6', color: '#1d4ed8' } : undefined, children: [_jsx(FunnelIcon, { style: { width: '16px', height: '16px' } }), t('panel.filters')] }), hasActiveFilters && (_jsx("button", { type: "button", onClick: limpiarFiltrosAvanzados, title: t('panel.clear_filters'), "aria-label": t('panel.clear_filters'), style: {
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
                                            }, children: _jsx(XMarkIcon, { style: { width: '16px', height: '16px' } }) }))] })] }), _jsx("nav", { className: "estadoFilters", "aria-label": "Filtrar por estado", children: estadosDisponibles.map((estado) => (_jsx("button", { type: "button", className: `estadoBtn ${filtroEstado === estado.value ? 'active' : ''}`, onClick: () => setFiltroEstado(estado.value), children: estado.label }, estado.key))) })] }) }), _jsx("section", { className: "listContainer", "aria-live": "polite", "aria-busy": loading, children: loading ? (_jsx("div", { className: "loading", children: t('panel.loading') })) : Object.keys(incidenciasPorContrato).length === 0 ? (_jsx("p", { className: "emptyMessage", children: t('panel.empty') })) : (Object.entries(incidenciasPorContrato).map(([contratoKey, { contrato_codigo, incidencias }]) => {
                    // Get the full contract data from the filtered data
                    const contrato = incidenciasFiltradas.find(c => 'Contrato_Codigo' in c && c.Contrato_Codigo.toString() === contratoKey);
                    const isExpanded = contratosExpandidos.has(contratoKey);
                    return (_jsxs("article", { className: "contractBlock", "aria-label": `Contrato ${contrato_codigo}`, children: [_jsxs("div", { className: "contractHeader", onClick: () => toggleContrato(contratoKey), style: { cursor: 'pointer' }, children: [_jsxs("div", { className: "contractHeaderContent", children: [_jsx("h2", { className: "contractTitle", children: (contrato === null || contrato === void 0 ? void 0 : contrato.Finca_Direccion) || t('panel.contract') }), _jsx("div", { className: "contractSummary", children: contrato && (_jsxs("div", { className: "contractInfoCompact", children: [_jsxs("div", { className: "contractInfoRow", children: [_jsxs("span", { className: "contractInfoItem", children: [_jsxs("strong", { children: [t('panel.code_short'), ":"] }), " #", contrato_codigo] }), _jsxs("span", { className: "contractInfoItem", children: [_jsxs("strong", { children: [t('panel.tenant_short'), ":"] }), " ", contrato.Inquilino_NombreCompleto] })] }), _jsxs("div", { className: "contractInfoRow", children: [_jsxs("span", { className: "contractInfoItem", children: [_jsxs("strong", { children: [t('panel.owner_short'), ":"] }), " ", contrato.Propietario_NombreCompleto] }), _jsxs("span", { className: "contractInfoItem", children: [_jsxs("strong", { children: [t('panel.email_short'), ":"] }), " ", contrato.Inquilino_Mail] })] })] })) })] }), _jsxs("div", { className: "contractActions", children: [_jsxs("div", { className: "incidenciasCount", children: [incidencias.length, " ", incidencias.length === 1 ? t('panel.incidents_count') : t('panel.incidents_count_plural')] }), _jsx("div", { className: `expandIcon ${isExpanded ? 'expanded' : ''}`, children: isExpanded ? (_jsx(ChevronUpIcon, { style: { width: '16px', height: '16px' } })) : (_jsx(ChevronDownIcon, { style: { width: '16px', height: '16px' } })) })] })] }), isExpanded && (_jsx("ul", { className: "contractIncidenciasList", children: incidencias.map(({ id, titulo, estado, fecha_creacion }) => (_jsxs("li", { className: "incidenciaItem", tabIndex: 0, onClick: () => verDetalle(id, contrato), onKeyDown: (e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            verDetalle(id, contrato);
                                        }
                                    }, role: "button", "aria-label": `Ver detalles de ${titulo}`, children: [_jsxs("div", { className: "textoInfo", children: [_jsx("h3", { className: "titulo", children: titulo }), _jsx("p", { className: "fecha", children: new Date(fecha_creacion).toLocaleDateString('es-ES') })] }), _jsx("div", { className: "estadoBadge", style: { backgroundColor: colorEstado(estado) }, children: estado }), _jsxs("button", { className: "verBtn", type: "button", children: [_jsx(EyeIcon, { style: { width: '16px', height: '16px' } }), t('panel.view')] })] }, id))) }))] }, contratoKey));
                })) }), showFilters && (_jsx("div", { className: "filtersOverlay", onClick: () => setShowFilters(false), children: _jsxs("div", { className: "filtersPopup", onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: "filtersHeader", children: [_jsx("h3", { children: t('panel.advanced_filters') }), _jsx("button", { className: "closeBtn", onClick: () => setShowFilters(false), type: "button", "aria-label": "Cerrar filtros", children: _jsx(XMarkIcon, { style: { width: '20px', height: '20px' } }) })] }), _jsxs("div", { className: "filtersContent", children: [_jsxs("div", { className: "filterGroup", children: [_jsxs("label", { htmlFor: "filtro-direccion", children: [_jsx(BuildingOfficeIcon, { style: { width: '14px', height: '14px', marginRight: '6px' } }), t('panel.address')] }), _jsx("input", { id: "filtro-direccion", type: "text", className: "filterInput", placeholder: t('panel.filter_by_address'), value: filtrosContrato.direccion, onChange: (e) => handleFiltroContrato('direccion', e.target.value) })] }), _jsxs("div", { className: "filterGroup", children: [_jsxs("label", { htmlFor: "filtro-inquilino", children: [_jsx(UserIcon, { style: { width: '14px', height: '14px', marginRight: '6px' } }), t('panel.tenant')] }), _jsx("input", { id: "filtro-inquilino", type: "text", className: "filterInput", placeholder: t('panel.filter_by_tenant'), value: filtrosContrato.inquilino, onChange: (e) => handleFiltroContrato('inquilino', e.target.value) })] }), _jsxs("div", { className: "filterGroup", children: [_jsxs("label", { htmlFor: "filtro-propietario", children: [_jsx(UserGroupIcon, { style: { width: '14px', height: '14px', marginRight: '6px' } }), t('panel.owner')] }), _jsx("input", { id: "filtro-propietario", type: "text", className: "filterInput", placeholder: t('panel.filter_by_owner'), value: filtrosContrato.propietario, onChange: (e) => handleFiltroContrato('propietario', e.target.value) })] }), _jsxs("div", { className: "filterGroup", children: [_jsxs("label", { htmlFor: "filtro-email", children: [_jsx(EnvelopeIcon, { style: { width: '14px', height: '14px', marginRight: '6px' } }), t('panel.email')] }), _jsx("input", { id: "filtro-email", type: "email", className: "filterInput", placeholder: t('panel.filter_by_email'), value: filtrosContrato.email, onChange: (e) => handleFiltroContrato('email', e.target.value) })] })] }), _jsxs("div", { className: "filtersActions", children: [_jsx("button", { className: "clearFiltersBtn", onClick: limpiarFiltros, type: "button", children: t('panel.clear_filters') }), _jsx("button", { className: "applyFiltersBtn", onClick: () => setShowFilters(false), type: "button", children: t('panel.apply') })] })] }) }))] }));
}
