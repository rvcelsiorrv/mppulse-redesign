import React, { useState } from "react";

export const PeriodToggle = ({ onPeriodChange }) => {
  const [selectedPeriod, setSelectedPeriod] = useState("1 месяц");
  const [isAnimating, setIsAnimating] = useState(false);

  const handlePeriodChange = (period) => {
    if (period === selectedPeriod || isAnimating) return;

    setIsAnimating(true);
    setSelectedPeriod(period);

    if (onPeriodChange) {
      onPeriodChange(period);
    }

    // Сброс анимации через небольшую задержку
    setTimeout(() => {
      setIsAnimating(false);
    }, 300);
  };

  return (
    <div
      className={`bg-white flex items-center w-[230px] min-[768px]:w-[280px] h-[32px] min-[768px]:h-[40px] border-3 border-[#467FFA] rounded-[8px] mb-[20px] uppercase transition-all duration-300 ${
        isAnimating ? "scale-105 shadow-lg" : "scale-100"
      }`}
    >
      <button
        onClick={() => handlePeriodChange("1 месяц")}
        className={`cursor-pointer uppercase h-full w-1/2 flex items-center justify-center font-bold text-[14px] min-[768px]:text-[17.26px] leading-[105%] relative transition-all duration-300 ease-out ${
          selectedPeriod === "1 месяц"
            ? "bg-[#467FFA] text-white rounded-[4px] shadow-lg"
            : "bg-white text-[#467FFA] rounded-[4px] hover:scale-101 hover:shadow-xl"
        } ${
          isAnimating && selectedPeriod === "1 месяц" ? "animate-pulse" : ""
        }`}
      >
        1 месяц
      </button>
      <button
        onClick={() => handlePeriodChange("3 месяца")}
        className={`cursor-pointer uppercase h-full w-1/2 flex items-center justify-center font-bold text-[14px] min-[768px]:text-[17.26px] leading-[105%] relative transition-all duration-300 ease-out ${
          selectedPeriod === "3 месяца"
            ? "bg-[#467FFA] text-white rounded-[4px] shadow-lg"
            : "bg-white text-[#467FFA] rounded-[4px] hover:scale-101 hover:shadow-xl"
        } ${
          isAnimating && selectedPeriod === "3 месяца" ? "animate-pulse" : ""
        }`}
      >
        3 месяца
        <div
          className={`rounded-[5.57px] absolute -top-2 min-[768px]:-top-3 min-[768px]:right-[20px] w-[69.49px] min-[768px]:w-[93.89px] h-[12.55px] min-[768px]:h-[17.67px] bg-[#3DBB36] flex items-center justify-center transition-all duration-300 ${
            selectedPeriod === "3 месяца"
              ? "scale-110 shadow-lg animate-bounce"
              : "scale-100 hover:scale-105"
          }`}
        >
          <p className="text-[9px] min-[768px]:text-[12px] font-bold leading-[105%] text-white tracking-[-0.3px]">
            33% скидка
          </p>
        </div>
      </button>
    </div>
  );
};
