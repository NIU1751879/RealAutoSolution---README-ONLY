import React, { useEffect, useState } from 'react';
import '../styles/NotifyPopup.css';

interface NotifyPopupProps {
  message: string;
  type?: 'success' | 'warning' | 'error' | 'info';
  isOpen: boolean;
  durationMs?: number;
  onClose: () => void;
  icon?: React.ReactNode;
}

export const NotifyPopup: React.FC<NotifyPopupProps> = ({
  message,
  type = 'info',
  isOpen,
  durationMs = 2200,
  onClose,
  icon,
}) => {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setClosing(false);
    const t = setTimeout(() => {
      setClosing(true);
      const t2 = setTimeout(onClose, 180);
      return () => clearTimeout(t2);
    }, durationMs);
    return () => clearTimeout(t);
  }, [isOpen, durationMs, onClose]);

  if (!isOpen) return null;

  return (
    <div className={`notify-wrapper ${closing ? 'closing' : ''}`}>
      <div className={`notify-popup ${type}`} role="status" aria-live="polite">
        {icon ? (
          <span className="notify-icon" aria-hidden="true">{icon}</span>
        ) : (
          <div className="notify-dot" />
        )}
        <span className="notify-text">{message}</span>
      </div>
    </div>
  );
};


