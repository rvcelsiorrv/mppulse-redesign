import React, { useState, useRef, useEffect } from "react";

const OTPInput = ({
  length = 6,
  value = "",
  onChange,
  onComplete,
  disabled = false,
  className = "",
}) => {
  const [otp, setOtp] = useState(Array(length).fill(""));
  const inputRefs = useRef([]);

  useEffect(() => {
    // Синхронизируем внутреннее состояние с внешним значением
    if (value !== otp.join("")) {
      const newOtp = value.split("").slice(0, length);
      while (newOtp.length < length) {
        newOtp.push("");
      }
      setOtp(newOtp);
    }
  }, [value, length]);

  const handleChange = (index, value) => {
    if (disabled) return;

    // Разрешаем только цифры
    const numericValue = value.replace(/\D/g, "");

    if (numericValue.length > 1) {
      // Если вставлено несколько символов, распределяем их по полям
      const newOtp = [...otp];
      const values = numericValue.split("").slice(0, length - index);

      values.forEach((val, i) => {
        if (index + i < length) {
          newOtp[index + i] = val;
        }
      });

      setOtp(newOtp);
      const otpString = newOtp.join("");
      onChange?.(otpString);

      // Переходим к следующему пустому полю или последнему заполненному
      const nextIndex = Math.min(index + values.length, length - 1);
      if (nextIndex < length) {
        inputRefs.current[nextIndex]?.focus();
      }

      if (otpString.length === length) {
        onComplete?.(otpString);
      }
    } else {
      const newOtp = [...otp];
      newOtp[index] = numericValue;
      setOtp(newOtp);

      const otpString = newOtp.join("");
      onChange?.(otpString);

      // Автоматический переход к следующему полю
      if (numericValue && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }

      if (otpString.length === length) {
        onComplete?.(otpString);
      }
    }
  };

  const handleKeyDown = (index, e) => {
    if (disabled) return;

    // Обработка Backspace
    if (e.key === "Backspace") {
      if (otp[index] && index > 0) {
        // Если поле заполнено, очищаем его
        const newOtp = [...otp];
        newOtp[index] = "";
        setOtp(newOtp);
        const otpString = newOtp.join("");
        onChange?.(otpString);
      } else if (index > 0) {
        // Если поле пустое, переходим к предыдущему и очищаем его
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        const otpString = newOtp.join("");
        onChange?.(otpString);
        inputRefs.current[index - 1]?.focus();
      }
    }

    // Обработка стрелок
    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    if (disabled) return;

    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "");
    if (pastedData.length > 0) {
      const newOtp = Array(length).fill("");
      const values = pastedData.split("").slice(0, length);

      values.forEach((val, i) => {
        if (i < length) {
          newOtp[i] = val;
        }
      });

      setOtp(newOtp);
      const otpString = newOtp.join("");
      onChange?.(otpString);

      // Фокусируемся на последнем заполненном поле или первом пустом
      const lastFilledIndex = values.length - 1;
      const focusIndex = Math.min(lastFilledIndex, length - 1);
      inputRefs.current[focusIndex]?.focus();

      if (otpString.length === length) {
        onComplete?.(otpString);
      }
    }
  };

  const handleFocus = (index) => {
    if (disabled) return;
    inputRefs.current[index]?.select();
  };

  return (
    <div className={`flex gap-1 justify-center ${className}`}>
      {otp.map((digit, index) => (
        <input
          key={index}
          ref={(el) => (inputRefs.current[index] = el)}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength="1"
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={() => handleFocus(index)}
          disabled={disabled}
          className={`
            w-9 h-9 text-center text-lg font-semibold
            border-2 rounded-lg transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-[#3F6BE8] focus:border-[#3F6BE8]
            ${
              digit
                ? "border-[#3F6BE8] bg-[#F7F9FD] text-[#1F2A44]"
                : "border-[#DDE4F3] bg-[#F7F9FD] text-[#1F2A44]"
            }
            ${
              disabled
                ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                : "hover:border-[#3F6BE8]"
            }
          `}
        />
      ))}
    </div>
  );
};

export default OTPInput;
