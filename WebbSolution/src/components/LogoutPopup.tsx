import React, { useState, useEffect } from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import '../styles/LogoutPopup.css';

interface LogoutPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LogoutPopup: React.FC<LogoutPopupProps> = ({ isOpen, onClose }) => {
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

  if (!isOpen) return null;

  return (
    <div 
      className={`logout-overlay ${isClosing ? 'closing' : ''}`} 
      onClick={handleClose}
    >
      <div className="logout-popup" onClick={(e) => e.stopPropagation()}>
        <div className="logout-icon">
          <CheckCircleIcon style={{ width: '48px', height: '48px' }} />
        </div>
        <h3 className="logout-title">Sesión cerrada</h3>
        <p className="logout-message">
          Has cerrado sesión correctamente. Gracias por usar la aplicación.
        </p>
        <button className="logout-button" onClick={handleClose}>
          Entendido
        </button>
      </div>
    </div>
  );
};
