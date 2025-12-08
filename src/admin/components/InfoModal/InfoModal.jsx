import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  lockBodyScroll,
  unlockBodyScroll,
} from "../../../utils/bodyScrollLock";
import "./InfoModal.css";

// SVG иконка для успешного действия (часы/время)
const TimeIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      cx="60"
      cy="60"
      r="50"
      stroke="#3F6BE8"
      strokeWidth="4"
      fill="none"
      className="time-circle"
    />
    <circle cx="60" cy="60" r="8" fill="#3F6BE8" className="time-center" />
    <line
      x1="60"
      y1="60"
      x2="60"
      y2="30"
      stroke="#3F6BE8"
      strokeWidth="4"
      strokeLinecap="round"
      className="time-hour-hand"
    />
    <line
      x1="60"
      y1="60"
      x2="85"
      y2="60"
      stroke="#3F6BE8"
      strokeWidth="3"
      strokeLinecap="round"
      className="time-minute-hand"
    />
    <circle
      cx="60"
      cy="60"
      r="50"
      stroke="#3F6BE8"
      strokeWidth="2"
      fill="none"
      opacity="0.2"
      className="time-outer-ring"
    />
  </svg>
);

// SVG иконка для информации
const InfoIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      cx="60"
      cy="60"
      r="50"
      stroke="#3F6BE8"
      strokeWidth="4"
      fill="none"
      className="info-circle"
    />
    <path
      d="M60 35 L60 50 M60 65 L60 85"
      stroke="#3F6BE8"
      strokeWidth="6"
      strokeLinecap="round"
      className="info-line"
    />
    <circle cx="60" cy="30" r="4" fill="#3F6BE8" className="info-dot" />
  </svg>
);

// SVG иконка для успеха
const SuccessIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      cx="60"
      cy="60"
      r="50"
      stroke="#10B981"
      strokeWidth="4"
      fill="none"
      className="success-circle"
    />
    <path
      d="M40 60 L55 75 L80 45"
      stroke="#10B981"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      className="success-check"
    />
  </svg>
);

// SVG иконка для ошибки
const ErrorIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      cx="60"
      cy="60"
      r="50"
      stroke="#E07C7C"
      strokeWidth="4"
      fill="none"
      className="error-circle"
    />
    <path
      d="M40 40 L80 80 M80 40 L40 80"
      stroke="#E07C7C"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="error-cross"
    />
    <circle
      cx="60"
      cy="60"
      r="50"
      stroke="#E07C7C"
      strokeWidth="2"
      fill="none"
      opacity="0.2"
      className="error-outer-ring"
    />
  </svg>
);

const InfoModal = ({
  isOpen,
  onClose,
  text,
  icon = "time", // "time", "info", "success", "error", или кастомный компонент
  title,
  showCloseButton = true,
  autoClose = false,
  autoCloseDelay = 0, // в миллисекундах, 0 = не закрывать автоматически
}) => {
  useEffect(() => {
    if (isOpen) {
      lockBodyScroll();
    }
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("keydown", handleEsc);
      if (isOpen) {
        unlockBodyScroll();
      }
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && autoClose && autoCloseDelay > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, autoCloseDelay);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoClose, autoCloseDelay, onClose]);

  if (!isOpen) return null;

  const renderIcon = () => {
    if (React.isValidElement(icon)) {
      return icon;
    }

    if (typeof icon === "function") {
      const IconComponent = icon;
      return <IconComponent className="info-modal-icon" />;
    }

    switch (icon) {
      case "time":
        return <TimeIcon className="info-modal-icon" />;
      case "info":
        return <InfoIcon className="info-modal-icon" />;
      case "success":
        return <SuccessIcon className="info-modal-icon" />;
      case "error":
        return <ErrorIcon className="info-modal-icon" />;
      default:
        return <TimeIcon className="info-modal-icon" />;
    }
  };

  return createPortal(
    <div className="info-modal-overlay" onClick={onClose}>
      <div className="info-modal-content" onClick={(e) => e.stopPropagation()}>
        {showCloseButton && (
          <button
            className="info-modal-close"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M18 6L6 18M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        <div className="info-modal-body">
          <div className="info-modal-icon-wrapper">{renderIcon()}</div>

          {title && <h2 className="info-modal-title">{title}</h2>}

          <p className="info-modal-text">{text}</p>
        </div>

        <div className="info-modal-footer">
          <button className="info-modal-button" onClick={onClose}>
            Понятно
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default InfoModal;
