import axios from "axios";
import { logout } from "./auth";

// Эндпоинты, которые не должны вызывать logout при 401
// (например, эндпоинты авторизации, где 401 - это нормальная ситуация)
const EXCLUDED_ENDPOINTS = [
  "/api/v1/auth",
  "/auth",
  "/v1/auth",
  "/login",
  "/register",
  "/forgot-password",
  "/linking-email",
];

// Публичные пути, где не нужно выполнять logout
const PUBLIC_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/linking-email",
  "/terms",
  "/oferta",
  "/konf",
  "/404",
];

// Флаг для предотвращения множественных вызовов logout
let isLoggingOut = false;

/**
 * Нормализует путь для сравнения (убирает начальный и конечный слэш)
 */
const normalizePath = (path) => {
  return path.replace(/^\/+|\/+$/g, "");
};

/**
 * Проверяет, является ли путь публичным
 */
const isPublicPath = (currentPath) => {
  const normalizedCurrent = normalizePath(currentPath);

  return PUBLIC_PATHS.some((path) => {
    const normalizedPath = normalizePath(path);

    // Точное совпадение
    if (normalizedCurrent === normalizedPath) return true;

    // Путь начинается с публичного пути (например, /login/...)
    if (normalizedCurrent.startsWith(normalizedPath + "/")) return true;

    // Путь заканчивается на публичный путь (например, /admin/login)
    // Но только если это не часть другого слова
    if (normalizedCurrent.endsWith("/" + normalizedPath)) return true;

    return false;
  });
};

/**
 * Проверяет, является ли URL эндпоинтом авторизации
 */
const isAuthEndpoint = (url, baseURL) => {
  const fullUrl = (baseURL + url).toLowerCase();

  return EXCLUDED_ENDPOINTS.some((endpoint) => {
    const normalizedEndpoint = endpoint.toLowerCase();
    // Используем более точную проверку с разделителями
    const regex = new RegExp(
      `(^|[/?])${normalizedEndpoint.replace(/\//g, "\\/")}([/?#]|$)`,
      "i"
    );
    return regex.test(fullUrl);
  });
};

/**
 * Проверяет, нужно ли выполнять logout при 401 ошибке
 */
const shouldLogoutOn401 = (error) => {
  // Если logout уже выполняется, не делаем это снова
  if (isLoggingOut) {
    return false;
  }

  // Проверяем статус ответа
  if (!error.response || error.response.status !== 401) {
    return false;
  }

  // Получаем текущий путь
  const currentPath = window.location.pathname;

  // Если мы на публичной странице, не выполняем logout
  if (isPublicPath(currentPath)) {
    return false;
  }

  // Получаем URL запроса
  const config = error.config || {};
  const requestUrl = config.url || "";
  const baseURL = config.baseURL || "";

  // Если это эндпоинт авторизации, не выполняем logout
  if (isAuthEndpoint(requestUrl, baseURL)) {
    return false;
  }

  // Во всех остальных случаях выполняем logout
  return true;
};

// Создаем настроенный экземпляр axios
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor для добавления токена авторизации
apiClient.interceptors.request.use(
  (config) => {
    // Получаем токен из localStorage
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token");

    // Если токен есть, добавляем его в заголовки
    if (token) {
      config.headers.Authorization = token;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor для обработки 401 ошибок
apiClient.interceptors.response.use(
  (response) => {
    // Если ответ успешный, просто возвращаем его
    return response;
  },
  (error) => {
    // Проверяем, нужно ли выполнять logout
    if (shouldLogoutOn401(error)) {
      // Устанавливаем флаг, чтобы предотвратить множественные вызовы
      isLoggingOut = true;
      // Выполняем логаут
      logout();
      // Сбрасываем флаг через небольшую задержку на случай, если пользователь вернется
      setTimeout(() => {
        isLoggingOut = false;
      }, 1000);
    }

    // Пробрасываем ошибку дальше для обработки в catch блоках
    return Promise.reject(error);
  }
);

// Глобальный response interceptor для axios
// Это перехватывает ВСЕ ответы, включая те, которые используют прямой axios
axios.interceptors.response.use(
  (response) => {
    // Если ответ успешный, просто возвращаем его
    return response;
  },
  (error) => {
    // Проверяем, нужно ли выполнять logout
    if (shouldLogoutOn401(error)) {
      // Устанавливаем флаг, чтобы предотвратить множественные вызовы
      isLoggingOut = true;
      // Выполняем логаут
      logout();
      // Сбрасываем флаг через небольшую задержку на случай, если пользователь вернется
      setTimeout(() => {
        isLoggingOut = false;
      }, 1000);
    }

    // Пробрасываем ошибку дальше для обработки в catch блоках
    return Promise.reject(error);
  }
);

export default apiClient;
