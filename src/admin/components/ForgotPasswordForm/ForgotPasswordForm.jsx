import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../../assets/auth/logo.svg";
import TgButton from "../TgButton/TgButton";
import OTPInput from "../OTPInput/OTPInput";
import { showMessage } from "../../utils/notify";
import UniversalInput from "../UniversalInput/UniversalInput";

const ForgotPasswordForm = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1); // 1 - email, 2 - OTP, 3 - new password
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [guardHash, setGuardHash] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [newPasswordInvalid, setNewPasswordInvalid] = useState(false);
  const [guardChecking, setGuardChecking] = useState(true);

  const BASE = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
  const FORGOT_PASSWORD_GUARD =
    String(
      import.meta.env.VITE_FORGOT_PASSWORD_GUARD || "false"
    ).toLowerCase() === "true";
  const getAuthHeaders = () => {
    const token = localStorage.getItem("authToken");
    return token ? { Authorization: token } : {};
  };

  // Если включён флаг ограничения и почта не привязана — уводим пользователя со страницы
  useEffect(() => {
    if (!FORGOT_PASSWORD_GUARD) {
      setGuardChecking(false);
      return;
    }

    const checkProfile = async () => {
      try {
        const response = await axios.get(`${BASE}/v1/users/profile`, {
          headers: getAuthHeaders(),
        });
        const userEmail = response?.data?.email;
        if (!userEmail) {
          navigate("/linking-email", { replace: true });
          return;
        }
      } catch (_) {
        // тихо игнорируем, не блокируем форму
      } finally {
        setGuardChecking(false);
      }
    };

    checkProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [FORGOT_PASSWORD_GUARD, BASE]);

  if (FORGOT_PASSWORD_GUARD && guardChecking) {
    return null;
  }

  const handleTestAuth = async () => {
    try {
      // Получаем данные Telegram из localStorage
      const telegramData = localStorage.getItem("telegram_auth_data");
      if (!telegramData) {
        return;
      }

      const userData = JSON.parse(telegramData);

      // Отправляем данные на API
      const response = await axios.post(`${BASE}/v1/auth`, userData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      // Получаем токен из заголовков
      const authToken =
        response.headers["Authorization"] ||
        response.headers["authorization"] ||
        response.headers["X-Auth-Token"] ||
        response.headers["x-auth-token"];

      if (authToken) {
        // Сохраняем токен в localStorage
        localStorage.setItem("authToken", authToken);
        // Создаем объект пользователя с флагом авторизации
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...userData,
            isAuthenticated: true,
          })
        );

        // Сохраняем данные пользователя и магазины из ответа API
        if (response.data) {
          if (response.data.user) {
            localStorage.setItem(
              "userInfo",
              JSON.stringify(response.data.user)
            );
          }
          if (response.data.shops) {
            localStorage.setItem("shops", JSON.stringify(response.data.shops));
          }
        }

        // Перенаправляем на главную страницу
        navigate("/");
      } else {
      }
    } catch (error) {}
  };

  // Этап 1: Ввод почты
  const renderEmailStep = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] text-[#1F2A44] leading-[15px]">Почта</p>
        <UniversalInput
          loginFormInput
          type="email"
          label="Введите почту"
          value={email}
          onChange={(e) => {
            const next = e.target.value;
            setEmail(next);
            if (emailInvalid) {
              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
              if (!next || emailRegex.test(next)) {
                setEmailInvalid(false);
              }
            }
          }}
          className={
            emailInvalid
              ? "!border-red-500 focus:!border-red-500 focus:!ring-red-500"
              : undefined
          }
        />
      </div>
      <div className="flex flex-col gap-2">
        <button
          className={`transition-all duration-300 flex items-center justify-center text-[14px] w-full h-[36px] ${
            !loading ? "bg-[#3F6BE8]" : "bg-[#3F6BE8]/30"
          } text-white rounded-[8px] cursor-pointer`}
          disabled={loading}
          onClick={async () => {
            if (!email) {
              showMessage("warning", "Введите почту");
              return;
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
            if (!emailRegex.test(email)) {
              setEmailInvalid(true);
              showMessage("error", "Это не похоже на email");
              return;
            }
            setEmailInvalid(false);
            setLoading(true);
            try {
              const response = await axios.post(
                `${BASE}/v1/auth/confirm_email?recovery=true`,
                {
                  login: email,
                }
              );
              showMessage("success", response?.data?.message);
              setCurrentStep(2);
            } catch (error) {
              const msg =
                error?.response?.data?.detail || "Не удалось отправить код";
              showMessage("error", msg);
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? (
            <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
          ) : (
            "Получить код"
          )}
        </button>
      </div>
    </div>
  );

  // Этап 2: Ввод OTP кода
  const renderOtpStep = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <p className="mx-auto text-[14px] text-[#1F2A44] leading-[15px]">
          Код подтверждения
        </p>
        <OTPInput
          length={6}
          value={otpCode}
          onChange={setOtpCode}
          onComplete={async (code) => {
            if (code.length !== 6) return;
            setLoading(true);
            try {
              const response = await axios.post(
                `${BASE}/v1/auth/confirm_email?recovery=true&code=${encodeURIComponent(
                  code
                )}`,
                { login: email }
              );
              const hash = response?.data?.data?.hash;
              if (!hash) {
                showMessage("error", "Не удалось подтвердить почту");
                return;
              }
              setGuardHash(hash);
              showMessage(
                "success",
                response?.data?.message || "Почта подтверждена"
              );
              setCurrentStep(3);
            } catch (error) {
              const msg =
                error?.response?.data?.detail || "Неверный код подтверждения";
              showMessage("error", msg);
            } finally {
              setLoading(false);
            }
          }}
          className="justify-center"
        />
        <p className="text-[12px] text-[#6B7280] leading-[15px] text-center">
          Введите 6-значный код из письма
        </p>
      </div>
      {/* <div className="flex flex-col gap-2">
        <button
          className="flex items-center justify-center text-[14px] w-full h-[36px] bg-[#3F6BE8] text-white rounded-[8px] cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed"
          onClick={() => setCurrentStep(3)}
          disabled={otpCode.length !== 6}
        >
          Отправить код
        </button>
      </div> */}
    </div>
  );

  // Этап 3: Ввод нового пароля
  const renderPasswordStep = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        {/* <p className="text-[14px] text-[#1F2A44] leading-[15px]">
          Новый пароль
        </p> */}
        {/* <input
          className="text-[12px] h-[36px] px-2 w-full border border-[#DDE4F3] rounded-[4px] bg-[#F7F9FD]"
          type="password"
          placeholder="Введите новый пароль"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        /> */}
        <UniversalInput
          loginFormInput
          type="password"
          label="Новый пароль"
          placeholder="Введите новый пароль"
          value={newPassword}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw.length > 30) {
              setNewPasswordInvalid(true);
              showMessage("error", "Максимальная длина пароля - 30 символов");
            }
            const next = raw.slice(0, 30);
            setNewPassword(next);
            if (
              newPasswordInvalid &&
              (!next || (next.length >= 6 && !/\s/.test(next)))
            ) {
              setNewPasswordInvalid(false);
            }
          }}
          maxLength={30}
          className={
            newPasswordInvalid
              ? "!border-red-500 focus:!border-red-500 focus:!ring-red-500"
              : undefined
          }
        />
        <UniversalInput
          loginFormInput
          type="password"
          label="Повторите пароль"
          placeholder="Повторите новый пароль"
          value={confirmPassword}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw.length > 30) {
              showMessage("error", "Максимальная длина пароля - 30 символов");
            }
            setConfirmPassword(raw.slice(0, 30));
          }}
          onKeyDown={(e) => {
            const isModifier = e.ctrlKey || e.metaKey || e.altKey;
            const allowedKeys = [
              "Backspace",
              "Delete",
              "ArrowLeft",
              "ArrowRight",
              "Tab",
              "Home",
              "End",
            ];
            if (
              confirmPassword.length >= 30 &&
              !isModifier &&
              !allowedKeys.includes(e.key) &&
              e.key.length === 1
            ) {
              showMessage("error", "Максимальная длина пароля - 30 символов");
              e.preventDefault();
            }
          }}
          onPaste={(e) => {
            if (confirmPassword.length >= 30) {
              showMessage("error", "Максимальная длина пароля - 30 символов");
              e.preventDefault();
            }
          }}
          maxLength={30}
        />
        {/* <input
          className="text-[12px] h-[36px] px-2 w-full border border-[#DDE4F3] rounded-[4px] bg-[#F7F9FD]"
          style={{ marginTop: 8 }}
          type="password"
          placeholder="Повторите новый пароль"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        /> */}
      </div>
      <div className="flex flex-col gap-2">
        <button
          className={`transition-all duration-300 flex items-center justify-center text-[14px] w-full h-[36px] ${
            !loading ? "bg-[#3F6BE8]" : "bg-[#3F6BE8]/30"
          } text-white rounded-[8px] cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed`}
          disabled={loading}
          onClick={async () => {
            if (
              !email ||
              !newPassword ||
              newPassword !== confirmPassword ||
              !guardHash
            ) {
              if (newPassword !== confirmPassword) {
                showMessage("warning", "Пароли не совпадают");
              }
              return;
            }
            if (/\s/.test(newPassword)) {
              setNewPasswordInvalid(true);
              showMessage("error", "Пароль содержит недопустимые символы");
              return;
            }
            if (newPassword.length < 6) {
              setNewPasswordInvalid(true);
              showMessage(
                "error",
                "Пароль должен содержать минимум 6 символов"
              );
              return;
            }
            setNewPasswordInvalid(false);
            setLoading(true);
            try {
              const response = await axios.post(
                `${BASE}/v1/auth/password_recovery?guard_hash=${encodeURIComponent(
                  guardHash
                )}`,
                { login: email, password: newPassword }
              );
              showMessage(
                "success",
                response?.data?.message || "Пароль успешно изменен"
              );
              navigate("/login");
            } catch (error) {
              const msg =
                error?.response?.data?.message || "Не удалось изменить пароль";
              showMessage("error", msg);
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? (
            <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
          ) : (
            "Изменить пароль"
          )}
        </button>
      </div>
    </div>
  );

  const getStepTitle = () => {
    switch (currentStep) {
      case 1:
        return "Восстановление пароля";
      case 2:
        return "Подтверждение кода";
      case 3:
        return "Новый пароль";
      default:
        return "Восстановление пароля";
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-[441px] flex flex-col gap-6 max-sm:w-[350px] bg-white rounded-[16px] p-10 shadow-[0px_4px_14px_0px_#3F6BE826]">
        <div className="mx-auto flex items-center justify-center">
          <img src={logo} alt="MPPulse" />
        </div>

        {/* Индикатор этапов */}
        {/* <div className="flex justify-center items-center gap-2">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-medium ${
                  step <= currentStep
                    ? "bg-[#3F6BE8] text-white"
                    : "bg-[#E5E7EB] text-[#6B7280]"
                }`}
              >
                {step}
              </div>
              {step < 3 && (
                <div
                  className={`w-8 h-0.5 mx-1 ${
                    step < currentStep ? "bg-[#3F6BE8]" : "bg-[#E5E7EB]"
                  }`}
                />
              )}
            </div>
          ))}
        </div> */}

        {currentStep !== 2 && (
          <p className="text-[20px] text-[#1F2A44] font-bold leading-[28px]">
            {getStepTitle()}
          </p>
        )}

        {currentStep === 1 && renderEmailStep()}
        {currentStep === 2 && renderOtpStep()}
        {currentStep === 3 && renderPasswordStep()}
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
