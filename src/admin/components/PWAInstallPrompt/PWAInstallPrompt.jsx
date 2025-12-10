import React, { useState, useEffect } from "react";
import Logo from "../../../../public/PWAlogo.svg";

// Функции для работы с cookies (используются для iOS, так как localStorage разделен между PWA и Safari)
const setCookie = (name, value, days = 365) => {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
};

const getCookie = (name) => {
  const nameEQ = name + "=";
  const ca = document.cookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
};

// Функции для определения браузера
const detectBrowser = () => {
  const ua = navigator.userAgent;

  // Проверяем Яндекс Браузер (включая iOS)
  if (ua.includes("YaBrowser")) {
    return "yandex";
  }

  // Проверяем Edge (включая iOS - EdgiOS)
  // Важно: EdgiOS должен проверяться до общей проверки Edg
  if (ua.includes("EdgiOS")) {
    return "edge";
  }
  if (ua.includes("Edg")) {
    return "edge";
  }

  // Проверяем Chrome (включая iOS - CriOS)
  // ВАЖНО: CriOS должен проверяться ДО общей проверки Chrome и ДО проверки Safari
  // потому что на iOS Chrome использует WebKit и в userAgent есть "Safari"
  if (ua.includes("CriOS")) {
    return "chrome";
  }
  if (
    ua.includes("Chrome") &&
    !ua.includes("Edg") &&
    !ua.includes("YaBrowser")
  ) {
    return "chrome";
  }

  // Safari определяется последним, исключая все остальные браузеры
  const isSafari =
    /^((?!chrome|android|crios|fxios|edgios|yabrowser).)*safari/i.test(ua);
  if (isSafari) {
    return "safari";
  }
  return "unknown";
};

// Функция для определения Android
const isAndroid = () => {
  return /Android/.test(navigator.userAgent);
};

// Функция для определения macOS
const isMacOS = () => {
  return (
    /Macintosh|MacIntel|MacPPC|Mac68K/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const [browser, setBrowser] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Проверяем iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(iOS);

    // Проверяем Android
    const android = isAndroid();

    // Проверяем macOS
    const mac = isMacOS();
    setIsMac(mac);

    // Определяем браузер
    const detectedBrowser = detectBrowser();

    // Определяем браузер на iOS и macOS (для инструкций)
    if (iOS || (mac && !iOS)) {
      setBrowser(detectedBrowser);
    }

    // Проверяем, установлено ли приложение
    // На iOS используем cookies (общие для PWA и Safari), на других платформах - localStorage
    const isInstalled = iOS
      ? getCookie("pwa-installed") === "true"
      : localStorage.getItem("pwa-installed") === "true";

    if (isInstalled) return;

    // Проверяем, не запущено ли приложение в Telegram
    if (window.Telegram?.WebApp?.platform !== "unknown") {
      return; // Не показываем в Telegram
    }

    // На Android показываем промпт только для Chrome
    // Для других браузеров на Android не показываем промпт
    if (android && !iOS && detectedBrowser !== "chrome") {
      return;
    }

    // Проверяем, запущено ли приложение в standalone режиме
    let standalone = false;

    if (iOS) {
      // Для iOS используем navigator.standalone - это самый надежный способ
      // Проверяем строго на true (может быть boolean или undefined)
      const navStandalone = window.navigator.standalone;
      standalone = navStandalone === true || navStandalone === 1;

      // Дополнительная проверка через matchMedia для iOS 16.4+
      if (!standalone && window.matchMedia) {
        try {
          const mediaQuery = window.matchMedia("(display-mode: standalone)");
          if (mediaQuery && mediaQuery.matches) {
            standalone = true;
          }
        } catch (e) {
          // Игнорируем ошибки
        }
      }

      // Дополнительные признаки standalone режима на iOS:
      // - отсутствие элементов интерфейса браузера
      // - window.outerHeight === window.innerHeight (нет адресной строки)
      if (!standalone && window.outerHeight === window.innerHeight) {
        // Это может быть признаком полноэкранного режима
        // Но не всегда означает standalone, поэтому используем как дополнительную проверку
      }
    } else {
      // Для Android и других платформ используем matchMedia
      if (window.matchMedia) {
        try {
          const mediaQuery = window.matchMedia("(display-mode: standalone)");
          if (mediaQuery && mediaQuery.matches) {
            standalone = true;
          }
        } catch (e) {
          // Игнорируем ошибки
        }
      }
    }

    setIsStandalone(standalone);

    if (standalone) {
      // Если приложение уже установлено, записываем флаг
      // На iOS используем cookies (общие для PWA и Safari), на других платформах - localStorage
      if (iOS) {
        setCookie("pwa-installed", "true");
        console.log(
          "PWA detected as installed (standalone mode), flag saved to cookie"
        );
      } else {
        localStorage.setItem("pwa-installed", "true");
        console.log(
          "PWA detected as installed (standalone mode), flag saved to localStorage"
        );
      }
      return;
    }

    // Для Android Chrome - слушаем событие beforeinstallprompt
    // Для других браузеров на Android промпт не показываем (уже проверено выше)
    const handleBeforeInstallPrompt = (e) => {
      // Это событие будет вызвано только для Chrome на Android
      // (так как слушатель добавляется только для этого случая)
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    };

    // Для iOS и macOS - показываем инструкции
    if (iOS || (mac && !iOS)) {
      setShowInstallPrompt(true);
    }

    // Слушаем событие beforeinstallprompt только для Chrome на Android
    // Для iOS и macOS это событие не срабатывает, там показываются инструкции
    if (android && !iOS && detectedBrowser === "chrome") {
      window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    }

    // Слушаем событие установки (работает на Android)
    window.addEventListener("appinstalled", () => {
      if (iOS) {
        setCookie("pwa-installed", "true");
      } else {
        localStorage.setItem("pwa-installed", "true");
      }
      setShowInstallPrompt(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;

      if (outcome === "accepted") {
        // На Android используем localStorage
        localStorage.setItem("pwa-installed", "true");
      }

      setDeferredPrompt(null);
      setShowInstallPrompt(false);
    }
  };

  const handleDismiss = () => {
    setShowInstallPrompt(false);
    // Не записываем в localStorage, чтобы показать снова позже
  };

  const handleDontShowAgain = () => {
    // Записываем флаг, чтобы не показывать промпт снова
    if (isIOS) {
      setCookie("pwa-installed", "true");
    } else {
      localStorage.setItem("pwa-installed", "true");
    }
    setShowInstallPrompt(false);
  };

  // Функция для получения инструкций по установке для macOS
  const getMacOSInstructions = () => {
    switch (browser) {
      case "safari":
        return [
          "1. Откройте сайт в Safari.",
          "2. В верхней панели нажмите кнопку Share (квадрат со стрелкой).",
          "3. Выберите Add to Dock / «Добавить в Dock».",
          "4. Подтвердите установку.",
        ];
      case "chrome":
        return [
          "1. Откройте сайт в Google Chrome.",
          "2. В адресной строке справа нажмите кнопку Install App (значок монитора со стрелкой) или через меню ⋮ → Install App / Установить приложение.",
          "3. Подтвердите установку.",
        ];
      case "edge":
        return [
          "1. Откройте сайт в Microsoft Edge.",
          "2. Нажмите на кнопку App available (квадрат со знаком +) или меню ⋯ → Apps → Install this site as an app.",
          "3. Подтвердите установку.",
        ];
      case "yandex":
        return [
          "1. Откройте сайт в Яндекс Браузере.",
          "2. В адресной строке нажмите значок установки приложения (обычно справа от URL).",
          "3. Подтвердите установку.",
        ];
      default:
        return ["Установите приложение для быстрого доступа"];
    }
  };

  // Функция для получения инструкций по установке для iOS (iPhone)
  const getIOSInstructions = () => {
    switch (browser) {
      case "safari":
        return [
          "1. Нажмите на три точки внизу экрана.",
          "2. Выберите «Поделиться».",
          "3. Нажмите «Еще».",
          "4. Нажмите «Добавить на экран домой».",
        ];
      case "chrome":
        return [
          "1. Нажмите на значок «Поделиться» справа в адресной строке.",
          "2. Нажмите на «На экран домой».",
        ];
      case "yandex":
        return [
          "1. Нажмите на три точки внизу экрана.",
          "2. Нажмите на «Добавить ярлык на телефон».",
          "3. Нажмите «Добавить на экран домой».",
        ];
      case "edge":
        return [
          "1. Нажмите кнопку Share (квадрат со стрелкой) справа от адресной строки.",
          "2. Выберите «Add to Home Screen» / «Добавить на экран Домой».",
          "3. Подтвердите добавление.",
        ];
      default:
        return [
          "1. Нажмите на 3 точки внизу экрана.",
          "2. Выберите «Поделиться».",
          "3. Нажмите «Еще».",
          "4. Нажмите «Добавить на экран домой».",
        ];
    }
  };

  if (!showInstallPrompt) return null;

  return (
    <div className="fixed top-0 left-1/2 transform -translate-x-1/2 z-50 w-full">
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <img className="w-[46px] h-[46px]" src={Logo} alt="" />
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">
                  Установить приложение
                </h3>
                {isIOS ? (
                  <p className="text-xs text-gray-600">
                    {browser === "chrome" && "Для установки в Chrome (iOS):"}
                    {browser === "edge" && "Для установки в Edge (iOS):"}
                    {browser === "yandex" &&
                      "Для установки в Яндекс Браузере (iOS):"}
                    {(!browser ||
                      browser === "safari" ||
                      browser === "unknown") &&
                      "Для установки в Safari (iOS):"}
                  </p>
                ) : isMac ? (
                  <p className="text-xs text-gray-600">
                    {browser === "safari" && "Для установки в Safari (macOS):"}
                    {browser === "chrome" && "Для установки в Chrome (macOS):"}
                    {browser === "edge" && "Для установки в Edge (macOS):"}
                    {browser === "yandex" &&
                      "Для установки в Яндекс Браузере (macOS):"}
                    {(!browser || browser === "unknown") &&
                      "Для установки на macOS:"}
                  </p>
                ) : (
                  <p className="text-xs text-gray-600">
                    Установите приложение для быстрого доступа
                  </p>
                )}
              </div>
            </div>

            {isIOS && (
              <div className="space-y-2 mb-3">
                <div className="text-left space-y-1 text-xs text-gray-500">
                  {getIOSInstructions().map((instruction, index) => (
                    <p key={index}>{instruction}</p>
                  ))}
                </div>
              </div>
            )}

            {isMac && !isIOS && (
              <div className="space-y-2 mb-3">
                <div className="text-left space-y-1 text-xs text-gray-500">
                  {getMacOSInstructions().map((instruction, index) => (
                    <p key={index}>{instruction}</p>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              {!isIOS && !isMac && (
                <div className="flex space-x-2">
                  <button
                    onClick={handleInstallClick}
                    className="px-3 py-1.5 text-xs font-medium bg-[#3F6BE8] text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    Установить
                  </button>
                </div>
              )}
              <button
                onClick={handleDontShowAgain}
                className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
              >
                Не показывать снова
              </button>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            className="ml-2 text-gray-400 hover:text-gray-600"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PWAInstallPrompt;
