import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import '../styles/LogoutPopup.css';
export const LogoutPopup = ({ isOpen, onClose }) => {
    const [isClosing, setIsClosing] = useState(false);
    useEffect(() => {
        if (isOpen) {
            setIsClosing(false);
        }
    }, [isOpen]);
    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
        }, 200);
    };
    if (!isOpen)
        return null;
    return (_jsx("div", { className: `logout-overlay ${isClosing ? 'closing' : ''}`, onClick: handleClose, children: _jsxs("div", { className: "logout-popup", onClick: (e) => e.stopPropagation(), children: [_jsx("div", { className: "logout-icon", children: _jsx(CheckCircleIcon, { style: { width: '48px', height: '48px' } }) }), _jsx("h3", { className: "logout-title", children: "Sesi\u00F3n cerrada" }), _jsx("p", { className: "logout-message", children: "Has cerrado sesi\u00F3n correctamente. Gracias por usar la aplicaci\u00F3n." }), _jsx("button", { className: "logout-button", onClick: handleClose, children: "Entendido" })] }) }));
};
