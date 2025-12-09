import { useEffect } from "react";
import { createPortal } from "react-dom";
import CLOSE_ICON from "../assets/icons/close.svg";
import { cn } from "../utils/helpers";
import { lockBodyScroll, unlockBodyScroll } from "../../utils/bodyScrollLock";

const Modal = ({
  isOpen,
  onClose,
  children,
  title,
  closeIcon = true,
  className,
  isTableChange = false,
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

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 px-3 py-4 flex items-center justify-center bg-[#1F2A4499] overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={cn(
          "bg-white rounded-2xl p-5 max-w-lg w-full animate-fadeIn shadow-[0px_4px_14px_0px_#3F6BE840] my-auto max-h-[calc(100vh-2rem)] flex flex-col",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex ${
            title ? "justify-between" : "justify-end"
          } items-center flex-shrink-0`}
        >
          {title && (
            <div
              className={`${
                isTableChange
                  ? "text-lg font-semibold text-gray-900"
                  : "text-[14px] font-bold text-[#1F2A44]"
              }`}
            >
              {title}
            </div>
          )}
          {closeIcon && (
            <button
              className="cursor-pointer hover:scale-110 transition-transform duration-200 ease-in-out"
              onClick={onClose}
            >
              <img src={CLOSE_ICON} alt="close" />
            </button>
          )}
        </div>
        <div className="overflow-y-auto flex-1 min-h-0 pr-1">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
