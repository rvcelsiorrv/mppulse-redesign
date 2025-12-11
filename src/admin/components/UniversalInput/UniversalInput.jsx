import React, { useState, forwardRef } from "react";
import { cn } from "../../utils/helpers";
import { Link } from "react-router-dom";
import { showMessage } from "../../utils/notify";

const UniversalInput = forwardRef(
  (
    {
      readonly = false,
      type = "text",
      label,
      value,
      onChange,
      onClick,
      placeholder,
      className,
      disabled = false,
      required = false,
      isLinked,
      linkState,
      changeBtn,
      editBtn,
      rightNode,
      loginFormInput,
      isEmailLinked,
      hidePasswordToggle,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);

    // Маска для телефона
    const formatPhoneNumber = (value) => {
      if (!value) return "";
      const phoneNumber = value.replace(/\D/g, "");
      if (phoneNumber.length === 0) return "";
      // Если осталась только страна (7), не показываем "+7 (7)"
      if (phoneNumber === "7") return "";
      if (phoneNumber.length <= 1) return `+7 (${phoneNumber}`;
      if (phoneNumber.length <= 4) return `+7 (${phoneNumber.slice(1)}`;
      if (phoneNumber.length <= 7)
        return `+7 (${phoneNumber.slice(1, 4)}) ${phoneNumber.slice(4)}`;
      if (phoneNumber.length <= 9)
        return `+7 (${phoneNumber.slice(1, 4)}) ${phoneNumber.slice(
          4,
          7
        )}-${phoneNumber.slice(7)}`;
      return `+7 (${phoneNumber.slice(1, 4)}) ${phoneNumber.slice(
        4,
        7
      )}-${phoneNumber.slice(7, 9)}-${phoneNumber.slice(9, 11)}`;
    };

    const handlePhoneChange = (e) => {
      const formatted = formatPhoneNumber(e.target.value);
      onChange({ ...e, target: { ...e.target, value: formatted } });
    };

    const getIcon = () => {
      switch (type) {
        case "name":
        case "surname":
          return (
            <svg
              width="16px"
              height="16px"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16 7C16 9.20914 14.2091 11 12 11C9.79086 11 8 9.20914 8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12 14C8.13401 14 5 17.134 5 21H19C19 17.134 15.866 14 12 14Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          );
        case "email":
          return (
            <svg
              width="16px"
              height="16px"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g id="style=linear">
                <g id="email">
                  <path
                    id="vector"
                    d="M17 20.5H7C4 20.5 2 19 2 15.5V8.5C2 5 4 3.5 7 3.5H17C20 3.5 22 5 22 8.5V15.5C22 19 20 20.5 17 20.5Z"
                    stroke="#000000"
                    stroke-width="1.5"
                    stroke-miterlimit="10"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    id="vector_2"
                    d="M18.7698 7.7688L13.2228 12.0551C12.5025 12.6116 11.4973 12.6116 10.777 12.0551L5.22998 7.7688"
                    stroke="#000000"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                </g>
              </g>
            </svg>
          );
        case "phone":
          return (
            <svg
              width="16px"
              height="16px"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3 5.5C3 14.0604 9.93959 21 18.5 21C18.8862 21 19.2691 20.9859 19.6483 20.9581C20.0834 20.9262 20.3009 20.9103 20.499 20.7963C20.663 20.7019 20.8185 20.5345 20.9007 20.364C21 20.1582 21 19.9181 21 19.438V16.6207C21 16.2169 21 16.015 20.9335 15.842C20.8749 15.6891 20.7795 15.553 20.6559 15.4456C20.516 15.324 20.3262 15.255 19.9468 15.117L16.74 13.9509C16.2985 13.7904 16.0777 13.7101 15.8683 13.7237C15.6836 13.7357 15.5059 13.7988 15.3549 13.9058C15.1837 14.0271 15.0629 14.2285 14.8212 14.6314L14 16C11.3501 14.7999 9.2019 12.6489 8 10L9.36863 9.17882C9.77145 8.93713 9.97286 8.81628 10.0942 8.64506C10.2012 8.49408 10.2643 8.31637 10.2763 8.1317C10.2899 7.92227 10.2096 7.70153 10.0491 7.26005L8.88299 4.05321C8.745 3.67376 8.67601 3.48403 8.55442 3.3441C8.44701 3.22049 8.31089 3.12515 8.15802 3.06645C7.98496 3 7.78308 3 7.37932 3H4.56201C4.08188 3 3.84181 3 3.63598 3.09925C3.4655 3.18146 3.29814 3.33701 3.2037 3.50103C3.08968 3.69907 3.07375 3.91662 3.04189 4.35173C3.01413 4.73086 3 5.11378 3 5.5Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          );
        case "telegram":
          return (
            <svg
              width="16px"
              height="16px"
              viewBox="0 0 192 192"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
            >
              <path
                stroke="#000000"
                stroke-width="12"
                d="M23.073 88.132s65.458-26.782 88.16-36.212c8.702-3.772 38.215-15.843 38.215-15.843s13.621-5.28 12.486 7.544c-.379 5.281-3.406 23.764-6.433 43.756-4.54 28.291-9.459 59.221-9.459 59.221s-.756 8.676-7.188 10.185c-6.433 1.509-17.027-5.281-18.919-6.79-1.513-1.132-28.377-18.106-38.214-26.404-2.649-2.263-5.676-6.79.378-12.071 13.621-12.447 29.891-27.913 39.728-37.72 4.54-4.527 9.081-15.089-9.837-2.264-26.864 18.483-53.35 35.835-53.35 35.835s-6.053 3.772-17.404.377c-11.351-3.395-24.594-7.921-24.594-7.921s-9.08-5.659 6.433-11.693Z"
              />
            </svg>
          );
        case "password":
          return showPassword ? (
            <svg
              width="16px"
              height="16px"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 5C5.63636 5 2 12 2 12C2 12 5.63636 19 12 19C18.3636 19 22 12 22 12C22 12 18.3636 5 12 5Z"
                stroke="#000000"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z"
                stroke="#000000"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          ) : (
            <svg
              width="16px"
              height="16px"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M20 14.8335C21.3082 13.3317 22 12 22 12C22 12 18.3636 5 12 5C11.6588 5 11.3254 5.02013 11 5.05822C10.6578 5.09828 10.3244 5.15822 10 5.23552M12 9C12.3506 9 12.6872 9.06015 13 9.17071C13.8524 9.47199 14.528 10.1476 14.8293 11C14.9398 11.3128 15 11.6494 15 12M3 3L21 21M12 15C11.6494 15 11.3128 14.9398 11 14.8293C10.1476 14.528 9.47198 13.8524 9.1707 13C9.11386 12.8392 9.07034 12.6721 9.04147 12.5M4.14701 9C3.83877 9.34451 3.56234 9.68241 3.31864 10C2.45286 11.1282 2 12 2 12C2 12 5.63636 19 12 19C12.3412 19 12.6746 18.9799 13 18.9418"
                stroke="#000000"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          );
        default:
          return null;
      }
    };

    const getPlaceholder = () => {
      if (placeholder) return placeholder;
      switch (type) {
        case "name":
          return "Введите имя";
        case "surname":
          return "Введите фамилию";
        case "email":
          return "Введите email";
        case "phone":
          return "+7 (___) ___-__-__";
        case "telegram":
          return "@username";
        case "password":
          return "Введите пароль";
        default:
          return "";
      }
    };

    const handleChange = (e) => {
      if (type === "phone") {
        handlePhoneChange(e);
      } else {
        onChange(e);
      }
    };

    const togglePasswordVisibility = () => {
      setShowPassword(!showPassword);
    };

    const inputType =
      type === "password" ? (showPassword ? "text" : "password") : type;

    return (
      <div className="flex flex-col gap-1 w-full">
        <div
          className={`flex items-center justify-between w-full ${
            loginFormInput && "hidden"
          }`}
        >
          {label && (
            <label className="text-[14px] text-[#1F2A44] font-medium">
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}
          {rightNode
            ? rightNode
            : editBtn && (
                <p className="text-[12px] text-[#3F6BE8] leading-[15px]">
                  Изменить
                </p>
              )}
          {changeBtn && (
            <Link
              onClick={(e) => {
                // Если email не привязан — показываем сообщение и отменяем переход
                if (type === "password" && !isEmailLinked) {
                  e.preventDefault();
                  showMessage("info", "Email не привязан");
                  return;
                }

                // Очищаем все данные пользователя
                localStorage.removeItem("user");
                localStorage.removeItem("userInfo");
                localStorage.removeItem("shops");
                localStorage.removeItem("authToken");
                localStorage.removeItem("token");
                localStorage.removeItem("telegram_auth_data");
                localStorage.removeItem("telegramUser");
                localStorage.removeItem("selectedShop");
                localStorage.removeItem("pwa-installed");
                localStorage.removeItem("widget-config");

                // Очищаем все диапазоны дат
                Object.keys(localStorage).forEach((key) => {
                  if (key.startsWith("dateRange_")) {
                    localStorage.removeItem(key);
                  }
                });

                // Очищаем все выбранные статьи
                Object.keys(localStorage).forEach((key) => {
                  if (key.startsWith("selectedArticles_")) {
                    localStorage.removeItem(key);
                  }
                });

                // Очищаем настройки метрик графиков (дашборд и РНП)
                Object.keys(localStorage).forEach((key) => {
                  if (
                    key.startsWith("dashboardChartActiveMetrics_") ||
                    key.startsWith("rnpChartMetricSettings_")
                  ) {
                    localStorage.removeItem(key);
                  }
                });
              }}
              to="/forgot-password"
              className="text-[12px] text-[#3F6BE8] leading-[15px]"
            >
              Сменить пароль
            </Link>
          )}
          {linkState && isLinked ? (
            <div className="flex items-center justify-center gap-0.5">
              <svg
                width="16px"
                height="16px"
                viewBox="0 0 26 26"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2ZM16.6402 8.2318C17.0645 8.58537 17.1218 9.21593 16.7682 9.64021L11.7682 15.6402C11.5937 15.8497 11.3411 15.9788 11.0691 15.9976C10.797 16.0165 10.5291 15.9234 10.3273 15.74L7.32733 13.0127C6.91868 12.6412 6.88856 12.0087 7.26007 11.6001C7.63157 11.1914 8.26402 11.1613 8.67268 11.5328L10.9002 13.5578L15.2318 8.35984C15.5854 7.93556 16.2159 7.87824 16.6402 8.2318Z"
                  fill="#3F6BE8"
                />
              </svg>
              <p className="text-[12px] text-[#3F6BE8] leading-[15px]">
                Привязано
              </p>
            </div>
          ) : (
            linkState &&
            !isLinked && (
              <Link
                to="/linking-email"
                className="text-[12px] text-[#3F6BE8] leading-[15px]"
              >
                Привязать
              </Link>
            )
          )}
        </div>
        <div className="relative">
          <input
            ref={ref}
            type={inputType}
            value={type === "phone" ? formatPhoneNumber(value) : value}
            onChange={handleChange}
            onClick={readonly && onClick ? onClick : undefined}
            // placeholder={getPlaceholder()}
            placeholder={placeholder}
            disabled={disabled || (readonly && !onClick)}
            readOnly={readonly && onClick && !disabled}
            className={cn(
              "bg-[#F7F9FD] border border-[#DDE4F3] text-[#1F2A44] rounded-[4px] px-3 h-[40px] focus:outline-none focus:ring-[1px] focus:border-[#3F6BE8] focus:ring-[#3F6BE8] placeholder:text-[#6C7A99] placeholder:text-[12px] text-[14px] w-full",
              type === "password" && "pr-10",
              (type === "name" ||
                type === "surname" ||
                type === "email" ||
                type === "phone" ||
                type === "telegram") &&
                "pr-10",
              loginFormInput && "text-[12px] !h-[36px]",
              readonly && onClick && !disabled && "cursor-pointer",
              className
            )}
            {...props}
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#6C7A99]">
            {type === "password" ? (
              hidePasswordToggle ? null : (
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className={`hover:text-[#1F2A44] transition-colors ${
                    loginFormInput && "mt-2"
                  }`}
                >
                  {getIcon()}
                </button>
              )
            ) : (
              <div className="flex items-center">{getIcon()}</div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

UniversalInput.displayName = "UniversalInput";

export default UniversalInput;
