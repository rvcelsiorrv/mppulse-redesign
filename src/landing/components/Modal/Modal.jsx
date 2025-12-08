import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import CLOSE_ICON from "../../assets/close.svg";
import {
  lockBodyScroll,
  unlockBodyScroll,
} from "../../../utils/bodyScrollLock";

const Modal = ({ isOpen, onClose, children, modalType, isAdmin }) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setShouldRender(true);
    const openTimer = window.setTimeout(() => setIsAnimating(true), 10);

    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEsc);
    lockBodyScroll();

    return () => {
      window.removeEventListener("keydown", handleEsc);
      window.clearTimeout(openTimer);
      unlockBodyScroll();
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen || !shouldRender) return;

    setIsAnimating(false);
    const closeTimer = window.setTimeout(() => setShouldRender(false), 300);

    return () => {
      window.clearTimeout(closeTimer);
    };
  }, [isOpen, shouldRender]);

  if (!shouldRender) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-5 max-md:items-start max-md:overflow-y-auto transition-all duration-300 ease-out ${
        isAnimating ? "bg-black/80 opacity-100" : "bg-black/0 opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-[30px] max-[1900px]:rounded-[17.67px] max-md:rounded-[20px] w-full shadow-[0px_4px_14px_0px_#3F6BE840] relative max-w-[1202px] max-[1900px]:max-w-[708px] max-md:max-w-full max-md:my-4 transition-all duration-300 ease-out transform ${
          isAnimating
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`bg-white rounded-[30px] max-[1900px]:rounded-[17.67px] max-md:rounded-[20px] flex justify-end items-center px-[35px] pt-[35px] pb-[15px] max-[1900px]:px-[20.62px] max-[1900px]:pt-[20.62px] max-[1900px]:pb-[9.82px] max-md:px-[21px] max-md:pb-0 transition-all duration-300 delay-100 ${
            isAnimating ? "opacity-100" : "opacity-0"
          }`}
        >
          <button
            className="cursor-pointer hover:scale-110 transition-transform duration-200 ease-in-out max-[1900px]:size-[17.67px]"
            onClick={onClose}
          >
            <img src={CLOSE_ICON} alt="close" />
          </button>
        </div>
        <div
          className={`bg-white ${
            modalType === "slider" ? "pb-0" : "pb-0"
          } rounded-[30px] max-[1900px]:rounded-[17.67px] max-md:rounded-[20px] transition-all duration-300 delay-150 ${
            isAnimating
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2"
          }`}
        >
          {children}
        </div>
        <div className="shadow-xl -z-10 absolute top-0 right-1/2 translate-x-1/2 w-[calc(100%-26px)] min-[768px]:w-[calc(100%-60px)] min-[1600px]:w-[calc(100%-100px)] h-[calc(100%+25px)] max-[1900px]:h-[calc(100%+15px)] rounded-[25px] max-[1900px]:rounded-[17.67px] max-md:rounded-[20px] bg-white opacity-50"></div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
