import React from "react";
import { createPortal } from "react-dom";
import { useFloating, offset, shift, flip } from "@floating-ui/react";
import tooltipContent from "../assets/tooltipContent.svg";

export function CursorTooltip({ children }) {
  const [open, setOpen] = React.useState(false);
  const [coords, setCoords] = React.useState({ x: 0, y: 0 });
  const { refs, floatingStyles } = useFloating({
    open,
    middleware: [
      offset(20), // отступ от курсора
      shift({
        crossAxis: true, // позволяет смещение по горизонтали
        padding: 20, // увеличиваем отступ от краев экрана
      }),
      flip({
        fallbackPlacements: ["top", "bottom", "left", "right"],
      }),
    ],
    strategy: "fixed", // используем fixed позиционирование
  });

  // создаём "виртуальный элемент" — точку, где находится курсор
  React.useEffect(() => {
    refs.setReference({
      getBoundingClientRect: () => ({
        x: coords.x,
        y: coords.y,
        width: 0,
        height: 0,
        top: coords.y,
        left: coords.x,
        right: coords.x,
        bottom: coords.y,
      }),
    });
  }, [coords, refs]);

  React.useEffect(() => {
    const handleHide = () => setOpen(false);
    window.addEventListener("scroll", handleHide, { passive: true });
    window.addEventListener("touchmove", handleHide, { passive: true });
    window.addEventListener("wheel", handleHide, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleHide);
      window.removeEventListener("touchmove", handleHide);
      window.removeEventListener("wheel", handleHide);
    };
  }, []);

  // Обработчики для touch-событий (мобильные устройства)
  const handleTouchStart = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    setCoords({ x: touch.clientX, y: touch.clientY });
    setOpen(true);
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    setCoords({ x: touch.clientX, y: touch.clientY });
  };

  const handleTouchEnd = (e) => {
    e.preventDefault();
    setOpen(false);
  };

  return (
    <div
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onMouseMove={(e) => setCoords({ x: e.clientX, y: e.clientY })}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ display: "inline-block" }}
    >
      {children}
      {open &&
        createPortal(
          <div
            ref={refs.setFloating}
            style={{
              ...floatingStyles,
              pointerEvents: "none",
              zIndex: 9999,
              // Дополнительное смещение по горизонтали (если нужно)
              transform: `translateX(55%) ${floatingStyles.transform || ""}`,
            }}
          >
            <div className="bg-black text-white px-[4px] min-[768px]:px-[5px] min-[1400px]:px-2 py-[3.5px] min-[768px]:py-[4.5px] min-[1400px]:py-[7px] border-[2.2px] border-white flex items-center gap-2 shadow-lg">
              <img
                src={tooltipContent}
                className=" min-[1600px]:w-[152px] min-[1600px]:h-[32px] min-[768px]:w-[101px] min-[768px]:h-[21px] w-[75px] h-[16px]"
                alt="tooltip"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
