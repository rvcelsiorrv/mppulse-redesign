import React from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const TgButton = () => {
  const navigate = useNavigate();

  const sendAuthData = async () => {
    try {
      // Получаем данные Telegram из localStorage
      const telegramData = localStorage.getItem("telegram_auth_data");
      if (!telegramData) {
        return false;
      }

      const userData = JSON.parse(telegramData);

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

        return true;
      } else {
        return false;
      }
    } catch (error) {
      return false;
    }
  };

  const handleTelegramAuth = () => {
    if (!window.Telegram?.Login) {
      return;
    }

    window.Telegram.Login.auth(
      { bot_id: 8463143691, request_access: true },
      async function (user) {
        if (!user) {
          return;
        }

        // Сначала сохраняем данные Telegram в localStorage
        localStorage.setItem("telegram_auth_data", JSON.stringify(user));

        // Затем отправляем данные на API (беря их из localStorage)
        const authSuccess = await sendAuthData();

        if (authSuccess) {
          // Перенаправляем на главную страницу
          navigate("/");
        } else {
        }
      }
    );
  };

  return (
    <button
      onClick={handleTelegramAuth}
      className="flex items-center justify-center gap-1 text-[14px] w-full h-[36px] bg-[#2AABEE] text-white rounded-[8px] cursor-pointer"
    >
      <p>Войти через Telegram</p>
      <svg
        width="20px"
        height="20px"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M41.4193 7.30899C41.4193 7.30899 45.3046 5.79399 44.9808 9.47328C44.8729 10.9883 43.9016 16.2908 43.1461 22.0262L40.5559 39.0159C40.5559 39.0159 40.3401 41.5048 38.3974 41.9377C36.4547 42.3705 33.5408 40.4227 33.0011 39.9898C32.5694 39.6652 24.9068 34.7955 22.2086 32.4148C21.4531 31.7655 20.5897 30.4669 22.3165 28.9519L33.6487 18.1305C34.9438 16.8319 36.2389 13.8019 30.8426 17.4812L15.7331 27.7616C15.7331 27.7616 14.0063 28.8437 10.7686 27.8698L3.75342 25.7055C3.75342 25.7055 1.16321 24.0823 5.58815 22.459C16.3807 17.3729 29.6555 12.1786 41.4193 7.30899Z"
          fill="#fff"
        />
      </svg>
    </button>
  );
};

export default TgButton;
