import React from "react";
import tooltipContent from "../assets/tooltipContent.svg";

export const CustomTooltip = ({
  position,
  isVisible,
  isTouchDevice = false,
}) => {
  if (!isVisible) return null;

  // Вычисляем позицию с учетом границ экрана
  const getTooltipPosition = () => {
    const tooltipWidth = 200; // Примерная ширина тултипа
    const tooltipHeight = 50; // Примерная высота тултипа
    const margin = 10; // Отступ от краев экрана

    let x = position.x;
    let y = position.y;

    // Проверяем границы по горизонтали
    if (x - tooltipWidth / 2 < margin) {
      x = margin + tooltipWidth / 2;
    } else if (x + tooltipWidth / 2 > window.innerWidth - margin) {
      x = window.innerWidth - margin - tooltipWidth / 2;
    }

    // Проверяем границы по вертикали
    if (y - tooltipHeight < margin) {
      y = position.y + tooltipHeight + margin; // Показываем снизу
    }

    return { x, y };
  };

  const { x, y } = getTooltipPosition();

  return (
    <div
      className="fixed z-50 pointer-events-none"
      style={{
        left: x,
        top: y,
        transform: "translate(-50%, -100%)",
        maxWidth: "calc(100vw - 20px)",
      }}
    >
      <div
        className={`bg-black text-white px-[4px] min-[768px]:px-[5px] min-[1400px]:px-2 py-[3.5px] min-[768px]:py-[4.5px] min-[1400px]:py-[7px] border-[2.2px] border-white flex items-center gap-2 shadow-lg ${
          isTouchDevice ? "animate-pulse" : ""
        }`}
        style={{
          // Для мобильных устройств делаем тултип более заметным
          ...(isTouchDevice && {
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
            transform: "scale(1.05)",
          }),
        }}
      >
        <img
          src={tooltipContent}
          className=" min-[1600px]:w-[152px] min-[1600px]:h-[32px] min-[768px]:w-[101px] min-[768px]:h-[21px] w-[75px] h-[16px]"
          alt="tooltip"
        />
      </div>
    </div>
  );
};
