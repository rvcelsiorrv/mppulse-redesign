import React from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { showMessage } from "../../utils/notify";

const TgBindButton = ({ onSuccess }) => {
  const navigate = useNavigate();

  const sendAuthData = async () => {
    try {
      // Получаем данные Telegram из localStorage
      const telegramData = localStorage.getItem("telegram_auth_data");
      if (!telegramData) {
        return false;
      }

      const userData = JSON.parse(telegramData);
      const token = localStorage.getItem("authToken");
      const BASE = import.meta.env.VITE_BASE_URL;

      await axios.post(`${BASE}/v1/users/bind_login`, userData, {
        headers: token ? { Authorization: token } : {},
      });

      return true;
    } catch (error) {
      const msg =
        error?.response?.data?.detail || error?.response?.data?.message;
      if (msg) showMessage("error", msg);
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
          showMessage("success", "Telegram успешно привязан");
          if (typeof onSuccess === "function") {
            try {
              await onSuccess();
            } catch {}
          }
          navigate("/other/profile");
        } else {
        }
      }
    );
  };

  return (
    <button onClick={handleTelegramAuth} className="cursor-pointer">
      <p className="text-[12px] text-[#3F6BE8] leading-[15px]">Привязать</p>
    </button>
  );
};

export default TgBindButton;
