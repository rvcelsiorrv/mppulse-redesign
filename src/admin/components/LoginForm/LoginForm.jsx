import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../../assets/auth/logo.svg";
import TgButton from "../TgButton/TgButton";
import { showMessage } from "../../utils/notify";
import UniversalInput from "../UniversalInput/UniversalInput";
import { PrivacyPolicyCheck } from "../PrivacyPolicyCheck/PrivacyPolicyCheck";

const LoginForm = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);

  const handleInputChange = (field) => (e) => {
    if (field === "email") {
      const next = e.target.value;
      setEmail(next);
      // Не включаем красную рамку на вводе, только снимаем её, если стало валидно или пусто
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
          // Сохраняем магазины (даже если это пустой массив)
          const shops = response.data.shops || [];
          localStorage.setItem("shops", JSON.stringify(shops));
        } else {
          // Если данных нет, сохраняем пустой массив магазинов
          localStorage.setItem("shops", JSON.stringify([]));
        }

        // Перенаправляем на главную страницу
        navigate("/");
      } else {
      }
    } catch (error) {}
  };

  const handlePasswordLogin = async () => {
    if (!email || !password) {
      showMessage("warning", "Введите почту и пароль");
      return;
    }
    // Валидация email перед отправкой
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
      showMessage("error", "Пароль должен содержать минимум 6 символов");
      return;
    }
    setLoading(true);
    try {
      const baseUrl = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
      const response = await axios.post(
        `${baseUrl}/v1/auth`,
        { login: email, password },
        { headers: { "Content-Type": "application/json" } }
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

        navigate("/");
      } else {
        showMessage("error", "Токен авторизации не получен");
      }
    } catch (error) {
      const msg = error?.response?.data?.detail || "Не удалось авторизоваться";
      showMessage("error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-[441px] flex flex-col gap-6 max-sm:w-[350px] bg-white rounded-[16px] p-10 shadow-[0px_4px_14px_0px_#3F6BE826]">
        <div className="mx-auto flex items-center justify-center">
          <img src={logo} alt="MPPulse" />
        </div>
        <p className="text-[20px] text-[#1F2A44] font-bold leading-[28px]">
          Вход
        </p>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2.5">
            <p className="text-[14px] text-[#1F2A44] leading-[15px]">Почта</p>
            {/* <input
              className="text-[12px] h-[36px] px-2 w-full border border-[#DDE4F3] rounded-[4px] bg-[#F7F9FD]"
              type="email"
              placeholder="Введите почту"
              value={email}
              onChange={handleInputChange("email")}
            /> */}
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
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[14px] text-[#1F2A44] leading-[15px]">
                Пароль
              </p>
              <Link
                to="/forgot-password"
                className="text-[14px] text-[#3F6BE8] leading-[15px]"
              >
                Забыли пароль?
              </Link>
            </div>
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
                  showMessage(
                    "error",
                    "Максимальная длина пароля - 30 символов"
                  );
                  e.preventDefault();
                }
              }}
              onPaste={(e) => {
                if (password.length >= 30) {
                  setPasswordInvalid(true);
                  showMessage(
                    "error",
                    "Максимальная длина пароля - 30 символов"
                  );
                  e.preventDefault();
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
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={handlePasswordLogin}
            disabled={loading}
            className={`transition-all duration-300 flex items-center justify-center text-[14px] w-full h-[36px] ${
              !loading ? "bg-[#3F6BE8]" : "bg-[#3F6BE8]/30"
            } text-white rounded-[8px] cursor-pointer`}
          >
            {loading ? (
              <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
            ) : (
              "Войти"
            )}
          </button>
          <TgButton />
          {/* <button
            onClick={handleTestAuth}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "14px",
              width: "100%",
              height: "36px",
              background: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Тестовая авторизация
          </button> */}
          <p className="text-[14px] text-[#6C7A99] leading-[15px]">
            Нет аккаунта?{" "}
            <Link
              className="text-[#3F6BE8] font-medium leading-[15px] underline"
              to="/register"
            >
              Зарегистрироваться
            </Link>
          </p>
          <PrivacyPolicyCheck />
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
