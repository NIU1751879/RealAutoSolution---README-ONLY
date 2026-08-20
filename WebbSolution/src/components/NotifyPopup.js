import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import '../styles/NotifyPopup.css';
export const NotifyPopup = ({ message, type = 'info', isOpen, durationMs = 2200, onClose, icon, }) => {
    const [closing, setClosing] = useState(false);
    useEffect(() => {
        if (!isOpen)
            return;
        setClosing(false);
        const t = setTimeout(() => {
            setClosing(true);
            const t2 = setTimeout(onClose, 180);
            return () => clearTimeout(t2);
        }, durationMs);
        return () => clearTimeout(t);
    }, [isOpen, durationMs, onClose]);
    if (!isOpen)
        return null;
    return (_jsx("div", { className: `notify-wrapper ${closing ? 'closing' : ''}`, children: _jsxs("div", { className: `notify-popup ${type}`, role: "status", "aria-live": "polite", children: [icon ? (_jsx("span", { className: "notify-icon", "aria-hidden": "true", children: icon })) : (_jsx("div", { className: "notify-dot" })), _jsx("span", { className: "notify-text", children: message })] }) }));
};
