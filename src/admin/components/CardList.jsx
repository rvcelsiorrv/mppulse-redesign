import { useEffect, useState, useContext, useRef } from "react";
import { ShopContext } from "../providers/ShopContext.jsx";
import Card from "./Card";
import axios from "axios";
import { Skeleton } from "antd";
import WidgetSettingsModal from "./WidgetSettingsModal/WidgetSettingsModal";
import { useWidgetConfig } from "../hooks/use-widget-config";
import { showMessage } from "../utils/notify";

const CardList = ({ selectedArticle, startDate, endDate }) => {
  const [cardData, setCardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [serverDashboardSettings, setServerDashboardSettings] = useState(null);
  const [availableWidgets, setAvailableWidgets] = useState([]);

  const { widgetConfig, saveWidgetConfig, getVisibleWidgets, getAllWidgets } =
    useWidgetConfig();

  const { selectedShop } = useContext(ShopContext);

  // Храним предыдущие параметры для сравнения
  const prevParamsRef = useRef("");
  // Флаг для первого запуска
  const isFirstRun = useRef(true);
  // Таймер для дебаунсинга
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    // Не делаем запрос, пока selectedShop еще не загружен (null)
    if (selectedShop === null) {
      return;
    }

    // Проверяем, что даты тоже загружены (не undefined)
    if (!startDate || !endDate) {
      return;
    }

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Для первого запуска даем небольшую задержку, чтобы дать время загрузиться selectedArticle
    const makeRequest = () => {
      const getCardData = async () => {
        try {
          let userId = null;

          // Проверяем localStorage для выбранных артикулов (fallback)
          const storageKey = `selectedArticles_${
            selectedShop || "default"
          }_dashboard`;
          const savedArticlesData = localStorage.getItem(storageKey);
          let articlesFromLocalStorage = [];

          if (savedArticlesData) {
            try {
              const parsed = JSON.parse(savedArticlesData);
              // Поддерживаем старый формат (только массив значений)
              if (Array.isArray(parsed)) {
                articlesFromLocalStorage = parsed;
              } else if (parsed.values) {
                articlesFromLocalStorage = parsed.values || [];
              }
            } catch (e) {
              console.error("Ошибка при парсинге данных из localStorage:", e);
            }
          }

          // Используем selectedArticle из параметров, если они есть, иначе берем из localStorage
          let articlesToUse = undefined;
          let dataSource = "none";
          if (Array.isArray(selectedArticle) && selectedArticle.length > 0) {
            articlesToUse = selectedArticle;
            dataSource = "context";
          } else if (
            selectedArticle &&
            selectedArticle !== "all" &&
            !Array.isArray(selectedArticle)
          ) {
            articlesToUse = selectedArticle;
            dataSource = "context";
          } else if (articlesFromLocalStorage.length > 0) {
            articlesToUse = articlesFromLocalStorage;
            dataSource = "localStorage";
          }

          // Логируем информацию перед формированием запроса
          console.log("=== ДАШБОРД: CardList - ПЕРЕД ЗАПРОСОМ ===");
          console.log("📊 Компонент: CardList");
          console.log(
            "📥 Данные из параметров (selectedArticle):",
            selectedArticle
          );
          console.log("💾 Данные из localStorage:", {
            storageKey,
            articlesFromLocalStorage,
            rawData: savedArticlesData,
          });
          console.log(
            "✅ Используемые артикулы (articlesToUse):",
            articlesToUse
          );
          console.log("📍 Источник данных:", dataSource);

          const baseParams = {
            start_date: startDate || "2025-09-01",
            end_date: endDate || "2025-10-06",
            ...(selectedShop ? { shop_id: selectedShop } : {}),
          };

          let productParams = {};

          if (Array.isArray(articlesToUse) && articlesToUse.length > 0) {
            productParams = { products_ids: articlesToUse };
          } else if (
            articlesToUse &&
            articlesToUse !== "all" &&
            !Array.isArray(articlesToUse)
          ) {
            productParams = { products_ids: [articlesToUse] };
          }

          const params = { ...baseParams, ...productParams };

          console.log("🔧 Параметры запроса:", params);
          console.log(
            "📤 URL запроса:",
            `/v1/users/${userId}/wb/daily-reports/summary`
          );
          console.log("==========================================");

          // Создаем ключ для сравнения параметров
          const paramsKey = JSON.stringify({
            start_date: params.start_date,
            end_date: params.end_date,
            shop_id: params.shop_id,
            products_ids: params.products_ids,
          });

          // Пропускаем если параметры не изменились
          if (prevParamsRef.current === paramsKey) {
            // Не меняем loading, так как данные уже должны быть загружены
            return;
          }

          prevParamsRef.current = paramsKey;

          // Устанавливаем loading в true только перед началом запроса к /summary
          setLoading(true);
          try {
            const userInfo = localStorage.getItem("userInfo");
            if (userInfo) {
              userId = JSON.parse(userInfo).id;
            }
          } catch (e) {}
          // Fetch user settings for dashboard (visibility + order)
          let dashboardSettings = null;
          try {
            const meResponse = await axios.get(
              `${import.meta.env.VITE_BASE_URL}/v1/users/me`,
              {
                headers: {
                  Authorization: `${localStorage.getItem("authToken")}`,
                },
                params: selectedShop ? { shop_id: selectedShop } : {},
              }
            );
            dashboardSettings = meResponse?.data?.settings_dashboard || null;
            setServerDashboardSettings(dashboardSettings);
          } catch (e) {
            // if /me fails, we will fallback to local widget config later
          }

          const response = await axios.get(
            `${
              import.meta.env.VITE_BASE_URL
            }/v1/users/${userId}/wb/daily-reports/summary`,
            {
              headers: {
                Authorization: `${localStorage.getItem("authToken")}`,
              },
              params,
              paramsSerializer: (params) => {
                const searchParams = new URLSearchParams();
                Object.entries(params).forEach(([key, value]) => {
                  if (Array.isArray(value)) {
                    value.forEach((v) => searchParams.append(key, v));
                  } else if (
                    value !== undefined &&
                    value !== null &&
                    value !== ""
                  ) {
                    searchParams.append(key, value);
                  }
                });
                return searchParams.toString();
              },
            }
          );

          const data = response.data;

          const transformed = Object.entries(data).map(([key, obj]) => {
            const title = obj?.name || key;
            const rawValue = obj?.value ?? "";
            const change = obj?.change ?? 0;
            const percent = obj?.percent ?? 0;
            const isUp = obj?.is_up ?? true;
            const color = obj?.color ?? null;
            const info = obj?.placeholder ?? "";

            const isQuantityMetric = [
              "orders_qty",
              "sell_qty",
              "return_qty",
            ].includes(key);

            const formattedChange =
              change === 0
                ? isQuantityMetric
                  ? "0 шт."
                  : "0 ₽"
                : isQuantityMetric
                ? `${change > 0 ? "+" : ""}${change.toLocaleString(
                    "ru-RU"
                  )} шт.`
                : `${change > 0 ? "+" : ""}${change.toLocaleString("ru-RU")} ₽`;
            const formattedPercent =
              percent === 0 ? "0" : `${percent > 0 ? "+" : ""}${percent}`;

            return {
              id: key,
              title,
              value: rawValue,
              change: formattedChange,
              percent: formattedPercent,
              isUp,
              color,
              info,
            };
          });

          // Фильтруем и сортируем данные согласно настройкам сервера (приоритет),
          // иначе согласно локальной конфигурации (fallback)
          let filteredData = [];
          if (
            dashboardSettings &&
            Array.isArray(dashboardSettings.columns) &&
            dashboardSettings.visibility
          ) {
            const orderedIds = dashboardSettings.columns;
            filteredData = orderedIds
              .filter((id) => dashboardSettings.visibility?.[id])
              .map((id) => transformed.find((item) => item.id === id))
              .filter(Boolean);
          } else {
            const visibleWidgets = getVisibleWidgets();
            filteredData = visibleWidgets
              .map((widget) =>
                transformed.find((item) => item.id === widget.id)
              )
              .filter(Boolean);
          }

          setCardData(filteredData);

          // Сохраняем все доступные виджеты для настроек
          setAvailableWidgets(transformed);
          setLoading(false);
        } catch (error) {
          setLoading(false);
        }
      };

      getCardData();
    };

    // Для первого запуска добавляем задержку
    let timer;
    if (isFirstRun.current) {
      isFirstRun.current = false;
      timer = setTimeout(() => {
        makeRequest();
      }, 100);
    } else {
      // Добавляем дебаунсинг для последующих запросов
      debounceTimerRef.current = setTimeout(() => {
        makeRequest();
      }, 300);
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [selectedArticle, startDate, endDate, selectedShop]);

  // Перефильтровываем карточки при изменении widgetConfig (для немедленного отображения изменений настроек)
  useEffect(() => {
    if (availableWidgets.length === 0) return;

    // Фильтруем и сортируем данные согласно настройкам сервера (приоритет),
    // иначе согласно локальной конфигурации (fallback)
    let filteredData = [];
    if (
      serverDashboardSettings &&
      Array.isArray(serverDashboardSettings.columns) &&
      serverDashboardSettings.visibility
    ) {
      const orderedIds = serverDashboardSettings.columns;
      filteredData = orderedIds
        .filter((id) => serverDashboardSettings.visibility?.[id])
        .map((id) => availableWidgets.find((item) => item.id === id))
        .filter(Boolean);
    } else {
      const visibleWidgets = getVisibleWidgets();
      filteredData = visibleWidgets
        .map((widget) => availableWidgets.find((item) => item.id === widget.id))
        .filter(Boolean);
    }

    setCardData(filteredData);
  }, [widgetConfig, availableWidgets, serverDashboardSettings]);

  const handleSaveWidgetConfig = async (newConfig) => {
    // Формируем упорядоченный список и видимость согласно текущему состоянию модалки
    const columns = newConfig.map((w) => w.id);
    const visibility = newConfig.reduce((acc, w) => {
      acc[w.id] = !!w.visible;
      return acc;
    }, {});

    // Обновляем локальную конфигурацию для мгновенного UX
    const updatedConfig = newConfig.map((widget, index) => ({
      ...widget,
      order: index,
    }));
    saveWidgetConfig(updatedConfig);

    // Отправляем на сервер сохранение настроек дашборда
    try {
      let userId = null;
      try {
        const userInfo = localStorage.getItem("userInfo");
        if (userInfo) {
          userId = JSON.parse(userInfo).id;
        }
      } catch (e) {}

      const authToken = localStorage.getItem("authToken");

      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/v1/users/settings/dashboard`,
        {
          columns,
          visibility,
        },
        {
          headers: {
            Authorization: `${authToken}`,
            "Content-Type": "application/json",
          },
          params: {
            ...(userId ? { user_id: userId } : {}),
            ...(selectedShop ? { shop_id: selectedShop } : {}),
          },
        }
      );

      // Обновляем серверные настройки для немедленного отображения изменений
      setServerDashboardSettings({
        columns,
        visibility,
      });

      // Показываем уведомление об успешном сохранении
      showMessage("success", "Настройки виджетов успешно сохранены!");
    } catch (error) {
      // Показываем уведомление об ошибке
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Произошла ошибка при сохранении настроек виджетов";
      showMessage("error", errorMessage);
    }
  };

  // Получаем виджеты для настроек в той же последовательности, что и на дашборде
  const getWidgetsForSettings = () => {
    // Если пришли серверные настройки — используем их порядок и видимость
    if (
      serverDashboardSettings &&
      Array.isArray(serverDashboardSettings.columns) &&
      serverDashboardSettings.visibility
    ) {
      const orderedIds = serverDashboardSettings.columns;
      const visibilityMap = serverDashboardSettings.visibility || {};

      const widgets = orderedIds
        .map((id) => {
          const availableWidget = availableWidgets.find((w) => w.id === id);
          if (!availableWidget) return null;
          return {
            id,
            title: availableWidget.title,
            visible: !!visibilityMap[id],
            order: orderedIds.indexOf(id),
            available: true,
          };
        })
        .filter(Boolean);

      return widgets;
    }

    // Fallback: локальная конфигурация + доступные данные
    const widgets = getAllWidgets()
      .map((configWidget) => {
        const availableWidget = availableWidgets.find(
          (w) => w.id === configWidget.id
        );
        return {
          ...configWidget,
          title: availableWidget ? availableWidget.title : configWidget.title,
          available: !!availableWidget,
        };
      })
      .filter((widget) => widget.available);

    return widgets;
  };

  return (
    <div className="w-full flex flex-col items-center my-6 mx-auto">
      {/* Кнопка настроек виджетов */}
      <div className="w-full max-w-[1368px] flex justify-end mb-4">
        <button
          onClick={() => {
            const widgets = getWidgetsForSettings();
            if (widgets.length > 0) {
              setIsSettingsModalOpen(true);
            } else {
            }
          }}
          className="max-[768px]:w-full max-[768px]:justify-center cursor-pointer flex items-center gap-1 px-4 py-2 bg-white text-[#1F2A44] border border-[#CCD6EA] text-[14px] rounded-lg hover:bg-[#3F6BE8] hover:text-white transition-colors"
        >
          <svg
            width="18"
            height="18"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
              d="M14 21h-4l-.551-2.48a6.991 6.991 0 0 1-1.819-1.05l-2.424.763-2-3.464 1.872-1.718a7.055 7.055 0 0 1 0-2.1L3.206 9.232l2-3.464 2.424.763A6.992 6.992 0 0 1 9.45 5.48L10 3h4l.551 2.48a6.992 6.992 0 0 1 1.819 1.05l2.424-.763 2 3.464-1.872 1.718a7.05 7.05 0 0 1 0 2.1l1.872 1.718-2 3.464-2.424-.763a6.99 6.99 0 0 1-1.819 1.052L14 21z"
            />
            <circle
              cx="12"
              cy="12"
              r="3"
              stroke="currentColor"
              stroke-width="1.5"
            />
          </svg>
          Настройка виджетов
        </button>
      </div>

      {/* Сетка карточек */}
      <div
        className="grid w-full max-w-[1368px]  gap-[24px] 
      grid-cols-[repeat(auto-fit,minmax(300px,1fr))]
      max-[1187px]:grid-cols-3
      max-[1024px]:grid-cols-2
      max-[768px]:grid-cols-2
      max-[647px]:grid-cols-1
      max-sm:gap-[20px]"
      >
        {loading
          ? Array.from({ length: 21 }).map((_, index) => (
              <div key={index} className="max-sm:w-full">
                <div
                  className="flex flex-col p-4 rounded-[16px] bg-white border border-[#E3E8F5] gap-[6px] shadow-[0px_4px_14px_0px_#3F6BE826]
        w-full h-[114px] 
        max-[647px]:h-auto"
                >
                  <Skeleton active paragraph={{ rows: 2 }} title={false} />
                </div>
              </div>
            ))
          : cardData.map((item, index) => (
              <div key={index} className="max-sm:w-full">
                <Card
                  title={item.title}
                  value={item.value}
                  change={item.change}
                  isUp={item.isUp}
                  percent={item.percent}
                  info={item.info}
                  color={item.color}
                />
              </div>
            ))}
      </div>

      {/* Модальное окно настроек виджетов */}
      <WidgetSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        widgets={getWidgetsForSettings()}
        onSave={handleSaveWidgetConfig}
      />
    </div>
  );
};

export default CardList;
