import React from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";
import "./InstructionButton.css";

const InstructionButton = ({ className = "", style = {} }) => {
  const location = useLocation();
  const [isVideoVisible, setIsVideoVisible] = React.useState(false);
  const [videoUrl, setVideoUrl] = React.useState(null);
  const [videoLoadError, setVideoLoadError] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [shouldShowButton, setShouldShowButton] = React.useState(true);

  // Функция для получения embed URL (та же логика, что и в SupportButton)
  const getEmbedUrl = React.useCallback((url) => {
    if (!url) return "";

    const normalizedUrl = url.trim();

    // Приоритет 1: Rutube приватные видео
    if (normalizedUrl.includes("rutube.ru/video/private/")) {
      const privatePathMatch = normalizedUrl.match(
        /rutube\.ru\/video\/private\/([a-zA-Z0-9_-]+)/
      );

      if (privatePathMatch && privatePathMatch[1]) {
        const videoHash = privatePathMatch[1];
        let token = null;

        try {
          const fullUrl = normalizedUrl.startsWith("http")
            ? normalizedUrl
            : `https://${normalizedUrl}`;
          const urlObj = new URL(fullUrl);
          token = urlObj.searchParams.get("p");
        } catch (e) {
          const tokenMatch = normalizedUrl.match(/[?&]p=([a-zA-Z0-9_-]+)/);
          if (tokenMatch && tokenMatch[1]) {
            token = tokenMatch[1];
          }
        }

        const referer = encodeURIComponent(window.location.origin);

        if (token) {
          return `https://rutube.ru/play/embed/${videoHash}?p=${token}&autoplay=1&mute=0&referer=${referer}`;
        } else {
          return `https://rutube.ru/play/embed/${videoHash}?autoplay=1&mute=0&referer=${referer}`;
        }
      }
    }

    // Rutube стандартные форматы
    const rutubePatterns = [
      /rutube\.ru\/video\/(?!private)([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/play\/embed\/([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/video\/embed\/([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/play\/([a-zA-Z0-9_-]+)/,
      /rutube\.ru\/video\/(?!private)([a-zA-Z0-9_-]+)(?:\/|\?|$)/,
      /rutube\.ru\/play\/embed\/([a-zA-Z0-9_-]+)(?:\?|$)/,
      /rutu\.be\/([a-zA-Z0-9_-]+)/,
      /^https?:\/\/rutube\.ru\/video\/(\d+)/,
      /^https?:\/\/rutube\.ru\/play\/embed\/(\d+)/,
    ];

    for (const pattern of rutubePatterns) {
      const rutubeMatch = normalizedUrl.match(pattern);
      if (rutubeMatch && rutubeMatch[1] && rutubeMatch[1] !== "private") {
        const videoId = rutubeMatch[1];
        const referer = encodeURIComponent(window.location.origin);
        return `https://rutube.ru/play/embed/${videoId}?autoplay=1&mute=0&referer=${referer}`;
      }
    }

    // Резервная обработка Rutube
    if (normalizedUrl.includes("rutube.ru")) {
      const pathPatterns = [
        /rutube\.ru\/video\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/play\/embed\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/play\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/[^\/]+\/([a-zA-Z0-9_-]+)/,
        /rutube\.ru\/video\/(\d+)/,
        /rutube\.ru\/play\/embed\/(\d+)/,
      ];

      for (const pattern of pathPatterns) {
        const pathMatch = normalizedUrl.match(pattern);
        if (pathMatch && pathMatch[1]) {
          const videoId = pathMatch[1];
          const referer = encodeURIComponent(window.location.origin);
          return `https://rutube.ru/play/embed/${videoId}?autoplay=1&mute=0&referer=${referer}`;
        }
      }

      if (
        normalizedUrl.includes("/play/embed/") ||
        normalizedUrl.includes("/video/embed/")
      ) {
        const hasReferer = normalizedUrl.includes("referer=");
        const hasAutoplay = normalizedUrl.includes("autoplay=");
        const separator = normalizedUrl.includes("?") ? "&" : "?";
        const referer = encodeURIComponent(window.location.origin);
        let resultUrl = normalizedUrl;

        if (!hasAutoplay) {
          resultUrl = `${resultUrl}${separator}autoplay=1&mute=0`;
        }

        if (!hasReferer) {
          const newSeparator = resultUrl.includes("?") ? "&" : "?";
          resultUrl = `${resultUrl}${newSeparator}referer=${referer}`;
        }

        return resultUrl;
      }

      return normalizedUrl;
    }

    // YouTube
    const youtubeMatch =
      normalizedUrl.match(/youtube\.com\/watch\?v=([\w-]+)/) ||
      normalizedUrl.match(/youtu\.be\/([\w-]+)/) ||
      normalizedUrl.match(/youtube\.com\/embed\/([\w-]+)/);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1`;
    }

    // Vimeo
    const vimeoMatch = normalizedUrl.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
    }

    if (
      normalizedUrl.startsWith("http://") ||
      normalizedUrl.startsWith("https://")
    ) {
      return normalizedUrl;
    }

    return normalizedUrl;
  }, []);

  // Проверка наличия видео при монтировании компонента (как в SupportButton)
  React.useEffect(() => {
    let isMounted = true;

    const fetchFaqVideo = async () => {
      setIsLoading(true);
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
          setShouldShowButton(true);
        } else if (isMounted) {
          // Если видео нет в ответе, но это не ошибка, проверяем detail
          if (
            response?.data?.detail &&
            typeof response.data.detail === "string" &&
            response.data.detail.includes("Видео не найдено")
          ) {
            setShouldShowButton(false);
            setVideoUrl(null);
          } else {
            // Для других случаев показываем кнопку
            setVideoUrl(null);
            setShouldShowButton(true);
          }
        }
      } catch (error) {
        if (isMounted) {
          // Проверяем, является ли ошибка 404 с сообщением "Видео не найдено"
          if (
            error.response?.status === 404 &&
            error.response?.data?.detail &&
            typeof error.response.data.detail === "string" &&
            error.response.data.detail.includes("Видео не найдено")
          ) {
            // Скрываем кнопку полностью
            setShouldShowButton(false);
            setVideoUrl(null);
          } else {
            // Для других ошибок показываем кнопку, но без видео
            setVideoUrl(null);
            setShouldShowButton(true);
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchFaqVideo();

    return () => {
      isMounted = false;
    };
  }, [location.pathname, location.search, location.hash]);

  // Обработчик клика по кнопке - просто открываем модальное окно с уже загруженным видео
  const handleClick = React.useCallback(() => {
    if (videoUrl) {
      setVideoLoadError(false);
      setIsVideoVisible(true);
    } else {
      setVideoLoadError(true);
      setIsVideoVisible(true);
    }
  }, [videoUrl]);

  // Блокировка скролла при открытом видео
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

  // Сброс ошибки при изменении URL
  React.useEffect(() => {
    if (!videoUrl) {
      setIsVideoVisible(false);
      setVideoLoadError(false);
    } else {
      setVideoLoadError(false);
    }
  }, [videoUrl]);

  // Создаем keyframes для анимации через style tag
  React.useEffect(() => {
    if (typeof document === "undefined") return;

    const styleId = "instruction-button-animations";
    if (document.getElementById(styleId)) return;

    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      @keyframes instructionPulse {
        0%, 100% {
          box-shadow: 0 0 0 0 rgba(63, 107, 232, 0.7);
        }
        50% {
          box-shadow: 0 0 0 8px rgba(63, 107, 232, 0);
        }
      }
      @keyframes instructionGlow {
        0%, 100% {
          box-shadow: 0 0 5px rgba(63, 107, 232, 0.5),
                      0 0 10px rgba(63, 107, 232, 0.3),
                      0 0 15px rgba(63, 107, 232, 0.2);
        }
        50% {
          box-shadow: 0 0 10px rgba(63, 107, 232, 0.8),
                      0 0 20px rgba(63, 107, 232, 0.5),
                      0 0 30px rgba(63, 107, 232, 0.3);
        }
      }
    `;
    document.head.appendChild(style);

    return () => {
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  // Не показываем кнопку, если видео не найдено
  if (!shouldShowButton) {
    return null;
  }

  return (
    <>
      <button
        onClick={handleClick}
        disabled={isLoading}
        className={`instruction-button relative overflow-hidden transition-all duration-300 ease-out ${className}`}
        style={{
          minWidth: "115px",
          backgroundColor: "#3F6BE8",
          color: "#ffffff",
          border: "none",
          borderRadius: "8px",
          padding: "8px 16px",
          fontSize: "14px",
          fontWeight: 500,
          cursor: isLoading ? "wait" : "pointer",
          opacity: isLoading ? 0.7 : 1,
          animation: isLoading
            ? "none"
            : "instructionPulse 2s ease-in-out infinite",
          ...style,
        }}
        onMouseEnter={(e) => {
          if (!isLoading) {
            e.currentTarget.style.animation =
              "instructionGlow 1.5s ease-in-out infinite";
          }
        }}
        onMouseLeave={(e) => {
          if (!isLoading) {
            e.currentTarget.style.animation =
              "instructionPulse 2s ease-in-out infinite";
          }
        }}
      >
        {isLoading ? "Загрузка..." : "Инструкция"}
      </button>

      {isVideoVisible && (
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
                  setVideoLoadError(false);
                }}
                onError={() => {
                  setVideoLoadError(true);
                }}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default InstructionButton;
