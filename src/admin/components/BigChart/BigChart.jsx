import { useState, useEffect, useContext, useRef, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { ShopContext } from "../../providers/ShopContext.jsx";
import Chart from "react-apexcharts";
import { useViewport } from "../../hooks/use-viewport";
import { useMediaQuery } from "react-responsive";
import axios from "axios";
import MetricSettings from "../MetricSettings/MetricSettings";
import Lottie from "lottie-react";
import animationData from "../../assets/anims/anim170ms.json";

const BigChart = ({
  startDate,
  endDate,
  selectedArticle,
  collapsed = false,
  onToggleCollapse,
  allowMultipleMetrics = false, // Флаг для включения новой логики с множественными метриками
  useIndependentYAxes = false, // Флаг для использования независимых y-осей (для корректного отображения метрик с разными масштабами)
}) => {
  const location = useLocation();

  // Определяем начальное значение в зависимости от режима
  const getInitialChart = () => {
    if (location.pathname.includes("/advertising")) {
      return "Реклама";
    } else if (location.pathname.includes("/rnp")) {
      return "Заказы, шт";
    }
    return "Прибыль";
  };

  // Для нового режима используем массив, для старого - строку
  const [activeCharts, setActiveCharts] = useState(
    allowMultipleMetrics ? [getInitialChart()] : null
  );
  const [activeChart, setActiveChart] = useState(
    allowMultipleMetrics ? null : getInitialChart()
  );
  const [_, width] = useViewport();

  // Используем useMediaQuery для определения breakpoints
  const isUpTo500 = useMediaQuery({ maxWidth: 500 });
  const isUpTo640 = useMediaQuery({ maxWidth: 640 });
  const isUpTo1024 = useMediaQuery({ maxWidth: 1024 });

  const [allChartData, setAllChartData] = useState({}); // Храним все данные метрик
  const [dates, setDates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [noData, setNoData] = useState(false);
  const [userId, setUserId] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState("Месяц");
  // Таймер для дебаунсинга
  const debounceTimerRef = useRef(null);

  const { selectedShop } = useContext(ShopContext);

  // Состояние для настроек метрик (только для страницы РНП)
  const [isMetricSettingsOpen, setIsMetricSettingsOpen] = useState(false);
  const [metricSettings, setMetricSettings] = useState({});

  // Метрики для страницы РНП
  const rnpMetrics = [
    { key: "Заказы, шт", title: "Заказы, шт" },
    { key: "Средняя цена, ₽", title: "Средняя цена, ₽" },
    { key: "Добавления в корзину", title: "Добавления в корзину" },
    { key: "Переходы в карточку", title: "Переходы в карточку" },
    { key: "Расходы на рекламу, ₽", title: "Расходы на рекламу, ₽" },
    { key: "Чистая прибыль, ₽", title: "Чистая прибыль, ₽" },
  ];

  // Загружаем настройки метрик из localStorage
  useEffect(() => {
    if (location.pathname.includes("/rnp")) {
      const storageKey = `rnpChartMetricSettings_${selectedShop || "default"}`;
      const savedSettings = localStorage.getItem(storageKey);
      if (savedSettings) {
        try {
          const parsed = JSON.parse(savedSettings);
          setMetricSettings(parsed);

          // Автоматически устанавливаем все видимые метрики как активные
          const visibleMetrics = Object.keys(parsed).filter(
            (key) => parsed[key]?.visible !== false
          );
          if (visibleMetrics.length > 0) {
            setActiveCharts(visibleMetrics);
          }
        } catch (e) {
          console.error("Ошибка при загрузке настроек метрик:", e);
          // При ошибке используем настройки по умолчанию
          const defaultSettings = {};
          rnpMetrics.forEach((metric) => {
            defaultSettings[metric.key] = {
              visible: true,
              title: metric.title,
            };
          });
          setMetricSettings(defaultSettings);
          // Устанавливаем все метрики как активные по умолчанию
          setActiveCharts(rnpMetrics.map((m) => m.key));
        }
      } else {
        // Настройки по умолчанию - все метрики видимы
        const defaultSettings = {};
        rnpMetrics.forEach((metric) => {
          defaultSettings[metric.key] = { visible: true, title: metric.title };
        });
        setMetricSettings(defaultSettings);
        // Устанавливаем все метрики как активные по умолчанию
        setActiveCharts(rnpMetrics.map((m) => m.key));
      }
    } else if (
      allowMultipleMetrics &&
      !location.pathname.includes("/rnp") &&
      !location.pathname.includes("/advertising")
    ) {
      // Загружаем сохраненные активные метрики для дашборда
      const storageKey = `dashboardChartActiveMetrics_${
        selectedShop || "default"
      }`;
      const savedMetrics = localStorage.getItem(storageKey);
      if (savedMetrics) {
        try {
          const parsed = JSON.parse(savedMetrics);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setActiveCharts(parsed);
          }
        } catch (e) {
          console.error("Ошибка при загрузке активных метрик дашборда:", e);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShop]);

  // Сохраняем настройки метрик в localStorage
  const saveMetricSettings = (settings) => {
    const storageKey = `rnpChartMetricSettings_${selectedShop || "default"}`;
    localStorage.setItem(storageKey, JSON.stringify(settings));
    setMetricSettings(settings);
  };

  // Обработчик изменения настроек метрик
  const handleMetricSettingsChange = ({ settings }) => {
    saveMetricSettings(settings);

    // Автоматически устанавливаем все видимые метрики как активные
    const visibleMetrics = Object.keys(settings).filter(
      (key) => settings[key]?.visible !== false
    );

    if (visibleMetrics.length > 0) {
      // Устанавливаем все видимые метрики как активные
      setActiveCharts(visibleMetrics);
    }
  };

  // Автоматически устанавливаем видимые метрики при загрузке настроек
  useEffect(() => {
    if (
      location.pathname.includes("/rnp") &&
      Object.keys(metricSettings).length > 0
    ) {
      const visibleMetrics = Object.keys(metricSettings).filter(
        (key) => metricSettings[key]?.visible !== false
      );

      if (visibleMetrics.length > 0) {
        // Устанавливаем все видимые метрики как активные
        setActiveCharts(visibleMetrics);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metricSettings]);

  // Сохраняем активные метрики дашборда в localStorage при их изменении
  useEffect(() => {
    if (
      allowMultipleMetrics &&
      activeCharts &&
      activeCharts.length > 0 &&
      !location.pathname.includes("/rnp") &&
      !location.pathname.includes("/advertising")
    ) {
      const storageKey = `dashboardChartActiveMetrics_${
        selectedShop || "default"
      }`;
      try {
        localStorage.setItem(storageKey, JSON.stringify(activeCharts));
      } catch (e) {
        console.error("Ошибка при сохранении активных метрик дашборда:", e);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCharts, selectedShop, allowMultipleMetrics, location.pathname]);

  // Функция для получения userId из localStorage
  const getUserIdFromStorage = () => {
    try {
      const userInfo = localStorage.getItem("userInfo");
      if (userInfo) {
        const userData = JSON.parse(userInfo);
        return userData.id;
      }
    } catch (error) {}
    return null;
  };

  // Функция для получения дат по умолчанию
  const getDefaultDates = () => {
    return {
      startDate: "2025-09-01",
      endDate: "2025-10-06",
    };
  };

  // Используем переданные даты или даты по умолчанию
  const actualStartDate = startDate || getDefaultDates().startDate;
  const actualEndDate = endDate || getDefaultDates().endDate;

  // Маппинг типов графиков на ключи данных
  const chartTypeMapping = {
    Прибыль: "clear_profit",
    Продажи: "total_sales",
    Заказы: "orders_sum",
    Реклама: "advert_sum",
    ДРР: "drr",
    // Метрики для РНП (используют API /periods)
    "Заказы, шт": "orders",
    "Средняя цена, ₽": "avg_price",
    "Добавления в корзину": "to_cart",
    "Переходы в карточку": "opens",
    "Расходы на рекламу, ₽": "advert_sum",
    "Чистая прибыль, ₽": "net_profit",
  };

  // Маппинг единиц измерения для каждого типа графика
  const chartUnitsMapping = {
    Прибыль: "₽",
    Продажи: "₽",
    Заказы: "₽",
    Реклама: "₽",
    ДРР: "%",
    // Метрики для РНП
    "Заказы, шт": "шт",
    "Средняя цена, ₽": "₽",
    "Добавления в корзину": "",
    "Переходы в карточку": "",
    "Расходы на рекламу, ₽": "₽",
    "Чистая прибыль, ₽": "₽",
  };

  // Маппинг названий графиков для каждого типа
  const chartTitleMapping = {
    Прибыль: "Динамика чистой прибыли",
    Продажи: "Динамика продаж",
    Заказы: "Динамика заказов",
    Реклама: "Динамика рекламы",
    ДРР: "Динамика ДРР",
    // Метрики для РНП
    "Заказы, шт": "Динамика заказов",
    "Средняя цена, ₽": "Динамика средней цены",
    "Добавления в корзину": "Динамика добавлений в корзину",
    "Переходы в карточку": "Динамика переходов в карточку",
    "Расходы на рекламу, ₽": "Динамика расходов на рекламу",
    "Чистая прибыль, ₽": "Динамика чистой прибыли",
  };

  // Преобразуем hex цвет в rgba с заданной прозрачностью
  const hexToRgba = (hex, alpha) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Маппинг цветов для каждого типа графика
  const chartColorsMapping = {
    Прибыль: "#3A65E6", // Синий
    Продажи: "#A365E6", // Фиолетовый
    Заказы: "#65CDE6", // Голубой/Cyan
    Реклама: "#FF6384", // Розовый
    ДРР: "#9966FF", // Фиолетовый
    // Метрики для РНП
    "Заказы, шт": "#36A2EB", // Синий
    "Средняя цена, ₽": "#4BC0C0", // Бирюзовый
    "Добавления в корзину": "#FFCE56", // Желтый
    "Переходы в карточку": "#FF6384", // Розовый
    "Расходы на рекламу, ₽": "#9966FF", // Фиолетовый
    "Чистая прибыль, ₽": "#36A2EB", // Синий
  };

  // Функция для переключения метрики (добавление/удаление) - только для нового режима
  const toggleChart = (chartType) => {
    if (!allowMultipleMetrics) return;
    setActiveCharts((prev) => {
      const currentCharts = prev || [];
      if (currentCharts.includes(chartType)) {
        // Если метрика уже активна, удаляем её (но оставляем хотя бы одну)
        if (currentCharts.length > 1) {
          return currentCharts.filter((type) => type !== chartType);
        }
        return currentCharts; // Не удаляем последнюю метрику
      } else {
        // Если метрика не активна, добавляем её
        return [...currentCharts, chartType];
      }
    });
  };

  // Функция для переключения метрики (замена) - для старого режима
  const setActiveChartSingle = (chartType) => {
    if (allowMultipleMetrics) return;
    setActiveChart(chartType);
  };

  // Получаем текущие активные метрики в зависимости от режима
  const getCurrentActiveCharts = () => {
    let charts = [];
    if (allowMultipleMetrics) {
      charts = activeCharts || [];
    } else {
      charts = activeChart ? [activeChart] : [];
    }

    // Для страницы РНП фильтруем метрики на основе настроек
    if (
      location.pathname.includes("/rnp") &&
      Object.keys(metricSettings).length > 0
    ) {
      return charts.filter((chart) => {
        const setting = metricSettings[chart];
        return setting?.visible !== false;
      });
    }

    return charts;
  };

  // Определяем, к какой оси относится метрика (левая или правая) - только при включенном флаге useIndependentYAxes
  const getMetricAxisType = (chartType) => {
    if (!useIndependentYAxes) {
      return "left"; // По умолчанию все на левой оси
    }

    // Метрики, которые должны использовать правую ось (рублевые метрики с большими значениями)
    const rightAxisMetrics = [
      "Расходы на рекламу, ₽",
      "Чистая прибыль, ₽",
      "Реклама", // Для страницы рекламы
    ];

    if (rightAxisMetrics.includes(chartType)) {
      return "right";
    }
    return "left";
  };

  // Определяем индекс y-оси для метрики
  const getYAxisIndex = (chartType) => {
    if (!useIndependentYAxes) {
      return 0; // По умолчанию используем одну ось
    }

    const currentActiveCharts = getCurrentActiveCharts();
    const hasLeftAxisMetrics = currentActiveCharts.some(
      (chart) => getMetricAxisType(chart) === "left"
    );
    const hasRightAxisMetrics = currentActiveCharts.some(
      (chart) => getMetricAxisType(chart) === "right"
    );

    const axisType = getMetricAxisType(chartType);
    const hasBothAxes = hasLeftAxisMetrics && hasRightAxisMetrics;

    if (axisType === "right") {
      // Если есть и левые, и правые метрики, правая ось будет индексом 1
      // Если есть только правые метрики, используем индекс 0 (ось слева)
      return hasBothAxes ? 1 : 0;
    }

    // Левая ось всегда индекс 0
    return 0;
  };

  // Получаем цвет для метрики в зависимости от режима
  const getChartColor = (chartType) => {
    if (allowMultipleMetrics) {
      return chartColorsMapping[chartType];
    } else {
      return "#36A2EB"; // Синий цвет для старого режима
    }
  };

  // Функция для форматирования даты в формат dd.mm.yyyy
  const formatDateToDDMMYYYY = (dateString) => {
    // Проверяем, что dateString является строкой
    if (!dateString || typeof dateString !== "string") {
      return "";
    }

    // Парсим дату в формате YYYY-MM-DD
    const parts = dateString.split("-");
    if (parts.length !== 3) {
      return "";
    }

    const [year, month, day] = parts;

    // Форматируем в dd.mm.yyyy
    return `${day}.${month}.${year}`;
  };

  // Функция для форматирования даты в формат "DD месяц YYYY" (русский формат)
  const formatDateToRussian = (dateString) => {
    // Проверяем, что dateString является строкой
    if (!dateString || typeof dateString !== "string") {
      return "";
    }

    // Парсим дату в формате YYYY-MM-DD
    const parts = dateString.split("-");
    if (parts.length !== 3) {
      return "";
    }

    const [year, month, day] = parts;

    // Массив названий месяцев на русском языке
    const monthNames = [
      "января",
      "февраля",
      "марта",
      "апреля",
      "мая",
      "июня",
      "июля",
      "августа",
      "сентября",
      "октября",
      "ноября",
      "декабря",
    ];

    const monthIndex = parseInt(month, 10) - 1;
    const monthName = monthNames[monthIndex] || "";

    // Форматируем в "DD месяц YYYY"
    return `${day} ${monthName} ${year}`;
  };

  // Функция для форматирования даты в формат "dd MMM" (например, "09 дек")
  const formatDateToDDMMM = (dateString) => {
    // Проверяем, что dateString является строкой
    if (!dateString || typeof dateString !== "string") {
      return "";
    }

    // Парсим дату в формате YYYY-MM-DD
    const parts = dateString.split("-");
    if (parts.length !== 3) {
      return "";
    }

    const [year, month, day] = parts;

    // Массив сокращенных названий месяцев на русском языке
    const monthNamesShort = [
      "янв",
      "фев",
      "мар",
      "апр",
      "май",
      "июн",
      "июл",
      "авг",
      "сен",
      "окт",
      "ноя",
      "дек",
    ];

    const monthIndex = parseInt(month, 10) - 1;
    const monthName = monthNamesShort[monthIndex] || "";

    // Форматируем в "dd MMM"
    return `${day} ${monthName}`;
  };

  // Функция для получения данных с сервера
  const fetchChartData = async () => {
    if (!userId) {
      return;
    }

    if (!actualStartDate || !actualEndDate) {
      return;
    }

    setLoading(true);
    setError(null);
    setNoData(false);

    try {
      const token =
        localStorage.getItem("authToken") || localStorage.getItem("token");

      // Определяем, на какой странице мы находимся
      const isRnpPage = location.pathname.includes("/rnp");
      const isAdvertisingPage = location.pathname.includes("/advertising");

      let data;
      let groupedData = {};

      if (isRnpPage) {
        // Для страницы РНП используем API /v1/rnp/period
        const pageId = "rnp";
        const storageKey = `selectedArticles_${
          selectedShop || "default"
        }_${pageId}`;
        const savedArticlesData = localStorage.getItem(storageKey);
        let articlesFromLocalStorage = [];

        if (savedArticlesData) {
          try {
            const parsed = JSON.parse(savedArticlesData);
            if (Array.isArray(parsed)) {
              articlesFromLocalStorage = parsed;
            } else if (parsed.values) {
              articlesFromLocalStorage = parsed.values || [];
            }
          } catch (e) {}
        }

        const articlesToUse =
          Array.isArray(selectedArticle) && selectedArticle.length > 0
            ? selectedArticle
            : articlesFromLocalStorage.length > 0
            ? articlesFromLocalStorage
            : undefined;

        const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/rnp/period`;
        const params = new URLSearchParams({ user_id: userId });
        if (actualStartDate) params.append("start_date", actualStartDate);
        if (actualEndDate) params.append("end_date", actualEndDate);
        if (selectedShop) params.append("shop_id", selectedShop);
        if (articlesToUse && articlesToUse.length > 0) {
          articlesToUse.forEach((id) => params.append("product_ids", id));
        }

        const response = await axios.get(`${baseUrl}?${params.toString()}`, {
          headers: {
            Authorization: token,
          },
        });

        data = response.data;

        // Исключаем первый элемент массива (это переводы)
        const dataWithoutTranslations =
          Array.isArray(data) && data.length > 0 ? data.slice(1) : [];

        // Обрабатываем структуру данных с объектами {value, ru}
        dataWithoutTranslations.forEach((item) => {
          const dateObj = item.date;
          const date = dateObj?.value || dateObj;

          // Пропускаем элемент "Общий итог"
          if (date === "Общий итог" || !date || typeof date !== "string") {
            return;
          }

          if (!groupedData[date]) {
            groupedData[date] = {
              date: date,
              orders: 0,
              avg_price: 0,
              to_cart: 0,
              opens: 0,
              advert_sum: 0,
              net_profit: 0,
            };
          }

          // Извлекаем значения из объектов {value, ru}
          const getValue = (field) => {
            if (!item[field]) return 0;
            if (
              typeof item[field] === "object" &&
              item[field].value !== undefined
            ) {
              return parseFloat(item[field].value) || 0;
            }
            return parseFloat(item[field]) || 0;
          };

          // Получаем значения для текущей записи
          const newOrders = getValue("orders");
          const newPrice = getValue("avg_price");
          const newToCart = getValue("to_cart");
          const newOpens = getValue("opens");
          const newAdvertSum = getValue("advert_sum");
          const newNetProfit = getValue("net_profit");

          // Суммируем значения для метрик РНП
          groupedData[date].orders += newOrders;
          groupedData[date].to_cart += newToCart;
          groupedData[date].opens += newOpens;
          groupedData[date].advert_sum += newAdvertSum;
          groupedData[date].net_profit += newNetProfit;

          // Для средней цены вычисляем взвешенное среднее по количеству заказов
          const currentOrders = groupedData[date].orders - newOrders; // Количество заказов до добавления текущей записи
          const currentAvg = groupedData[date].avg_price || 0;

          if (groupedData[date].orders > 0 && newOrders > 0) {
            groupedData[date].avg_price =
              Math.round(
                ((currentAvg * currentOrders + newPrice * newOrders) /
                  groupedData[date].orders) *
                  100
              ) / 100;
          } else if (groupedData[date].orders === 0 && newPrice > 0) {
            groupedData[date].avg_price = newPrice;
          }
        });
      } else {
        // Для других страниц используем стандартный API
        const pageId = isAdvertisingPage ? "advertising" : "dashboard";
        const storageKey = `selectedArticles_${
          selectedShop || "default"
        }_${pageId}`;
        const savedArticlesData = localStorage.getItem(storageKey);
        let articlesFromLocalStorage = [];

        if (savedArticlesData) {
          try {
            const parsed = JSON.parse(savedArticlesData);
            if (Array.isArray(parsed)) {
              articlesFromLocalStorage = parsed;
            } else if (parsed.values) {
              articlesFromLocalStorage = parsed.values || [];
            }
          } catch (e) {}
        }

        const articlesToUse =
          Array.isArray(selectedArticle) && selectedArticle.length > 0
            ? selectedArticle
            : articlesFromLocalStorage.length > 0
            ? articlesFromLocalStorage
            : undefined;

        const url = `/api/v1/users/${userId}/wb/daily-reports`;

        const baseParams = {
          user_id: userId,
          start_date: actualStartDate,
          end_date: actualEndDate,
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

        const requestParams = { ...baseParams, ...productParams };

        const response = await axios.get(url, {
          params: requestParams,
          headers: {
            Authorization: token,
          },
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
        });

        data = response.data;

        // Проверяем, если сервер вернул "No data"
        if (data && typeof data === "object" && data.chart === "No data") {
          setNoData(true);
          setAllChartData({});
          setDates([]);
          return;
        }

        // Группируем данные по дате и суммируем значения
        data.forEach((item) => {
          const date = item.report_date;
          if (!groupedData[date]) {
            groupedData[date] = {
              date: date,
              clear_profit: 0,
              total_sales: 0,
              orders_sum: 0,
              advert_sum: 0,
              drr: 0,
            };
          }

          // Суммируем значения для каждого типа
          Object.keys(chartTypeMapping).forEach((chartType) => {
            const key = chartTypeMapping[chartType];
            // Пропускаем метрики РНП для других страниц
            if (
              [
                "orders",
                "avg_price",
                "to_cart",
                "opens",
                "net_profit",
              ].includes(key)
            ) {
              return;
            }
            // Пропускаем "Расходы на рекламу, ₽" для не-РНП страниц, так как это дубликат "Реклама" (advert_sum)
            if (chartType === "Расходы на рекламу, ₽" && !isRnpPage) {
              return;
            }
            const value = parseFloat(item[key]) || 0;
            // Для drr не округляем при суммировании, просто суммируем и ограничиваем до 2 знаков после запятой
            if (key === "drr") {
              const sum = groupedData[date][key] + value;
              groupedData[date][key] = parseFloat(sum.toFixed(1));
            } else {
              groupedData[date][key] =
                Math.round((groupedData[date][key] + value) * 100) / 100;
            }
          });
        });
      }

      // Проверяем наличие данных
      if (!data || (Array.isArray(data) && data.length === 0)) {
        setNoData(true);
        setAllChartData({});
        setDates([]);
        return;
      }

      // Сбрасываем флаг отсутствия данных
      setNoData(false);

      // Сортируем данные по дате
      const sortedData = Object.values(groupedData).sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      );

      // Извлекаем даты и значения для всех типов графиков
      // Фильтруем данные, чтобы убедиться, что все даты являются строками
      const validData = sortedData.filter(
        (item) => item.date && typeof item.date === "string"
      );
      const dates = validData.map((item) => String(item.date));

      // Сохраняем данные для всех метрик
      const chartDataMap = {};
      Object.keys(chartTypeMapping).forEach((chartType) => {
        chartDataMap[chartType] = validData.map(
          (item) => item[chartTypeMapping[chartType]]
        );
      });

      setDates(dates);
      setAllChartData(chartDataMap);
    } catch (err) {
      setError(`Ошибка загрузки данных: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Получаем userId из localStorage при монтировании компонента
  useEffect(() => {
    const storedUserId = getUserIdFromStorage();
    if (storedUserId) {
      setUserId(storedUserId);
    }
  }, []);

  // Загружаем данные при изменении параметров или типа графика
  useEffect(() => {
    if (!userId) {
      return;
    }

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Добавляем дебаунсинг для запросов
    debounceTimerRef.current = setTimeout(() => {
      fetchChartData();
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [userId, actualStartDate, actualEndDate, selectedShop, selectedArticle]);

  // Определяем шаг для отображения меток
  const labelStep = useMemo(() => {
    if (dates.length > 90) return 4;
    if (dates.length > 50) return 2;
    return 1;
  }, [dates.length]);

  // Refs для вычисления динамической высоты (объявляем до использования)
  const containerRef = useRef(null);
  const headerRef = useRef(null);
  const screenWidth = width || 640; // Fallback для мобильных устройств
  const [chartHeight, setChartHeight] = useState(440); // Начальное значение, будет пересчитано

  // Вычисляем динамическую высоту графика на основе доступного пространства
  useEffect(() => {
    if (collapsed || !containerRef.current || !headerRef.current) {
      return;
    }

    const updateChartHeight = () => {
      const containerRect = containerRef.current.getBoundingClientRect();
      const headerRect = headerRef.current.getBoundingClientRect();
      const availableHeight = containerRect.height - headerRect.height;

      // Минимальная высота для графика в зависимости от ширины экрана
      let minHeight;
      if (isUpTo500) {
        minHeight = 460;
      } else if (isUpTo640) {
        minHeight = 500;
      } else if (isUpTo1024) {
        minHeight = 540;
      } else {
        minHeight = 540;
      }

      const calculatedHeight = Math.max(minHeight, availableHeight);

      setChartHeight(calculatedHeight);
    };

    // Вызываем сразу и при изменении размеров
    updateChartHeight();

    const resizeObserver = new ResizeObserver(updateChartHeight);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    if (headerRef.current) {
      resizeObserver.observe(headerRef.current);
    }

    // Также слушаем resize окна
    window.addEventListener("resize", updateChartHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateChartHeight);
    };
  }, [collapsed, screenWidth, isUpTo500, isUpTo640, isUpTo1024]);

  // Создаем ключ для принудительного перерисовки графика при изменении метрик
  const chartKey = useMemo(() => {
    const activeChartsStr = allowMultipleMetrics
      ? (activeCharts || []).sort().join(",")
      : activeChart || "";
    // Добавляем isMetricSettingsOpen в ключ, чтобы график перерисовывался при открытии/закрытии модального окна
    return `${activeChartsStr}-${dates.length}-${actualStartDate}-${actualEndDate}-${isMetricSettingsOpen}`;
  }, [
    activeChart,
    activeCharts,
    allowMultipleMetrics,
    dates.length,
    actualStartDate,
    actualEndDate,
    isMetricSettingsOpen,
  ]);

  // Функция для принудительного показа меток через DOM
  const forceShowLabels = useRef(() => {
    try {
      const labelElements = document.querySelectorAll(
        ".apexcharts-xaxis-label"
      );
      labelElements.forEach((el) => {
        if (el && el.textContent && el.textContent.trim() !== "") {
          el.style.display = "";
          el.style.visibility = "visible";
          el.style.opacity = "1";
        }
      });
    } catch (e) {
      // Игнорируем ошибки
    }
  });

  // Принудительно показываем метки при изменении активных графиков
  useEffect(() => {
    if (dates.length === 0) return;

    const timers = [
      setTimeout(() => forceShowLabels.current(), 100),
      setTimeout(() => forceShowLabels.current(), 300),
      setTimeout(() => forceShowLabels.current(), 500),
    ];

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [activeChart, activeCharts, dates.length, chartKey]);

  // Принудительно обновляем размеры графика после загрузки данных и установки активных метрик
  useEffect(() => {
    if (dates.length === 0 || loading) return;

    // Принудительно обновляем размеры графика через небольшой таймаут
    const timer = setTimeout(() => {
      const chartElement = document.querySelector(".apexcharts-canvas");
      if (chartElement) {
        const chartContext = window.ApexCharts?.exec(
          chartElement?.closest(".apexcharts-container")?.querySelector("div")
            ?.id
        );
        if (chartContext && chartContext.updateOptions) {
          chartContext.updateOptions(
            {
              chart: { height: chartHeight },
            },
            false,
            false
          );
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [dates.length, activeCharts, activeChart, chartKey, loading, chartHeight]);

  // Вычисляем нижний padding в зависимости от количества дат и размера экрана
  // Оптимизируем отступы: для повернутых меток нужен достаточный отступ, чтобы даты не перекрывали график
  // Для малого количества дней (<=7) используем оптимальный padding - достаточно места для дат, но без лишнего пустого пространства
  const gridBottomPadding =
    dates.length <= 7
      ? screenWidth <= 640
        ? 22
        : 20
      : screenWidth <= 640
      ? dates.length <= 50
        ? 50
        : dates.length <= 90
        ? 45
        : 40
      : dates.length <= 50
      ? 45
      : dates.length <= 90
      ? 40
      : 35;

  // Вычисляем левый padding для предотвращения обрезания первой метки при повороте
  const gridLeftPadding =
    dates.length <= 7 ? (screenWidth <= 640 ? 40 : 35) : 20;

  const options = useMemo(() => {
    return {
      chart: {
        height: chartHeight,
        toolbar: {
          show: false,
        },
        zoom: {
          enabled: false,
        },
        offsetY: 0,
        offsetX: 0,
        parentHeightOffset: 0,
        // Убираем автоматические отступы, чтобы график занимал все пространство
        sparkline: {
          enabled: false,
        },
        events: {
          updated: function (chartContext, config) {
            // Принудительно обновляем размеры графика сразу, без задержки
            if (chartContext) {
              // Используем текущее значение chartHeight из замыкания
              if (chartContext.updateOptions) {
                chartContext.updateOptions(
                  {
                    chart: { height: chartHeight },
                  },
                  false,
                  false
                );
              }
            }
            // Принудительно показываем метки после обновления графика
            setTimeout(() => forceShowLabels.current(), 100);
            setTimeout(() => forceShowLabels.current(), 300);
          },
          mounted: function (chartContext, config) {
            // Принудительно обновляем размеры графика при монтировании сразу
            if (chartContext) {
              // Используем текущее значение chartHeight из замыкания
              if (chartContext.updateOptions) {
                chartContext.updateOptions(
                  {
                    chart: { height: chartHeight },
                  },
                  false,
                  false
                );
              }
            }
            // Принудительно показываем метки после монтирования графика
            setTimeout(() => forceShowLabels.current(), 100);
            setTimeout(() => forceShowLabels.current(), 300);
          },
        },
      },
      tooltip: {
        custom: function ({ series, seriesIndex, dataPointIndex, w }) {
          // Получаем дату из массива dates по индексу точки
          const date = dates[dataPointIndex];
          const formattedDate = formatDateToRussian(date) || ""; // Форматируем дату в русский формат

          const currentActiveCharts = getCurrentActiveCharts();

          // Создаем строки для всех активных метрик
          const metricRows = currentActiveCharts
            .map((chartType, index) => {
              const value = series[index][dataPointIndex];
              const unit = chartUnitsMapping[chartType];
              const color = allowMultipleMetrics
                ? chartColorsMapping[chartType]
                : "#36A2EB"; // Синий цвет для старого режима

              // Форматируем значение: для ДРР - максимум 2 знака после запятой без округления, для остальных - округляем в меньшую сторону и разделяем тысячи пробелами
              let displayValue;
              if (chartType === "ДРР") {
                // Для ДРР: ограничиваем до 2 знаков после запятой, но не округляем
                const numValue = parseFloat(value) || 0;
                const fixedValue = numValue.toFixed(2);
                // Убираем лишние нули в конце, но оставляем максимум 2 знака
                displayValue = parseFloat(fixedValue).toString();
              } else {
                const roundedValue = Math.floor(value);
                displayValue = roundedValue
                  .toString()
                  .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
              }

              // Создаем эффект гало для кружочка
              const haloColor = hexToRgba(color, 0.24);

              return `
            <div style="display: flex; align-items: center; gap: 6px; margin-top: ${
              index > 0 ? "4px" : "0"
            };">
              <div style="
                position: relative;
                width: 12px;
                height: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  position: absolute;
                  width: 12px;
                  height: 12px;
                  background: ${haloColor};
                  border-radius: 50%;
                "></div>
                <div style="
                  position: absolute;
                  width: 6px;
                  height: 6px;
                  background: ${color};
                  border-radius: 50%;
                "></div>
              </div>
              <span style="color: #E0E0E0;">${chartType}: ${displayValue} ${unit}</span>
            </div>
          `;
            })
            .join("");

          return `
          <div style="
            background: #293452;
            padding: 22px;
            font-size: 12px;
            color: #ffffff;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            border-radius: 8px;
          ">
            <div style="margin-bottom: 4px; font-weight: 500; color: #FFFFFF;">${formattedDate}</div>
            ${metricRows}
          </div>
        `;
        },
      },
      stroke: {
        curve: "smooth",
        width: 2,
        colors: getCurrentActiveCharts().map((chartType) =>
          getChartColor(chartType)
        ),
      },
      markers: {
        size: 3,
        colors: getCurrentActiveCharts().map(() => "transparent"),
        strokeColors: getCurrentActiveCharts().map((chartType) =>
          getChartColor(chartType)
        ),
        strokeWidth: 3,
        hover: {
          size: 4,
        },
      },
      xaxis: {
        categories: dates,
        tooltip: {
          enabled: false,
        },
        labels: {
          rotate: -45,
          rotateAlways: true, // Всегда поворачивать метки
          hideOverlappingLabels: false, // Отключаем автоматическое скрытие меток
          show: true, // Явно включаем отображение меток
          showDuplicates: true, // Показывать дубликаты
          offsetY: dates.length <= 7 ? -5 : 0, // Для малого количества дней минимально уменьшаем вертикальное смещение, чтобы даты были ниже графика
          offsetX: 0, // Явно устанавливаем горизонтальное смещение
          style: {
            colors: "#6C7A99",
            fontSize: "12px",
          },
          formatter: function (value, timestamp, opts) {
            // Если value является числом (индекс), получаем дату из массива dates
            let dateValue = value;
            const originalValue = value;
            if (typeof value === "number" && dates && dates.length > value) {
              dateValue = dates[value];
            }

            // Проверяем, что dateValue является строкой
            if (!dateValue || typeof dateValue !== "string") {
              return "";
            }

            // Находим индекс даты в массиве dates по значению dateValue
            const index = dates.findIndex((date) => date === dateValue);

            let result = "";

            // Если для малого количества дней (<= 7), показываем все даты
            if (dates.length <= 7) {
              result = formatDateToDDMMM(dateValue);
            }
            // Всегда показываем первую и последнюю дату
            else if (index === 0 || index === dates.length - 1) {
              result = formatDateToDDMMM(dateValue);
            }
            // Показываем метку только если индекс кратен labelStep
            else if (index !== -1 && index % labelStep === 0) {
              result = formatDateToDDMMM(dateValue);
            }
            // Возвращаем пустую строку для меток, которые не должны отображаться
            else {
              result = "";
            }

            return result;
          },
        },
        axisTicks: {
          show: false,
        },
        axisBorder: {
          show: false,
        },
        floating: false,
        position: "bottom",
      },
      yaxis: (() => {
        const currentActiveCharts = getCurrentActiveCharts();
        const isDrrActive = currentActiveCharts.includes("ДРР");

        // Если включен режим независимых осей, создаем массив с несколькими осями
        if (useIndependentYAxes) {
          const hasRightAxisMetrics = currentActiveCharts.some(
            (chart) => getMetricAxisType(chart) === "right"
          );
          const hasLeftAxisMetrics = currentActiveCharts.some(
            (chart) => getMetricAxisType(chart) === "left"
          );

          const yaxisConfig = [];
          const hasBothAxes = hasLeftAxisMetrics && hasRightAxisMetrics;

          // Левая ось (индекс 0) - всегда создаем, если есть левые метрики или только правые
          if (
            hasLeftAxisMetrics ||
            (!hasLeftAxisMetrics && hasRightAxisMetrics)
          ) {
            yaxisConfig.push({
              axisBorder: {
                show: true,
                color: "#E3E8F5",
                width: 1,
                offsetX: 0,
                offsetY: 0,
              },
              axisTicks: {
                show: true,
                borderType: "solid",
                color: "#E3E8F5",
                width: 4,
                offsetX: 0,
                offsetY: 0,
              },
              labels: {
                formatter: function (value) {
                  // Если есть только правые метрики, используем форматирование правых метрик
                  if (!hasLeftAxisMetrics && hasRightAxisMetrics) {
                    const rounded = Math.round(value * 100) / 100;
                    const parts = rounded.toString().split(".");
                    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
                    // Для метрик РНП добавляем суффикс " P", для других (например, "Реклама") - без суффикса
                    const isRnpPage = location.pathname.includes("/rnp");
                    return parts.join(".") + (isRnpPage ? " P" : "");
                  }

                  // Для левых метрик
                  const currentActiveCharts = getCurrentActiveCharts();
                  const isDrrActive = currentActiveCharts.includes("ДРР");

                  if (isDrrActive) {
                    // Для ДРР: ограничиваем до 2 знаков после запятой, но не округляем
                    const numValue = parseFloat(value) || 0;
                    const fixedValue = numValue.toFixed(2);
                    // Убираем лишние нули в конце, но оставляем максимум 2 знака
                    return parseFloat(fixedValue).toString();
                  } else {
                    // Для остальных: округляем до 2 знаков после запятой и форматируем
                    const rounded = Math.round(value * 100) / 100;
                    const parts = rounded.toString().split(".");
                    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
                    return parts.join(".");
                  }
                },
                style: {
                  colors: "#6C7A99",
                  fontSize: "12px",
                },
              },
              opposite: false,
            });
          }

          // Правая ось (индекс 1) - создаем только если есть и левые, и правые метрики
          if (hasBothAxes && hasRightAxisMetrics) {
            yaxisConfig.push({
              axisBorder: {
                show: true,
                color: "#E3E8F5",
                width: 1,
                offsetX: -10, // Смещаем ось ближе к графику
                offsetY: 0,
              },
              axisTicks: {
                show: true,
                borderType: "solid",
                color: "#E3E8F5",
                width: 4,
                offsetX: -10, // Смещаем тики ближе к графику
                offsetY: 0,
              },
              labels: {
                formatter: function (value) {
                  const rounded = Math.round(value * 100) / 100;
                  const parts = rounded.toString().split(".");
                  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
                  // Для метрик РНП добавляем суффикс " P", для других (например, "Реклама") - без суффикса
                  const isRnpPage = location.pathname.includes("/rnp");
                  return parts.join(".") + (isRnpPage ? " P" : "");
                },
                style: {
                  colors: "#6C7A99",
                  fontSize: "12px",
                },
                offsetX: -5, // Смещаем метки ближе к графику
              },
              opposite: true,
            });
          }

          // Если нет активных метрик, возвращаем одну ось по умолчанию
          return yaxisConfig.length > 0
            ? yaxisConfig
            : [
                {
                  axisBorder: {
                    show: true,
                    color: "#E3E8F5",
                    width: 1,
                    offsetX: 0,
                    offsetY: 0,
                  },
                  axisTicks: {
                    show: true,
                    borderType: "solid",
                    color: "#E3E8F5",
                    width: 4,
                    offsetX: 0,
                    offsetY: 0,
                  },
                  labels: {
                    formatter: function (value) {
                      const rounded = Math.round(value * 100) / 100;
                      const parts = rounded.toString().split(".");
                      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
                      return parts.join(".");
                    },
                    style: {
                      colors: "#6C7A99",
                      fontSize: "12px",
                    },
                  },
                },
              ];
        }

        // Для обычного режима используем одну ось
        return {
          axisBorder: {
            show: true,
            color: "#E3E8F5",
            width: 1,
            offsetX: 0,
            offsetY: 0,
          },
          axisTicks: {
            show: true,
            borderType: "solid",
            color: "#E3E8F5",
            width: 4,
            offsetX: 0,
            offsetY: 0,
          },
          labels: {
            formatter: function (value) {
              if (isDrrActive) {
                // Для ДРР: ограничиваем до 2 знаков после запятой, но не округляем
                const numValue = parseFloat(value) || 0;
                const fixedValue = numValue.toFixed(2);
                // Убираем лишние нули в конце, но оставляем максимум 2 знака
                return parseFloat(fixedValue).toString();
              } else {
                // Для остальных: округляем до 2 знаков после запятой и форматируем только целую часть
                const rounded = Math.round(value * 100) / 100;
                const parts = rounded.toString().split(".");
                parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                return parts.join(".");
              }
            },
            style: {
              colors: "#6C7A99",
              fontSize: "12px",
            },
          },
        };
      })(),
      grid: {
        borderColor: "#E3E8F5",
        padding: {
          top: dates.length <= 7 ? 5 : 10, // Для малого количества дней уменьшаем верхний отступ
          right: 10, // Минимальный отступ справа
          left: gridLeftPadding, // Динамический отступ слева для предотвращения обрезания первой метки
          bottom: gridBottomPadding, // Оптимизированный padding для меток (минимальный для малого количества дней)
        },
        xaxis: {
          lines: {
            show: false,
          },
        },
        yaxis: {
          lines: {
            show: true,
          },
        },
      },
      legend: {
        show: false,
        position: "bottom",
        floating: false,
      },
      colors: getCurrentActiveCharts().map((chartType) =>
        getChartColor(chartType)
      ),
      responsive: [
        {
          breakpoint: 640,
          options: {
            chart: {
              height: chartHeight,
            },
            xaxis: {
              categories: dates, // Явно указываем categories для мобильной версии
              tooltip: {
                enabled: false,
              },
              labels: {
                rotate: -45,
                rotateAlways: true, // Всегда поворачивать метки
                hideOverlappingLabels: false, // Отключаем автоматическое скрытие меток
                show: true, // Явно включаем отображение меток
                showDuplicates: true, // Показывать дубликаты
                offsetY: dates.length <= 7 ? -5 : 0, // Для малого количества дней минимально уменьшаем вертикальное смещение, чтобы даты были ниже графика
                offsetX: 0, // Явно устанавливаем горизонтальное смещение
                style: {
                  colors: "#6C7A99",
                  fontSize: "11px", // Увеличиваем размер шрифта для лучшей читаемости на мобильных
                },
                formatter: function (value, timestamp, opts) {
                  // Если value является числом (индекс), получаем дату из массива dates
                  let dateValue = value;
                  const originalValue = value;
                  if (
                    typeof value === "number" &&
                    dates &&
                    dates.length > value
                  ) {
                    dateValue = dates[value];
                  }

                  // Проверяем, что dateValue является строкой
                  if (!dateValue || typeof dateValue !== "string") {
                    return "";
                  }

                  // Находим индекс даты в массиве dates по значению dateValue
                  const index = dates.findIndex((date) => date === dateValue);

                  let result = "";

                  // Если для малого количества дней (<= 7), показываем все даты
                  if (dates.length <= 7) {
                    result = formatDateToDDMMM(dateValue);
                  }
                  // Всегда показываем первую и последнюю дату
                  else if (index === 0 || index === dates.length - 1) {
                    result = formatDateToDDMMM(dateValue);
                  }
                  // Показываем метку только если индекс кратен labelStep
                  else if (index !== -1 && index % labelStep === 0) {
                    result = formatDateToDDMMM(dateValue);
                  }
                  // Возвращаем пустую строку для меток, которые не должны отображаться
                  else {
                    result = "";
                  }

                  return result;
                },
              },
              axisBorder: {
                show: false,
              },
              floating: false,
              position: "bottom",
            },
            yaxis: (() => {
              if (useIndependentYAxes) {
                const currentActiveCharts = getCurrentActiveCharts();
                const hasRightAxisMetrics = currentActiveCharts.some(
                  (chart) => getMetricAxisType(chart) === "right"
                );
                const hasLeftAxisMetrics = currentActiveCharts.some(
                  (chart) => getMetricAxisType(chart) === "left"
                );

                const yaxisConfig = [];
                const hasBothAxes = hasLeftAxisMetrics && hasRightAxisMetrics;

                // Левая ось - всегда создаем, если есть левые метрики или только правые
                if (
                  hasLeftAxisMetrics ||
                  (!hasLeftAxisMetrics && hasRightAxisMetrics)
                ) {
                  yaxisConfig.push({
                    labels: {
                      style: {
                        fontSize: "11px",
                      },
                    },
                  });
                }

                // Правая ось - создаем только если есть и левые, и правые метрики
                if (hasBothAxes && hasRightAxisMetrics) {
                  yaxisConfig.push({
                    labels: {
                      style: {
                        fontSize: "11px",
                      },
                      offsetX: -5, // Смещаем метки ближе к графику
                    },
                    axisBorder: {
                      offsetX: -10, // Смещаем ось ближе к графику
                    },
                    axisTicks: {
                      offsetX: -10, // Смещаем тики ближе к графику
                    },
                    opposite: true,
                  });
                }

                return yaxisConfig.length > 0
                  ? yaxisConfig
                  : [
                      {
                        labels: {
                          style: {
                            fontSize: "11px",
                          },
                        },
                      },
                    ];
              }

              return {
                labels: {
                  style: {
                    fontSize: "11px",
                  },
                },
              };
            })(),
            grid: {
              padding: {
                top: dates.length <= 7 ? 5 : 10, // Для малого количества дней уменьшаем верхний отступ
                right: 10, // Минимальный отступ справа
                left: gridLeftPadding, // Используем динамический отступ слева для предотвращения обрезания первой метки
                bottom: gridBottomPadding, // Оптимизированный padding для меток (минимальный для малого количества дней)
              },
            },
          },
        },
      ],
    };
  }, [
    chartHeight,
    dates,
    labelStep,
    gridBottomPadding,
    gridLeftPadding,
    screenWidth,
    activeCharts,
    activeChart,
    allowMultipleMetrics,
    metricSettings,
    location.pathname,
    useIndependentYAxes,
  ]);

  const series = getCurrentActiveCharts().map((chartType) => ({
    name: chartType,
    data: allChartData[chartType] || [],
    ...(useIndependentYAxes && { yAxisIndex: getYAxisIndex(chartType) }),
  }));

  // max-w-[1020px] max-lg:max-w-[672px] max-sm:max-w-[350px] max-h-[554px] max-lg:max-h-[404px] max-sm:max-h-[418px]
  return (
    <div
      ref={containerRef}
      className={`bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] min-w-0 overflow-hidden relative flex flex-col ${
        collapsed
          ? "h-auto"
          : "min-[1920px]:h-[554px] max-[1920px]:h-[554px] max-lg:max-h-[404px] max-sm:max-h-[500px]"
      }`}
    >
      <div
        ref={headerRef}
        className={`flex justify-between px-8 items-center max-sm:gap-y-[14px] max-sm:justify-between w-full shrink-0 ${
          collapsed
            ? "py-8 max-sm:justify-between items-start"
            : "pt-8 max-sm:pt-[12px] max-sm:justify-between"
        } ${collapsed ? "" : "pb-0"} max-[500px]:flex-col`}
      >
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-[18px]">
            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="py-1 transition-colors cursor-pointer flex items-center justify-center"
                title={collapsed ? "Развернуть графики" : "Свернуть графики"}
              >
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 32 32"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`transition-transform ${
                    collapsed ? "rotate-180" : ""
                  }`}
                >
                  <circle cx="16" cy="16" r="16" fill="#293452" />
                  <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M20.4968 18.1219C20.6677 17.951 20.6677 17.674 20.4968 17.5031L16.1218 13.1282C15.951 12.9573 15.674 12.9573 15.5032 13.1282L11.1281 17.5031C10.9573 17.674 10.9573 17.951 11.1281 18.1219C11.299 18.2927 11.576 18.2927 11.7469 18.1219L15.8125 14.0562L19.8782 18.1219C20.049 18.2927 20.326 18.2927 20.4968 18.1219Z"
                    fill="white"
                  />
                </svg>
              </button>
            )}
            <span className="text-[#1F2A44] text-[20px] font-medium leading-[20.3px]">
              {allowMultipleMetrics
                ? getCurrentActiveCharts().length === 1
                  ? chartTitleMapping[getCurrentActiveCharts()[0]]
                  : "Динамика метрик"
                : chartTitleMapping[activeChart]}
            </span>
          </div>
          <div>
            {!collapsed &&
              !location.pathname.includes("/advertising") &&
              !location.pathname.includes("/rnp") && (
                <div className="flex gap-[20px] max-sm:gap-[12px] items-center">
                  {/* Toggle для Прибыль */}
                  <div className="flex items-center gap-[10px]">
                    <div
                      className="relative flex items-center justify-center"
                      style={{
                        width: "18px",
                        height: "18px",
                      }}
                    >
                      <div
                        className="absolute rounded-full"
                        style={{
                          width: "18px",
                          height: "18px",
                          backgroundColor: hexToRgba(
                            chartColorsMapping["Прибыль"],
                            0.24
                          ),
                        }}
                      />
                      <div
                        className="absolute rounded-full"
                        style={{
                          width: "12px",
                          height: "12px",
                          backgroundColor: chartColorsMapping["Прибыль"],
                        }}
                      />
                    </div>
                    <span className="text-[16px] text-[#1F2A44] font-light">
                      Прибыль
                    </span>
                    <button
                      onClick={() =>
                        allowMultipleMetrics
                          ? toggleChart("Прибыль")
                          : setActiveChartSingle("Прибыль")
                      }
                      className={`relative w-[28px] h-[16px] rounded-full transition-all duration-300 ease-out ${
                        getCurrentActiveCharts().includes("Прибыль")
                          ? "bg-[#3F6BE8]"
                          : "bg-[#F5F9FE]"
                      } cursor-pointer`}
                    >
                      <div
                        className={`absolute top-[2px] w-[12px] h-[12px] rounded-full transition-all duration-300 ease-out ${
                          getCurrentActiveCharts().includes("Прибыль")
                            ? "translate-x-[14px] bg-white"
                            : "translate-x-[2px] bg-[#6C7A99]"
                        }`}
                      />
                    </button>
                  </div>
                  {/* Toggle для Продажи */}
                  <div className="flex items-center gap-[10px]">
                    <div
                      className="relative flex items-center justify-center"
                      style={{
                        width: "18px",
                        height: "18px",
                      }}
                    >
                      <div
                        className="absolute rounded-full"
                        style={{
                          width: "18px",
                          height: "18px",
                          backgroundColor: hexToRgba(
                            chartColorsMapping["Продажи"],
                            0.24
                          ),
                        }}
                      />
                      <div
                        className="absolute rounded-full"
                        style={{
                          width: "12px",
                          height: "12px",
                          backgroundColor: chartColorsMapping["Продажи"],
                        }}
                      />
                    </div>
                    <span className="text-[16px] text-[#1F2A44] font-light">
                      Продажи
                    </span>
                    <button
                      onClick={() =>
                        allowMultipleMetrics
                          ? toggleChart("Продажи")
                          : setActiveChartSingle("Продажи")
                      }
                      className={`relative w-[28px] h-[16px] rounded-full transition-all duration-300 ease-out ${
                        getCurrentActiveCharts().includes("Продажи")
                          ? "bg-[#3F6BE8]"
                          : "bg-[#F5F9FE]"
                      } cursor-pointer`}
                    >
                      <div
                        className={`absolute top-[2px] w-[12px] h-[12px] rounded-full transition-all duration-300 ease-out ${
                          getCurrentActiveCharts().includes("Продажи")
                            ? "translate-x-[14px] bg-white"
                            : "translate-x-[2px] bg-[#6C7A99]"
                        }`}
                      />
                    </button>
                  </div>
                  {/* Toggle для Заказы */}
                  <div className="flex items-center gap-[10px]">
                    <div
                      className="relative flex items-center justify-center"
                      style={{
                        width: "18px",
                        height: "18px",
                      }}
                    >
                      <div
                        className="absolute rounded-full"
                        style={{
                          width: "18px",
                          height: "18px",
                          backgroundColor: hexToRgba(
                            chartColorsMapping["Заказы"],
                            0.24
                          ),
                        }}
                      />
                      <div
                        className="absolute rounded-full"
                        style={{
                          width: "12px",
                          height: "12px",
                          backgroundColor: chartColorsMapping["Заказы"],
                        }}
                      />
                    </div>
                    <span className="text-[16px] text-[#1F2A44] font-light">
                      Заказы
                    </span>
                    <button
                      onClick={() =>
                        allowMultipleMetrics
                          ? toggleChart("Заказы")
                          : setActiveChartSingle("Заказы")
                      }
                      className={`relative w-[28px] h-[16px] rounded-full transition-all duration-300 ease-out ${
                        getCurrentActiveCharts().includes("Заказы")
                          ? "bg-[#3F6BE8]"
                          : "bg-[#F5F9FE]"
                      } cursor-pointer`}
                    >
                      <div
                        className={`absolute top-[2px] w-[12px] h-[12px] rounded-full transition-all duration-300 ease-out ${
                          getCurrentActiveCharts().includes("Заказы")
                            ? "translate-x-[14px] bg-white"
                            : "translate-x-[2px] bg-[#6C7A99]"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
            {!collapsed && location.pathname.includes("/rnp") && (
              <div className="max-[500px]:w-full flex gap-[12px] max-sm:gap-[7px] flex-wrap items-center">
                <button
                  onClick={() => setIsMetricSettingsOpen(true)}
                  className="max-[500px]:w-full px-3 py-[6px] h-[36px] flex justify-center items-center text-[12px] bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8] hover:bg-[#3F6BE8] hover:text-white rounded-[8px] border cursor-pointer"
                  title="Настройка метрик"
                >
                  Настройка метрик
                </button>
              </div>
            )}
            {!collapsed && location.pathname.includes("/advertising") && (
              <div className="flex gap-[12px] max-sm:gap-[7px] max-[500px]:w-full">
                <button
                  onClick={() =>
                    allowMultipleMetrics
                      ? toggleChart("Реклама")
                      : setActiveChartSingle("Реклама")
                  }
                  className={`px-3 py-[6px] h-[36px] flex justify-center items-center w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                    getCurrentActiveCharts().includes("Реклама")
                      ? "bg-[#3F6BE8] text-[#FFFFFF] border-[#3F6BE8]"
                      : "bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8]"
                  } rounded-[8px] border  cursor-pointer`}
                >
                  Реклама
                </button>
                <button
                  onClick={() =>
                    allowMultipleMetrics
                      ? toggleChart("ДРР")
                      : setActiveChartSingle("ДРР")
                  }
                  className={`px-3 py-[6px] h-[36px] flex justify-center items-center w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                    getCurrentActiveCharts().includes("ДРР")
                      ? "bg-[#3F6BE8] text-[#FFFFFF] border-[#3F6BE8]"
                      : "bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8]"
                  } rounded-[8px] border  cursor-pointer`}
                >
                  ДРР
                </button>
              </div>
            )}
          </div>
          {!collapsed && (
            <div className="flex bg-[#f5f9fe] rounded-[6px] overflow-hidden opacity-40 pointer-events-none">
              <div
                onClick={() => setSelectedPeriod("Месяц")}
                className={`transition-all duration-300 px-4 h-[32px] flex items-center justify-center text-[14px] font-light flex-1 text-center cursor-pointer ${
                  selectedPeriod === "Месяц"
                    ? "bg-[#293452] text-white rounded-[6px]"
                    : "bg-[#f5f9fe] text-[#293452]"
                }`}
              >
                Месяц
              </div>
              <div
                onClick={() => setSelectedPeriod("Неделя")}
                className={`transition-all duration-300 px-4 h-[32px] flex items-center justify-center text-[14px] font-light flex-1 text-center cursor-pointer ${
                  selectedPeriod === "Неделя"
                    ? "bg-[#293452] text-white rounded-[6px]"
                    : "bg-[#f5f9fe] text-[#293452]"
                }`}
              >
                Неделя
              </div>
              <div
                onClick={() => setSelectedPeriod("Год")}
                className={`transition-all duration-300 px-4 h-[32px] flex items-center justify-center text-[14px] font-light flex-1 text-center cursor-pointer ${
                  selectedPeriod === "Год"
                    ? "bg-[#293452] text-white rounded-[6px]"
                    : "bg-[#f5f9fe] text-[#293452]"
                }`}
              >
                Год
              </div>
            </div>
          )}
        </div>
      </div>
      {!collapsed && (
        <div
          className="flex-1 min-h-0 overflow-hidden"
          style={{
            paddingBottom: "0",
            height: `${chartHeight}px`,
          }}
        >
          {loading ? (
            <div
              className="flex flex-col items-center justify-center gap-2"
              style={{ height: chartHeight }}
            >
              <Lottie
                animationData={animationData}
                loop={true}
                style={{ width: 50, height: 50 }}
              />
              <div className="text-[#6C7A99]">Загрузка данных...</div>
            </div>
          ) : error ? (
            <div
              className="flex items-center justify-center"
              style={{ height: chartHeight }}
            >
              <div className="text-red-500">{error}</div>
            </div>
          ) : noData ? (
            <div
              className="flex items-center justify-center"
              style={{ height: chartHeight }}
            >
              <div className="text-[#6C7A99]">Нет данных для отображения</div>
            </div>
          ) : (
            <Chart
              key={chartKey}
              options={options}
              series={series}
              type="line"
              height={chartHeight}
              className="px-5 overflow-hidden"
            />
          )}
        </div>
      )}
      {/* Модальное окно настроек метрик для страницы РНП */}
      {location.pathname.includes("/rnp") && (
        <MetricSettings
          isOpen={isMetricSettingsOpen}
          onClose={() => setIsMetricSettingsOpen(false)}
          metrics={rnpMetrics}
          onMetricSettingsChange={handleMetricSettingsChange}
          initialSettings={metricSettings}
        />
      )}
    </div>
  );
};

export default BigChart;
