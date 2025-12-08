import React from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import "./SupportButton.css";

const buttonStyle = {
  position: "fixed",
  right: "20px",
  bottom: "20px",
  width: "42px",
  height: "42px",
  borderRadius: "50%",
  backgroundColor: "#2563eb",
  color: "#ffffff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
  cursor: "pointer",
  zIndex: 49,
  textDecoration: "none",
};

const labelStyle = {
  position: "fixed",
  right: "76px",
  bottom: "28px",
  background: "#111827",
  color: "#fff",
  padding: "6px 10px",
  borderRadius: "6px",
  fontSize: "12px",
  whiteSpace: "nowrap",
  boxShadow: "0 4px 14px rgba(0,0,0,0.15)",
  opacity: 0,
  transform: "translateY(4px)",
  transition: "opacity 180ms ease, transform 180ms ease",
  zIndex: 49,
};

function SupportButton({
  href = "https://t.me/mppulse_support_bot",
  title = "Техподдержка",
  pulseDurationMs = 4000,
}) {
  const location = useLocation();
  const [hovered, setHovered] = React.useState(false);
  const [notificationHovered, setNotificationHovered] = React.useState(false);
  const [isNotificationVisible, setIsNotificationVisible] =
    React.useState(false);
  const [videoHovered, setVideoHovered] = React.useState(false);
  const [isVideoVisible, setIsVideoVisible] = React.useState(false);
  const [videoUrl, setVideoUrl] = React.useState(null);
  const [notifications, setNotifications] = React.useState([]);
  const [notificationsCount, setNotificationsCount] = React.useState(0);
  const [videoLoadError, setVideoLoadError] = React.useState(false);

  React.useEffect(() => {
    if (typeof document === "undefined") {
      return undefined;
    }

    if (!isVideoVisible) {
      return undefined;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isVideoVisible]);

  // Блокируем скролл страницы при открытой панели уведомлений
  React.useEffect(() => {
    if (typeof document === "undefined") {
      return undefined;
    }

    if (!isNotificationVisible) {
      return undefined;
    }

    const originalBodyOverflow = document.body.style.overflow;
    const originalBodyOverflowX = document.body.style.overflowX;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalHtmlOverflowX = document.documentElement.style.overflowX;

    document.body.style.overflow = "hidden";
    document.body.style.overflowX = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overflowX = "hidden";

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.overflowX = originalBodyOverflowX;
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.documentElement.style.overflowX = originalHtmlOverflowX;
    };
  }, [isNotificationVisible]);

  const notificationButtonStyle = {
    ...buttonStyle,
    bottom: "76px",
  };

  const notificationLabelStyle = {
    ...labelStyle,
    bottom: "84px",
  };

  const videoButtonStyle = {
    ...buttonStyle,
    bottom: "132px",
  };

  const videoLabelStyle = {
    ...labelStyle,
    bottom: "140px",
  };

  // Преобразование структуры notification в массив уведомлений
  const parseNotifications = React.useCallback((notificationData) => {
    // ВРЕМЕННО: Тестовые данные для проверки отображения нескольких service_message
    // Удалить после тестирования!
    const testNotifications = [
      {
        id: "service_message_1",
        type: "service_message",
        message: "Это первое тестовое уведомление с коротким текстом.",
      },
      {
        id: "service_message_2",
        type: "service_message",
        message:
          "Это второе уведомление с более длинным текстом, чтобы проверить как отображается длинный текст и как он переносится на новую строку. Здесь много текста для проверки корректного отображения.",
      },
    ];
    // Раскомментировать следующую строку для тестирования:
    // return testNotifications;

    if (!notificationData || notificationData === null) {
      return [];
    }

    const notificationsList = [];

    // Обработка service_message
    if (
      notificationData.service_message !== null &&
      notificationData.service_message !== undefined &&
      typeof notificationData.service_message === "string" &&
      notificationData.service_message.trim() !== ""
    ) {
      notificationsList.push({
        id: "service_message",
        type: "service_message",
        message: notificationData.service_message,
      });
    }

    // Обработка shops
    if (
      notificationData.shops &&
      Array.isArray(notificationData.shops) &&
      notificationData.shops.length > 0
    ) {
      notificationData.shops.forEach((shop) => {
        if (!shop.shop_name) return;

        // Каждый ключ (dashboard, rnp, advert) - отдельное уведомление
        const sections = ["dashboard", "rnp", "advert"];

        sections.forEach((sectionKey) => {
          const section = shop[sectionKey];
          if (section && section.status) {
            notificationsList.push({
              id: `${shop.shop_name}-${sectionKey}`,
              type: "shop",
              shopName: shop.shop_name,
              sectionName: section.ru || sectionKey,
              status: section.status,
              sectionType: sectionKey,
            });
          }
        });
      });
    }

    return notificationsList;
  }, []);

  // Функция для обновления уведомлений
  const fetchNotifications = React.useCallback(async () => {
    try {
      const token = localStorage.getItem("authToken");
      const baseUrl = import.meta.env.VITE_BASE_URL || "";
      const endpoint = baseUrl
        ? `${baseUrl.replace(/\/$/, "")}/v1/users/me`
        : "/v1/users/me";

      const response = await axios.get(endpoint, {
        headers: token ? { Authorization: token } : {},
      });

      const notificationData = response?.data?.notification;

      // Проверяем наличие уведомлений: notification должен существовать, не быть null,
      // и содержать либо service_message (не null и не пустая строка), либо shops с хотя бы одним элементом
      if (
        notificationData &&
        notificationData !== null &&
        ((notificationData.service_message !== null &&
          notificationData.service_message !== undefined &&
          typeof notificationData.service_message === "string" &&
          notificationData.service_message.trim() !== "") ||
          (notificationData.shops &&
            Array.isArray(notificationData.shops) &&
            notificationData.shops.length > 0))
      ) {
        const parsedNotifications = parseNotifications(notificationData);
        setNotifications(parsedNotifications);
        setNotificationsCount(parsedNotifications.length);
      } else {
        // Если notification отсутствует, null, пустой объект или нет валидных уведомлений
        setNotifications([]);
        setNotificationsCount(0);
      }
    } catch (error) {
      setNotifications([]);
      setNotificationsCount(0);
    }
  }, [parseNotifications]);

  // Запрос данных пользователя и уведомлений
  React.useEffect(() => {
    fetchNotifications();
  }, [location.pathname, location.search, location.hash, fetchNotifications]);

  // Слушатель события для обновления уведомлений после создания/обновления магазина
  React.useEffect(() => {
    const handleShopUpdate = () => {
      fetchNotifications();
    };

    window.addEventListener("shopUpdated", handleShopUpdate);

    return () => {
      window.removeEventListener("shopUpdated", handleShopUpdate);
    };
  }, [fetchNotifications]);

  React.useEffect(() => {
    let isMounted = true;

    const fetchFaqVideo = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const baseUrl = import.meta.env.VITE_BASE_URL || "";
        const endpoint = baseUrl
          ? `${baseUrl.replace(/\/$/, "")}/v1/faq`
          : "/v1/faq";

        const response = await axios.get(endpoint, {
          params: {
            query: window.location.href,
          },
          // params: {
          //   query: "https://app.mppulse.ru/settings/operating-expenses",
          // },
          headers: token ? { Authorization: token } : {},
        });

        if (isMounted && response?.data?.video) {
          setVideoUrl(response.data.video);
        } else if (isMounted) {
          setVideoUrl(null);
        }
      } catch (error) {
        if (isMounted) {
          setVideoUrl(null);
        }
      }
    };

    fetchFaqVideo();

    return () => {
      isMounted = false;
    };
  }, [location.pathname, location.search, location.hash]);

  React.useEffect(() => {
    if (!videoUrl) {
      setIsVideoVisible(false);
      setVideoLoadError(false);
    } else {
      // Сбрасываем ошибку при изменении URL
      setVideoLoadError(false);
    }
  }, [videoUrl]);

  // Обработчик ошибки загрузки iframe через таймаут
  React.useEffect(() => {
    if (!isVideoVisible || !videoUrl) {
      return;
    }

    // Проверяем загрузку через 5 секунд
    const timeout = setTimeout(() => {
      const iframe = document.querySelector(
        'iframe[title="instruction-video"]'
      );
      if (iframe) {
        try {
          // Пытаемся проверить доступность iframe
          // Если iframe из другого домена, это вызовет ошибку, но это нормально
          const iframeDoc =
            iframe.contentDocument || iframe.contentWindow?.document;
          // Если iframe не загрузился или пустой, считаем это ошибкой
          if (!iframeDoc && !videoLoadError) {
            // Не устанавливаем ошибку сразу, так как cross-origin iframe всегда будет недоступен
            // Вместо этого полагаемся на визуальную проверку
          }
        } catch (e) {
          // Cross-origin iframe - это нормально, не считаем ошибкой
        }
      }
    }, 5000);

    return () => clearTimeout(timeout);
  }, [isVideoVisible, videoUrl, videoLoadError]);

  const getEmbedUrl = React.useCallback((url) => {
    if (!url) return "";

    // Нормализуем URL
    const normalizedUrl = url.trim();

    // Приоритет 1: Rutube (различные форматы)
    // Rutube использует числовые ID (например: 53182297, 74632045)
    // Также поддерживает приватные видео с токеном доступа

    // Специальная обработка приватных видео Rutube
    // Формат: https://rutube.ru/video/private/HASH/?p=TOKEN
    if (normalizedUrl.includes("rutube.ru/video/private/")) {
      // Извлекаем hash из пути
      const privatePathMatch = normalizedUrl.match(
        /rutube\.ru\/video\/private\/([a-zA-Z0-9_-]+)/
      );

      if (privatePathMatch && privatePathMatch[1]) {
        const videoHash = privatePathMatch[1];
        let token = null;

        // Извлекаем токен из query параметров
        try {
          // Пытаемся использовать URL API
          const fullUrl = normalizedUrl.startsWith("http")
            ? normalizedUrl
            : `https://${normalizedUrl}`;
          const urlObj = new URL(fullUrl);
          token = urlObj.searchParams.get("p");
        } catch (e) {
          // Если URL API не работает, используем regex
          const tokenMatch = normalizedUrl.match(/[?&]p=([a-zA-Z0-9_-]+)/);
          if (tokenMatch && tokenMatch[1]) {
            token = tokenMatch[1];
          }
        }

        const referer = encodeURIComponent(window.location.origin);

        if (token) {
          // Для приватных видео используем формат с токеном
          return `https://rutube.ru/play/embed/${videoHash}?p=${token}&autoplay=1&referer=${referer}`;
        } else {
          // Если токена нет, но это приватное видео, все равно пытаемся использовать hash
          return `https://rutube.ru/play/embed/${videoHash}?autoplay=1&referer=${referer}`;
        }
      }
    }

    const rutubePatterns = [
      // Стандартные форматы Rutube (ID может быть числовым или буквенно-цифровым)
      // Исключаем "private" из обработки, так как это обрабатывается отдельно
      /rutube\.ru\/video\/(?!private)([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/play\/embed\/([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/video\/embed\/([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/play\/([a-zA-Z0-9_-]+)/,
      // С параметрами в URL (исключаем private)
      /rutube\.ru\/video\/(?!private)([a-zA-Z0-9_-]+)(?:\/|\?|$)/,
      /rutube\.ru\/play\/embed\/([a-zA-Z0-9_-]+)(?:\?|$)/,
      // Короткие ссылки
      /rutu\.be\/([a-zA-Z0-9_-]+)/,
      // Числовые ID напрямую (если URL содержит только ID)
      /^https?:\/\/rutube\.ru\/video\/(\d+)/,
      /^https?:\/\/rutube\.ru\/play\/embed\/(\d+)/,
    ];

    for (const pattern of rutubePatterns) {
      const rutubeMatch = normalizedUrl.match(pattern);
      if (rutubeMatch && rutubeMatch[1] && rutubeMatch[1] !== "private") {
        const videoId = rutubeMatch[1];
        // Rutube embed URL с правильными параметрами
        // Добавляем referer для корректной работы плеера
        const referer = encodeURIComponent(window.location.origin);
        return `https://rutube.ru/play/embed/${videoId}?autoplay=1&referer=${referer}`;
      }
    }

    // Если URL содержит rutube.ru, но формат не распознан, пытаемся извлечь ID из пути
    if (normalizedUrl.includes("rutube.ru")) {
      // Пытаемся найти ID в различных частях URL (числовой или буквенно-цифровой)
      const pathPatterns = [
        /rutube\.ru\/video\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/play\/embed\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/play\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/[^\/]+\/([a-zA-Z0-9_-]+)/,
        // Числовой ID
        /rutube\.ru\/video\/(\d+)/,
        /rutube\.ru\/play\/embed\/(\d+)/,
      ];

      for (const pattern of pathPatterns) {
        const pathMatch = normalizedUrl.match(pattern);
        if (pathMatch && pathMatch[1]) {
          const videoId = pathMatch[1];
          const referer = encodeURIComponent(window.location.origin);
          return `https://rutube.ru/play/embed/${videoId}?autoplay=1&referer=${referer}`;
        }
      }

      // Если это уже embed URL, возвращаем как есть, но добавляем referer если его нет
      if (
        normalizedUrl.includes("/play/embed/") ||
        normalizedUrl.includes("/video/embed/")
      ) {
        const hasReferer = normalizedUrl.includes("referer=");
        if (!hasReferer) {
          const separator = normalizedUrl.includes("?") ? "&" : "?";
          const referer = encodeURIComponent(window.location.origin);
          return `${normalizedUrl}${separator}referer=${referer}`;
        }
        return normalizedUrl;
      }

      // Если ничего не помогло, но это точно Rutube URL, возвращаем как есть
      return normalizedUrl;
    }

    // Приоритет 2: YouTube
    const youtubeMatch =
      normalizedUrl.match(/youtube\.com\/watch\?v=([\w-]+)/) ||
      normalizedUrl.match(/youtu\.be\/([\w-]+)/) ||
      normalizedUrl.match(/youtube\.com\/embed\/([\w-]+)/);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1`;
    }

    // Приоритет 3: Vimeo
    const vimeoMatch = normalizedUrl.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
    }

    // Приоритет 4: Для неизвестных ссылок пытаемся использовать как Rutube embed
    // Если URL похож на прямой ссылку на видео или неизвестный формат,
    // пробуем использовать Rutube embed API (если это возможно)
    // Но если это явно не Rutube ссылка, возвращаем как есть
    if (
      normalizedUrl.startsWith("http://") ||
      normalizedUrl.startsWith("https://")
    ) {
      // Если это не известная платформа, но похоже на видео ссылку,
      // возвращаем как есть (может быть уже embed URL или прямой файл)
      return normalizedUrl;
    }

    return normalizedUrl;
  }, []);

  return (
    <>
      {notificationsCount > 0 && (
        <>
          <div
            style={{
              ...notificationLabelStyle,
              opacity: notificationHovered ? 1 : 0,
              transform: notificationHovered
                ? "translateY(0)"
                : "translateY(4px)",
              pointerEvents: "none",
            }}
          >
            У вас есть новые уведомления — прочтите их!
          </div>
          <button
            type="button"
            style={notificationButtonStyle}
            className={`relative border-none ${
              notificationsCount > 0 ? "bell-shake-animation" : ""
            }`}
            aria-label="Уведомления"
            onClick={() => setIsNotificationVisible((prev) => !prev)}
            onMouseEnter={() => setNotificationHovered(true)}
            onMouseLeave={() => setNotificationHovered(false)}
          >
            <span
              className="pointer-events-none absolute inset-0 rounded-full bg-blue-500 opacity-30 animate-ping"
              style={{ animationDuration: `${pulseDurationMs}ms` }}
            />
            {notificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-semibold text-white shadow-lg">
                {notificationsCount > 99 ? "99+" : notificationsCount}
              </span>
            )}
            <svg
              width="24px"
              height="24px"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <title />

              <g id="Complete">
                <g id="bell">
                  <g>
                    <path
                      d="M18.9,11.2s0-8.7-6.9-8.7-6.9,8.7-6.9,8.7v3.9L2.5,17.5h19l-2.6-2.4Z"
                      fill="none"
                      stroke="#ffffff"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                    />

                    <path
                      d="M14.5,20.5s-.5,1-2.5,1-2.5-1-2.5-1"
                      fill="none"
                      stroke="#ffffff"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                    />
                  </g>
                </g>
              </g>
            </svg>
          </button>
        </>
      )}
      {videoUrl && (
        <>
          <div
            style={{
              ...videoLabelStyle,
              opacity: videoHovered ? 1 : 0,
              transform: videoHovered ? "translateY(0)" : "translateY(4px)",
              pointerEvents: "none",
            }}
          >
            Инструкция
          </div>
          <button
            type="button"
            style={videoButtonStyle}
            className="relative border-none min-[1300px]:!hidden"
            aria-label="Видео"
            onClick={() => setIsVideoVisible((prev) => !prev)}
            onMouseEnter={() => setVideoHovered(true)}
            onMouseLeave={() => setVideoHovered(false)}
          >
            <span
              className="pointer-events-none absolute inset-0 rounded-full bg-blue-500 opacity-30 animate-ping"
              style={{ animationDuration: `${pulseDurationMs}ms` }}
            />
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="3"
                y="7"
                width="12"
                height="10"
                rx="2"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <path
                d="M15 10.5L21 7V17L15 13.5"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </>
      )}
      <div
        style={{
          ...labelStyle,
          opacity: hovered ? 1 : 0,
          transform: hovered ? "translateY(0)" : "translateY(4px)",
          pointerEvents: "none",
        }}
      >
        {title}
      </div>
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
        style={buttonStyle}
        className="relative"
        aria-label={title}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <span
          className="pointer-events-none absolute inset-0 rounded-full bg-blue-500 opacity-30 animate-ping"
          style={{ animationDuration: `${pulseDurationMs}ms` }}
        />
        <svg
          width="26px"
          height="26px"
          viewBox="0 0 26 26"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          xmlns:xlink="http://www.w3.org/1999/xlink"
        >
          <g
            id="页面-1"
            stroke="none"
            stroke-width="1"
            fill="none"
            fill-rule="evenodd"
          >
            <g id="Brand" transform="translate(-672.000000, -48.000000)">
              <g
                id="telegram_fill"
                transform="translate(672.000000, 48.000000)"
              >
                <path
                  d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z"
                  id="MingCute"
                  fill-rule="nonzero"
                ></path>
                <path
                  d="M19.7773,4.42984 C20.8652,3.97177 22.0315,4.8917 21.8394,6.05639 L19.5705,19.8131 C19.3517,21.1395 17.8949,21.9006 16.678,21.2396 C15.6597,20.6865 14.1489,19.8352 12.7873,18.9455 C12.1074,18.5012 10.0255,17.0766 10.2814,16.0625 C10.5002,15.1954 14.0001,11.9375 16.0001,10 C16.7857,9.23893 16.4279,8.79926 15.5001,9.5 C13.1985,11.2383 9.50332,13.8812 8.28136,14.625 C7.20323,15.2812 6.64031,15.3932 5.96886,15.2812 C4.74273,15.0769 3.60596,14.7605 2.67788,14.3758 C1.42351,13.8558 1.48461,12.132 2.67703,11.63 L19.7773,4.42984 Z"
                  id="路径"
                  fill="#fff"
                ></path>
              </g>
            </g>
          </g>
        </svg>
      </a>
      {notificationsCount > 0 && (
        <>
          <div
            className="fixed inset-0 bg-black/50 transition-opacity duration-300"
            style={{
              zIndex: 8999,
              opacity: isNotificationVisible ? 1 : 0,
              pointerEvents: isNotificationVisible ? "auto" : "none",
            }}
            onClick={() => setIsNotificationVisible(false)}
          />
          <div
            className="fixed right-0 top-0 h-full w-full min-[430px]:max-w-[400px] bg-white shadow-2xl transition-transform duration-300 ease-out overflow-x-hidden"
            style={{
              zIndex: 9000,
              transform: isNotificationVisible
                ? "translateX(0)"
                : "translateX(100%)",
              pointerEvents: isNotificationVisible ? "auto" : "none",
            }}
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Уведомления
                </h2>
                <button
                  onClick={() => setIsNotificationVisible(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Закрыть"
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M18 6L6 18M6 6L18 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
              <div className="my-4 notifications-scroll-container flex-1 overflow-y-auto overflow-x-hidden px-4 flex flex-col gap-4">
                {notifications.length === 0 ? (
                  <div className="text-gray-600 text-center py-8">
                    Уведомлений нет
                  </div>
                ) : (
                  notifications.map((notification) => {
                    // Отображение service_message
                    if (notification.type === "service_message") {
                      return (
                        <div
                          key={notification.id}
                          className="group relative rounded-lg border border-gray-200 bg-white p-4 transition-all hover:border-gray-300"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                              <svg
                                width="20"
                                height="20"
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  stroke="#3F6BE8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M14 21h-4l-.551-2.48a6.991 6.991 0 0 1-1.819-1.05l-2.424.763-2-3.464 1.872-1.718a7.055 7.055 0 0 1 0-2.1L3.206 9.232l2-3.464 2.424.763A6.992 6.992 0 0 1 9.45 5.48L10 3h4l.551 2.48a6.992 6.992 0 0 1 1.819 1.05l2.424-.763 2 3.464-1.872 1.718a7.05 7.05 0 0 1 0 2.1l1.872 1.718-2 3.464-2.424-.763a6.99 6.99 0 0 1-1.819 1.052L14 21z"
                                />
                                <circle
                                  cx="12"
                                  cy="12"
                                  r="3"
                                  stroke="#3F6BE8"
                                  strokeWidth="2"
                                />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-900 leading-relaxed whitespace-pre-wrap wrap-break-word">
                                {notification.message}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // Отображение уведомлений о магазинах
                    return (
                      <div
                        key={notification.id}
                        className="group relative rounded-lg border border-gray-200 bg-white p-4 transition-all hover:border-gray-300"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                            <svg
                              width="20px"
                              height="20px"
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M15 14V17.6C15 18.4401 15 18.8601 14.8365 19.181C14.6927 19.4632 14.4632 19.6927 14.181 19.8365C13.8601 20 13.4401 20 12.6 20H7.40001C6.55994 20 6.1399 20 5.81903 19.8365C5.53679 19.6927 5.30731 19.4632 5.1635 19.181C5.00001 18.8601 5.00001 18.4401 5.00001 17.6V10M19 10V20M5.00001 16H15M5.55778 4.88446L3.5789 8.84223C3.38722 9.22559 3.29138 9.41727 3.3144 9.57308C3.3345 9.70914 3.40976 9.8309 3.52246 9.90973C3.65153 10 3.86583 10 4.29444 10H19.7056C20.1342 10 20.3485 10 20.4776 9.90973C20.5903 9.8309 20.6655 9.70914 20.6856 9.57308C20.7086 9.41727 20.6128 9.22559 20.4211 8.84223L18.4422 4.88446C18.2817 4.5634 18.2014 4.40287 18.0817 4.28558C17.9758 4.18187 17.8482 4.10299 17.7081 4.05465C17.5496 4 17.3701 4 17.0112 4H6.98887C6.62991 4 6.45043 4 6.29198 4.05465C6.15185 4.10299 6.02422 4.18187 5.91833 4.28558C5.79858 4.40287 5.71832 4.5634 5.55778 4.88446Z"
                                stroke="#3F6BE8"
                                stroke-width="2"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 flex flex-col gap-1 min-w-0">
                                <h3 className="text-sm font-semibold text-gray-900 truncate leading-[14px]">
                                  Магазин "{notification.shopName}"
                                </h3>
                                <p className="mt-1 text-sm text-gray-600 leading-[14px] truncate">
                                  {notification.sectionName}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                                <span className="relative flex h-1.5 w-1.5">
                                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                                </span>
                                {notification.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}
      {videoUrl && isVideoVisible && (
        <div
          className="fixed inset-0"
          style={{ zIndex: 9000 }}
          onClick={() => setIsVideoVisible(false)}
        >
          <div className="absolute inset-0 bg-black/70" />
          <div
            className="absolute left-1/2 top-1/2 w-full max-w-[960px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg bg-black"
            style={{ aspectRatio: "16 / 9" }}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Кнопка закрытия */}
            <button
              onClick={() => setIsVideoVisible(false)}
              className="absolute right-2 top-2 z-10 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
              aria-label="Закрыть"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M18 6L6 18M6 6L18 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {videoLoadError ? (
              // Сообщение об ошибке
              <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center text-white">
                <svg
                  className="mb-4 h-16 w-16 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
                <p className="mb-4 text-lg font-semibold">
                  Не удалось загрузить видео
                </p>
                <p className="mb-6 text-sm text-gray-300">
                  Возможные причины: видео недоступно, приватное или ссылка
                  неверна. Попробуйте открыть ссылку напрямую.
                </p>
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-blue-600 px-6 py-3 text-white transition-colors hover:bg-blue-700"
                  onClick={(e) => e.stopPropagation()}
                >
                  Открыть видео напрямую
                </a>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setVideoLoadError(false);
                  }}
                  className="mt-4 text-sm text-gray-400 hover:text-white transition-colors"
                >
                  Попробовать снова
                </button>
              </div>
            ) : (
              <iframe
                key={videoUrl}
                title="instruction-video"
                src={getEmbedUrl(videoUrl)}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                frameBorder="0"
                onLoad={() => {
                  // Если iframe загрузился, сбрасываем ошибку
                  setVideoLoadError(false);
                }}
                onError={() => {
                  // Обработка ошибки загрузки iframe
                  setVideoLoadError(true);
                }}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default SupportButton;
