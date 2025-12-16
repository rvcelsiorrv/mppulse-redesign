import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../../assets/auth/logo.svg";
import TgButton from "../TgButton/TgButton";
import UniversalInput from "../UniversalInput/UniversalInput";
import OTPInput from "../OTPInput/OTPInput";
import { showMessage } from "../../utils/notify";
import { Checkbox } from "antd";
import { PrivacyPolicyCheck } from "../PrivacyPolicyCheck/PrivacyPolicyCheck";

const RegisterForm = () => {
  const [isChecked, setIsChecked] = useState(false);
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1); // 1 - email, 2 - OTP, 3 - password
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [password, setPassword] = useState("");
  const [guardHash, setGuardHash] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);

  const handleInputChange = (field) => (e) => {
    if (field === "email") {
      const next = e.target.value;
      setEmail(next);
      // снимаем подсветку только если стало валидно или пусто
      if (emailInvalid) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
        if (!next || emailRegex.test(next)) {
          setEmailInvalid(false);
        }
      }
    }
    if (field === "password") {
      const raw = e.target.value;
      if (raw.length > 30) {
        setPasswordInvalid(true);
        showMessage("error", "Максимальная длина пароля - 30 символов");
      }
      const next = raw.slice(0, 30);
      setPassword(next);
      if (
        passwordInvalid &&
        (!next || (next.length >= 6 && !/\s/.test(next)))
      ) {
        setPasswordInvalid(false);
      }
    }
  };

  const handleTestAuth = async () => {
    try {
      // Получаем данные Telegram из localStorage
      const telegramData = localStorage.getItem("telegram_auth_data");
      if (!telegramData) {
        return;
      }

      const userData = JSON.parse(telegramData);

      // Отправляем данные на API
      const baseUrl = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
      const response = await axios.post(`${baseUrl}/v1/auth`, userData, {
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

  const renderEmailStep = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] text-[#1F2A44] leading-[15px]">Почта</p>
        <UniversalInput
          loginFormInput
          type="email"
          label="Почта"
          placeholder="Введите email"
          value={email}
          onChange={handleInputChange("email")}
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
              const baseUrl = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
              const response = await axios.post(
                `${baseUrl}/v1/auth/confirm_email?recovery=false`,
                {
                  login: email,
                }
              );
              showMessage(
                "success",
                response?.data?.message || "Код отправлен на почту"
              );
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
              const baseUrl = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
              const response = await axios.post(
                `${baseUrl}/v1/auth/confirm_email?recovery=false&code=${encodeURIComponent(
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
                error?.response?.data?.detail ||
                "Неверный или просроченный код";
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
    </div>
  );

  const renderPasswordStep = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] text-[#1F2A44] leading-[15px]">Пароль</p>
        <UniversalInput
          loginFormInput
          type="password"
          label="Пароль"
          placeholder="Введите пароль"
          value={password}
          onChange={handleInputChange("password")}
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
              password.length >= 30 &&
              !isModifier &&
              !allowedKeys.includes(e.key) &&
              e.key.length === 1
            ) {
              setPasswordInvalid(true);
              showMessage("error", "Максимальная длина пароля - 30 символов");
              e.preventDefault();
            }
          }}
          onPaste={(e) => {
            if (password.length >= 30) {
              setPasswordInvalid(true);
              showMessage("error", "Максимальная длина пароля - 30 символов");
              e.preventDefault();
            }
          }}
          className={
            passwordInvalid
              ? "!border-red-500 focus:!border-red-500 focus:!ring-red-500"
              : undefined
          }
          changeBtn
          linkState={false}
          maxLength={30}
        />
      </div>
      <div className="flex flex-col gap-2">
        <button
          className={`transition-all duration-300 flex items-center justify-center text-[14px] w-full h-[36px] ${
            !loading ? "bg-[#3F6BE8]" : "bg-[#3F6BE8]/30"
          } text-white rounded-[8px] cursor-pointer`}
          disabled={loading || !password || !guardHash}
          onClick={async () => {
            if (!password || !email || !guardHash) return;
            if (/\s/.test(password)) {
              setPasswordInvalid(true);
              showMessage("error", "Пароль содержит недопустимые символы");
              return;
            }
            if (password.length < 6) {
              setPasswordInvalid(true);
              showMessage(
                "error",
                "Пароль должен содержать минимум 6 символов"
              );
              return;
            }
            setPasswordInvalid(false);
            setLoading(true);
            try {
              const baseUrl = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
              await axios.post(
                `${baseUrl}/v1/auth/create_user?guard_hash=${encodeURIComponent(
                  guardHash
                )}`,
                { login: email, password }
              );

              // авто-логин после успешной регистрации
              const response = await axios.post(
                `${baseUrl}/v1/auth`,
                { login: email, password },
                {
                  headers: { "Content-Type": "application/json" },
                }
              );

              const authToken =
                response.headers["Authorization"] ||
                response.headers["authorization"] ||
                response.headers["X-Auth-Token"] ||
                response.headers["x-auth-token"];

              if (authToken) {
                localStorage.setItem("authToken", authToken);
                localStorage.setItem(
                  "user",
                  JSON.stringify({ login: email, isAuthenticated: true })
                );
                if (response.data) {
                  if (response.data.user) {
                    localStorage.setItem(
                      "userInfo",
                      JSON.stringify(response.data.user)
                    );
                  }
                  const shops = response.data.shops || [];
                  localStorage.setItem("shops", JSON.stringify(shops));
                } else {
                  localStorage.setItem("shops", JSON.stringify([]));
                }
                showMessage("success", "Регистрация успешна");
                navigate("/");
              } else {
                showMessage("error", "Токен авторизации не получен");
              }
            } catch (error) {
              const msg =
                error?.response?.data?.message ||
                "Не удалось завершить регистрацию";
              showMessage("error", msg);
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? (
            <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
          ) : (
            "Зарегистрироваться"
          )}
        </button>
      </div>
    </div>
  );

  const getStepTitle = () => {
    switch (currentStep) {
      case 1:
        return "Регистрация";
      case 2:
        return "Подтверждение кода";
      case 3:
        return "Создание пароля";
      default:
        return "Регистрация";
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-[441px] flex flex-col max-sm:w-[350px] bg-white rounded-[16px] p-10 shadow-[0px_4px_14px_0px_#3F6BE826]">
        <div className="mx-auto flex items-center justify-center">
          <img src={logo} alt="MPPulse" />
        </div>
        {currentStep !== 2 && (
          <p className="text-[20px] text-[#1F2A44] font-bold leading-[28px] py-6">
            {getStepTitle()}
          </p>
        )}
        {currentStep === 1 && renderEmailStep()}
        {currentStep === 2 && renderOtpStep()}
        {currentStep === 3 && renderPasswordStep()}
        <div
          className={`flex flex-col gap-2 pt-2 ${
            currentStep === 2 && "items-center"
          }`}
        >
          {/* <TgButton /> */}
          <p className="text-[14px] text-[#6C7A99] leading-[15px]">
            Есть аккаунт?{" "}
            <Link
              className="text-[#3F6BE8] font-medium leading-[15px] underline"
              to="/login"
            >
              Войти
            </Link>
          </p>
          <PrivacyPolicyCheck />
        </div>
      </div>
    </div>
  );
};

export default RegisterForm;
