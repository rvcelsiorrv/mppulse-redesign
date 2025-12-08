import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../../assets/auth/logo.svg";
import OTPInput from "../OTPInput/OTPInput";
import { showMessage } from "../../utils/notify";
import UniversalInput from "../UniversalInput/UniversalInput";

const LinkingEmailForm = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1); // 1 - email+password, 2 - OTP
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [guardChecking, setGuardChecking] = useState(true);

  const BASE = import.meta.env.VITE_BASE_URL;
  const EMAIL_LINKING_GUARD =
    String(
      import.meta.env.VITE_EMAIL_LINKING_GUARD || "false"
    ).toLowerCase() === "true";
  const getAuthHeaders = () => {
    const token = localStorage.getItem("authToken");
    return token ? { Authorization: token } : {};
  };

  // Если включён флаг ограничения и почта уже привязана — уводим пользователя со страницы
  useEffect(() => {
    if (!EMAIL_LINKING_GUARD) {
      setGuardChecking(false);
      return;
    }

    const checkProfile = async () => {
      try {
        const response = await axios.get(`${BASE}/v1/users/profile`, {
          headers: getAuthHeaders(),
        });
        const userEmail = response?.data?.email;
        if (userEmail) {
          navigate("/other/profile", { replace: true });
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
  }, [EMAIL_LINKING_GUARD, BASE]);

  if (EMAIL_LINKING_GUARD && guardChecking) {
    return null;
  }

  // Этап 1: Ввод почты и пароля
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
      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] text-[#1F2A44] leading-[15px]">Пароль</p>
        <UniversalInput
          loginFormInput
          type="password"
          label="Пароль"
          placeholder="Введите пароль"
          value={password}
          onChange={(e) => {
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
          }}
          changeBtn
          linkState={false}
          maxLength={30}
          className={
            passwordInvalid
              ? "!border-red-500 focus:!border-red-500 focus:!ring-red-500"
              : undefined
          }
        />
      </div>
      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] text-[#1F2A44] leading-[15px]">
          Повторите пароль
        </p>
        <UniversalInput
          loginFormInput
          type="password"
          label="Повторите пароль"
          placeholder="Повторите пароль"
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
          disabled={loading}
          onClick={async () => {
            if (!email || !password) {
              showMessage("warning", "Введите почту и пароль");
              return;
            }
            if (password !== confirmPassword) {
              showMessage("warning", "Пароли не совпадают");
              return;
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
            if (!emailRegex.test(email)) {
              setEmailInvalid(true);
              showMessage("error", "Это не похоже на email");
              return;
            }
            setEmailInvalid(false);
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
              await axios.post(
                `${BASE}/v1/users/bind_login`,
                { login: email, password },
                { headers: getAuthHeaders() }
              );
              showMessage("success", "Код подтверждения отправлен на почту");
              setCurrentStep(2);
            } catch (error) {
              const msg =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Не удалось отправить код";
              showMessage("error", msg);
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? (
            <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
          ) : (
            "Продолжить"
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
                `${BASE}/v1/users/bind_login?code=${encodeURIComponent(code)}`,
                { login: email, password },
                { headers: getAuthHeaders() }
              );
              showMessage(
                "success",
                response?.data?.message || "Почта успешно привязана"
              );
              navigate("/other/profile");
            } catch (error) {
              const msg =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Неверный код подтверждения";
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

  const getStepTitle = () => {
    switch (currentStep) {
      case 1:
        return "Привязка почты";
      case 2:
        return "Подтверждение кода";
      default:
        return "Привязка почты";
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
      </div>
    </div>
  );
};

export default LinkingEmailForm;
