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
import React, { useState, useRef, useMemo } from 'react';
import { BuildingOfficeIcon, TagIcon, ExclamationTriangleIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useLanguage } from '../contexts/LanguageContext';
import '../styles/NuevaIncidencia.css';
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
    const [inquilinoSeleccionado, setInquilinoSeleccionado] = useState(null);
    const [contratos, setContratos] = useState([]);
    const [cargandoInquilinos, setCargandoInquilinos] = useState(false);
    const [tipo, setTipo] = useState('');
    const [titulo, setTitulo] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [urgencia, setUrgencia] = useState('');
    const [estado] = useState('Pendiente');
    // Archivos eliminados de la UI; mantenemos estado si se requiere en el futuro
    const [archivos] = useState([]);
    const [enviando, setEnviando] = useState(false);
    const [inmuebleFocus, setInmuebleFocus] = useState(false);
    const inputRef = useRef(null);
    const navigate = useNavigate();
    const { t } = useLanguage();
    // Cargar contratos con inquilinos
    const cargarContratos = () => __awaiter(this, void 0, void 0, function* () {
        setCargandoInquilinos(true);
        try {
            const token = localStorage.getItem('token');
            if (!token)
                throw new Error('Token no encontrado');
            const response = yield fetch('https://appibackend.onrender.com/obtener_incidencias', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });
            if (!response.ok) {
                throw new Error(`Error al obtener contratos: ${response.statusText}`);
            }
            const data = yield response.json();
            if ('contratos' in data && Array.isArray(data.contratos)) {
                setContratos(data.contratos);
            }
            else {
                setContratos([]);
            }
        }
        catch (error) {
            console.error('Error al cargar contratos:', error);
            setContratos([]);
        }
        finally {
            setCargandoInquilinos(false);
        }
    });
    // Extraer inquilinos únicos de los contratos
    const inquilinosDisponibles = useMemo(() => {
        const inquilinosMap = new Map();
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
    const inquilinosFiltrados = inquilinosDisponibles.filter((i) => i.nombre.toLowerCase().includes(inquilinoFiltro.toLowerCase()) ||
        i.email.toLowerCase().includes(inquilinoFiltro.toLowerCase()));
    // Cargar contratos al montar el componente
    React.useEffect(() => {
        cargarContratos();
    }, []);
    // Cierra el dropdown si se hace click fuera
    React.useEffect(() => {
        function handleClickOutside(event) {
            if (inputRef.current && !inputRef.current.contains(event.target)) {
                setInmuebleFocus(false);
            }
        }
        if (inmuebleFocus) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        else {
            document.removeEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [inmuebleFocus]);
    // add/update/remove de archivos eliminado de la UI para compactar la pantalla
    const handleSubmit = (e) => __awaiter(this, void 0, void 0, function* () {
        e.preventDefault();
        if (!inquilinoSeleccionado || !tipo || !titulo.trim() || !descripcion.trim()) {
            alert(t('new.error_required'));
            return;
        }
        try {
            setEnviando(true);
            const token = localStorage.getItem('token');
            if (!token)
                throw new Error('Token no encontrado');
            const fechaIso = new Date().toISOString();
            const body = {
                titulo: titulo,
                descripcion: descripcion,
                propiedad_id: (inquilinoSeleccionado === null || inquilinoSeleccionado === void 0 ? void 0 : inquilinoSeleccionado.id) ? String(inquilinoSeleccionado.id) : '',
                tipo: tipo,
                urgencia: urgencia || 'Media',
                estado: estado,
                fecha_creacion: fechaIso,
                actualizado_en: fechaIso,
                archivos: archivos.filter(a => a.url.trim()).map(a => ({ type: a.type || 'image', url: a.url.trim() })),
                correo_inquilino: (inquilinoSeleccionado === null || inquilinoSeleccionado === void 0 ? void 0 : inquilinoSeleccionado.email) || ''
            };
            const res = yield fetch('https://appibackend.onrender.com/nueva-incidencia', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(body),
            });
            const result = yield res.json().catch(() => ({}));
            if (!res.ok)
                throw new Error(result.detail || 'Error');
            alert(t('new.success_created'));
            navigate(-1);
        }
        catch (err) {
            alert(err instanceof Error ? err.message : t('new.error_generic'));
        }
        finally {
            setEnviando(false);
        }
    });
    return (_jsx(Layout, { title: t('header.new'), children: _jsx("div", { className: "nueva-incidencia-content", children: _jsxs("div", { className: "nueva-incidencia-card", children: [_jsxs("div", { className: "form-header", children: [_jsx("h2", { className: "form-title", children: t('new.form_title') }), _jsx("p", { className: "form-subtitle", children: t('new.form_subtitle') })] }), _jsxs("form", { className: "nueva-incidencia-form", autoComplete: "off", onSubmit: handleSubmit, children: [_jsxs("section", { className: "bloque", children: [_jsxs("h2", { className: "titulo-con-icono", children: [t('gestion.data'), _jsx(DocumentTextIcon, { style: { width: '18px', height: '18px' } })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }, children: [_jsxs("div", { className: "form-group", style: { position: 'relative' }, children: [_jsxs("label", { htmlFor: "inquilino", className: "form-label", style: { display: 'flex', alignItems: 'center', gap: '6px' }, children: [_jsx(BuildingOfficeIcon, { style: { width: '14px', height: '14px', color: '#64748b' } }), t('new.assign_tenant')] }), _jsx("input", { id: "inquilino", type: "text", placeholder: t('new.search_tenant_placeholder'), value: inquilinoFiltro, onChange: e => setInquilinoFiltro(e.target.value), className: "input", ref: inputRef, onFocus: () => setInmuebleFocus(true), autoComplete: "off" }), inmuebleFocus && (_jsx("div", { className: "dropdown-menu-nueva", children: cargandoInquilinos ? (_jsx("div", { className: "dropdown-item-nueva no-result", children: t('common.loading') })) : inquilinosFiltrados.length === 0 ? (_jsx("div", { className: "dropdown-item-nueva no-result", children: t('new.no_results') })) : (inquilinosFiltrados.map((i) => (_jsx("div", { className: `dropdown-item-nueva${(inquilinoSeleccionado === null || inquilinoSeleccionado === void 0 ? void 0 : inquilinoSeleccionado.id) === i.id ? ' selected' : ''}`, onClick: () => {
                                                                setInquilinoSeleccionado(i);
                                                                setInquilinoFiltro(`${i.nombre} · ${i.email}`);
                                                                setInmuebleFocus(false);
                                                            }, children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column' }, children: [_jsx("span", { children: i.nombre }), _jsx("span", { style: { color: '#9ca3af', fontSize: '11px' }, children: i.email })] }) }, i.id)))) }))] }), _jsxs("div", { className: "form-group", children: [_jsxs("label", { htmlFor: "tipo", className: "form-label", style: { display: 'flex', alignItems: 'center', gap: '6px' }, children: [_jsx(TagIcon, { style: { width: '14px', height: '14px', color: '#64748b' } }), t('new.incident_type')] }), _jsxs("select", { id: "tipo", value: tipo, onChange: e => setTipo(e.target.value), className: "input", children: [_jsx("option", { value: "", children: t('new.select_incident_type') }), tiposIncidencia.map((t) => (_jsx("option", { value: t, children: t }, t)))] })] }), _jsxs("div", { className: "form-group", children: [_jsxs("label", { htmlFor: "urgencia", className: "form-label", style: { display: 'flex', alignItems: 'center', gap: '6px' }, children: [_jsx(ExclamationTriangleIcon, { style: { width: '14px', height: '14px', color: '#64748b' } }), t('gestion.urgency')] }), _jsxs("select", { id: "urgencia", value: urgencia, onChange: e => setUrgencia(e.target.value), className: "input", children: [_jsx("option", { value: "", children: t('new.select_urgency') }), _jsx("option", { value: "Baixa", children: t('new.urgency_low') }), _jsx("option", { value: "Mitjana", children: t('new.urgency_medium') }), _jsx("option", { value: "Alta", children: t('new.urgency_high') })] })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { className: "form-label", children: t('gestion.state') }), _jsx("input", { type: "text", className: "input", value: estado, disabled: true })] })] })] }), _jsxs("section", { className: "bloque", children: [_jsxs("h2", { className: "titulo-con-icono", children: [t('gestion.description'), _jsx(DocumentTextIcon, { style: { width: '18px', height: '18px' } })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "titulo", className: "form-label", children: t('new.incident_title_label') }), _jsx("input", { id: "titulo", type: "text", placeholder: t('new.incident_title_placeholder'), value: titulo, onChange: e => setTitulo(e.target.value), className: "input", style: { width: '100%' } })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { htmlFor: "descripcion", className: "form-label", children: t('new.incident_description') }), _jsx("textarea", { id: "descripcion", placeholder: t('new.incident_description_placeholder'), value: descripcion, onChange: e => setDescripcion(e.target.value), className: "input", rows: 10, style: { width: '100%' } })] })] }), _jsxs("div", { className: "form-actions", style: { display: 'flex', gap: '8px', justifyContent: 'flex-end' }, children: [_jsx("button", { type: "button", className: "boton-secundario", onClick: () => navigate(-1), children: t('common.cancel') }), _jsx("button", { type: "submit", className: "boton-principal", disabled: enviando, children: enviando ? t('gestion.sending') : t('button.submit') })] })] })] }) }) }));
}
