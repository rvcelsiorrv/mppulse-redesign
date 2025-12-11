import { useState, useEffect, useContext, useRef, useMemo } from "react";
import { ShopContext } from "../../providers/ShopContext.jsx";
import Chart from "react-apexcharts";
import { useViewport } from "../../hooks/use-viewport";
import axios from "axios";

const BigChart = ({
  startDate,
  endDate,
  selectedArticle,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [activeChart, setActiveChart] = useState(
    location.pathname.includes("/advertising") ? "Реклама" : "Прибыль"
  );
  const [_, width] = useViewport();
  const [chartData, setChartData] = useState([]);
  const [dates, setDates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [noData, setNoData] = useState(false);
  const [userId, setUserId] = useState(null);
  // Таймер для дебаунсинга
  const debounceTimerRef = useRef(null);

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
  };

  // Маппинг единиц измерения для каждого типа графика
  const chartUnitsMapping = {
    Прибыль: "₽",
    Продажи: "₽",
    Заказы: "₽",
    Реклама: "₽",
    ДРР: "%",
  };

  // Маппинг названий графиков для каждого типа
  const chartTitleMapping = {
    Прибыль: "Динамика чистой прибыли",
    Продажи: "Динамика продаж",
    Заказы: "Динамика заказов",
    Реклама: "Динамика рекламы",
    ДРР: "Динамика ДРР",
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

  const { selectedShop } = useContext(ShopContext);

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

      // Проверяем localStorage для выбранных артикулов (fallback)
      // Определяем ключ в зависимости от текущей страницы
      const pageId = location.pathname.includes("/advertising")
        ? "advertising"
        : "dashboard";
      const storageKey = `selectedArticles_${
        selectedShop || "default"
      }_${pageId}`;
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
      const pageName = location.pathname.includes("/advertising")
        ? "РЕКЛАМА"
        : "ДАШБОРД";
      console.log(`=== ${pageName}: BigChart - ПЕРЕД ЗАПРОСОМ ===`);
      console.log("📊 Компонент: BigChart");
      console.log(
        "📥 Данные из параметров (selectedArticle):",
        selectedArticle
      );
      console.log("💾 Данные из localStorage:", {
        storageKey,
        articlesFromLocalStorage,
        rawData: savedArticlesData,
      });
      console.log("✅ Используемые артикулы (articlesToUse):", articlesToUse);
      console.log("📍 Источник данных:", dataSource);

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

      console.log("🔧 Параметры запроса:", requestParams);
      console.log("📤 URL запроса:", url);
      console.log("==========================================");
      // const requestParams = {
      //   user_id: userId,
      //   start_date: actualStartDate,
      //   end_date: actualEndDate,
      //   products_ids: selectedArticle,
      // };
      // if (selectedShop) {
      //   requestParams.shop_id = selectedShop;
      // }
      // if (vendorCode) {
      //   requestParams.vendor_code = vendorCode;
      // }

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
            } else if (value !== undefined && value !== null && value !== "") {
              searchParams.append(key, value);
            }
          });
          return searchParams.toString();
        },
      });

      const data = response.data;

      // Проверяем, если сервер вернул "No data"
      if (data && typeof data === "object" && data.chart === "No data") {
        setNoData(true);
        setChartData([]);
        setDates([]);
        return;
      }

      // Сбрасываем флаг отсутствия данных
      setNoData(false);

      // Группируем данные по дате и суммируем значения
      const groupedData = {};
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
          const value = parseFloat(item[key]) || 0;
          groupedData[date][key] =
            Math.round((groupedData[date][key] + value) * 100) / 100;
        });
      });

      // Сортируем данные по дате
      const sortedData = Object.values(groupedData).sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      );

      // Извлекаем даты и значения для текущего типа графика
      // Фильтруем данные, чтобы убедиться, что все даты являются строками
      const validData = sortedData.filter(
        (item) => item.date && typeof item.date === "string"
      );
      const dates = validData.map((item) => String(item.date));
      const values = validData.map(
        (item) => item[chartTypeMapping[activeChart]]
      );

      setDates(dates);
      setChartData(values);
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
  }, [
    userId,
    actualStartDate,
    actualEndDate,
    activeChart,
    selectedShop,
    selectedArticle,
  ]);

  // Создаем массив меток для оси X с помощью useMemo
  // Если дат больше 90, показываем только каждую 4-ю дату (начиная с первой)
  // Если дат больше 50 и ≤ 90, показываем каждую 2-ю дату (начиная с первой)
  // Если дат 50 или меньше, показываем все даты (каждый день)
  const xAxisLabels = useMemo(() => {
    if (!dates || dates.length === 0) {
      return [];
    }

    const labels = dates.map((date, index) => {
      if (dates.length > 90) {
        // Показываем только каждую 4-ю дату (индексы 0, 4, 8, 12, ...)
        if (index % 4 === 0) {
          return date; // Возвращаем дату как есть
        }
        return ""; // Пустая строка для остальных дат
      } else if (dates.length > 50) {
        // Если дат больше 50 и ≤ 90, показываем каждую 2-ю дату (индексы 0, 2, 4, 6, ...)
        if (index % 2 === 0) {
          return date; // Возвращаем дату как есть
        }
        return ""; // Пустая строка для остальных дат
      } else {
        // Если дат 50 или меньше, показываем все даты (каждый день)
        return date; // Возвращаем дату как есть
      }
    });

    // Логи для отладки
    console.log("=== BigChart Debug Info ===");
    console.log("📊 Количество дат (dates.length):", dates.length);
    console.log("📋 Первые 5 дат:", dates.slice(0, 5));
    console.log("📋 Последние 5 дат:", dates.slice(-5));
    console.log("🏷️ Длина массива меток (xAxisLabels.length):", labels.length);
    console.log("🏷️ Первые 10 меток:", labels.slice(0, 10));
    console.log(
      "🏷️ Количество непустых меток:",
      labels.filter((label) => label !== "").length
    );
    console.log(
      "🏷️ Индексы непустых меток:",
      labels
        .map((label, idx) => (label !== "" ? idx : null))
        .filter((idx) => idx !== null)
        .slice(0, 10)
    );
    console.log("===========================");

    return labels;
  }, [dates]);

  // Вычисляем высоту графика в зависимости от ширины экрана и количества дат
  // Если дат ≤ 50 и показываются все даты, увеличиваем высоту для повернутых дат
  // Если width не определена, используем значение по умолчанию для мобильных устройств
  const screenWidth = width || 640; // Fallback для мобильных устройств
  const baseChartHeight =
    screenWidth <= 640 ? 350 : screenWidth <= 1024 ? 380 : 520;
  const chartHeight =
    dates.length <= 50 ? baseChartHeight + 60 : baseChartHeight;

  // Вычисляем нижний padding в зависимости от количества дат
  // Если дат ≤ 50 и показываются все даты, нужно значительно больше места для повернутых дат
  const gridBottomPadding = dates.length <= 50 ? 80 : 50;

  const options = {
    chart: {
      height: chartHeight,
      toolbar: {
        show: false,
      },
      zoom: {
        enabled: false,
      },
      offsetY: 0,
      parentHeightOffset: 0,
    },
    tooltip: {
      custom: function ({ series, seriesIndex, dataPointIndex, w }) {
        const value = series[seriesIndex][dataPointIndex];
        // Получаем дату из массива dates по индексу точки
        const date = dates[dataPointIndex];
        const formattedDate = date || ""; // Используем дату как есть без форматирования
        const unit = chartUnitsMapping[activeChart];

        // Форматируем значение: округляем в меньшую сторону и разделяем тысячи пробелами
        const roundedValue = Math.floor(value);
        const displayValue = roundedValue
          .toString()
          .replace(/\B(?=(\d{3})+(?!\d))/g, " ");

        return `
          <div style="
            background: #f8f9fa;
            padding: 8px 12px;
            font-size: 12px;
            color: #495057;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          ">
            <div style="margin-bottom: 4px; font-weight: 500;">${formattedDate}</div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <div style="
                width: 8px;
                height: 8px;
                background: #36A2EB;
                border-radius: 50%;
              "></div>
              <span>${activeChart}: ${displayValue} ${unit}</span>
            </div>
          </div>
        `;
      },
    },
    stroke: {
      curve: "smooth",
      width: 2,
      colors: ["#36A2EB"],
    },
    markers: {
      size: 3,
      colors: ["transparent"],
      strokeColors: "#36A2EB",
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
        style: {
          colors: "#6C7A99",
          fontSize: "12px",
        },
        formatter: function (value, timestamp, opts) {
          // Проверяем, что value является строкой
          if (!value || typeof value !== "string") {
            return "";
          }

          // Находим индекс даты в массиве dates по значению value
          const index = dates.findIndex((date) => date === value);

          if (index !== -1 && xAxisLabels[index] !== undefined) {
            const label = xAxisLabels[index] || "";

            // Логируем первые 10 вызовов и каждую 20-ю метку
            if (index < 10 || index % 20 === 0) {
              console.log(
                `🔤 Formatter [${index}]: value="${value}", label="${label}", xAxisLabels.length=${xAxisLabels.length}`
              );
            }

            return label;
          }

          // Fallback если не нашли индекс - возвращаем value как есть
          return value || "";
        },
      },
      axisTicks: {
        show: false,
      },
    },
    yaxis: {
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
          // Округляем до 2 знаков после запятой и форматируем только целую часть
          const rounded = Math.round(value * 100) / 100;
          const parts = rounded.toString().split(".");
          parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
          return parts.join(".");
        },
        style: {
          colors: "#6C7A99",
          fontSize: "12px",
        },
      },
    },
    grid: {
      borderColor: "#E3E8F5",
      padding: {
        top: 0,
        right: 10,
        left: 20,
        bottom: gridBottomPadding, // Динамический padding в зависимости от количества дат
      },
    },
    colors: ["#36A2EB"],
    responsive: [
      {
        breakpoint: 640,
        options: {
          chart: {
            height: chartHeight,
          },
          xaxis: {
            labels: {
              rotate: -45,
              style: {
                fontSize: "8px",
              },
              formatter: function (value, timestamp, opts) {
                // Проверяем, что value является строкой
                if (!value || typeof value !== "string") {
                  return "";
                }

                // Находим индекс даты в массиве dates по значению value
                const index = dates.findIndex((date) => date === value);

                if (index !== -1 && xAxisLabels[index] !== undefined) {
                  const label = xAxisLabels[index] || "";

                  // Логируем первые 10 вызовов и каждую 20-ю метку (responsive)
                  if (index < 10 || index % 20 === 0) {
                    console.log(
                      `📱 Responsive Formatter [${index}]: value="${value}", label="${label}"`
                    );
                  }

                  return label;
                }
                return value || "";
              },
            },
          },
          yaxis: {
            labels: {
              style: {
                fontSize: "8px",
              },
            },
          },
          grid: {
            padding: {
              bottom: gridBottomPadding, // Динамический padding в зависимости от количества дат
            },
          },
        },
      },
    ],
  };

  const series = [
    {
      name: activeChart,
      data: chartData,
    },
  ];
  // max-w-[1020px] max-lg:max-w-[672px] max-sm:max-w-[350px] max-h-[554px] max-lg:max-h-[404px] max-sm:max-h-[418px]
  return (
    <div
      className={`bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] min-w-0 overflow-hidden relative ${
        collapsed
          ? "h-auto"
          : "min-[1920px]:h-[554px] max-[1920px]:h-[554px] max-lg:max-h-[404px] max-sm:max-h-[418px]"
      }`}
    >
      <div
        className={`flex justify-between px-5 items-center max-sm:flex-wrap max-sm:gap-y-[14px] max-sm:justify-center w-full ${
          collapsed
            ? "py-5 max-sm:py-[12px] max-sm:justify-start"
            : "pt-5 max-sm:pt-[12px] max-sm:justify-center"
        } ${
          collapsed
            ? ""
            : "max-h-[554px] max-lg:max-h-[404px] max-sm:max-h-[418px]"
        }`}
      >
        <div className="flex items-center gap-2">
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="p-1 hover:bg-[#E9EEF5] rounded-[4px] transition-colors cursor-pointer flex items-center justify-center"
              title={collapsed ? "Развернуть графики" : "Свернуть графики"}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={`transition-transform ${
                  collapsed ? "rotate-180" : ""
                }`}
              >
                <path
                  d="M4 6L8 10L12 6"
                  stroke="#6C7A99"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
          <span className="text-[14px] font-bold">
            {chartTitleMapping[activeChart]}
          </span>
        </div>
        {!collapsed && !location.pathname.includes("/advertising") && (
          <div className="flex gap-[12px] max-sm:gap-[7px] max-[650px]:w-full">
            <button
              onClick={() => setActiveChart("Прибыль")}
              className={`px-3 py-[6px] h-[36px] flex justify-center items-center max-sm:px-1 w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                activeChart === "Прибыль"
                  ? "bg-[#3F6BE8] text-[#FFFFFF] border-[#3F6BE8]"
                  : "bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8]"
              } rounded-[8px] border  cursor-pointer`}
            >
              Прибыль
            </button>
            <button
              onClick={() => setActiveChart("Продажи")}
              className={`px-3 py-[6px] h-[36px] flex justify-center items-center max-sm:px-1 w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                activeChart === "Продажи"
                  ? "bg-[#3F6BE8] text-[#FFFFFF] border-[#3F6BE8]"
                  : "bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8]"
              } rounded-[8px] border  cursor-pointer`}
            >
              Продажи
            </button>
            <button
              onClick={() => setActiveChart("Заказы")}
              className={`px-3 py-[6px] h-[36px] flex justify-center items-center max-sm:px-1 w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                activeChart === "Заказы"
                  ? "bg-[#3F6BE8] text-[#FFFFFF] border-[#3F6BE8]"
                  : "bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8]"
              } rounded-[8px] border  cursor-pointer`}
            >
              Заказы
            </button>
          </div>
        )}
        {!collapsed && location.pathname.includes("/advertising") && (
          <div className="flex gap-[12px] max-sm:gap-[7px] max-[650px]:w-full">
            <button
              onClick={() => setActiveChart("Реклама")}
              className={`px-3 py-[6px] h-[36px] flex justify-center items-center max-sm:px-1 w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                activeChart === "Реклама"
                  ? "bg-[#3F6BE8] text-[#FFFFFF] border-[#3F6BE8]"
                  : "bg-[#FFFFFF] text-[#1F2A44] border-[#E2E8F8]"
              } rounded-[8px] border  cursor-pointer`}
            >
              Реклама
            </button>
            <button
              onClick={() => setActiveChart("ДРР")}
              className={`px-3 py-[6px] h-[36px] flex justify-center items-center max-sm:px-1 w-full text-[12px] hover:bg-[#3F6BE8] hover:text-white ${
                activeChart === "ДРР"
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
        <div
          style={{
            paddingBottom: dates.length <= 50 ? "20px" : "0",
            minHeight: screenWidth <= 640 ? "350px" : "auto",
          }}
        >
          {loading ? (
            <div
              className="flex items-center justify-center"
              style={{ height: chartHeight }}
            >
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
              options={options}
              series={series}
              type="line"
              height={chartHeight}
              className="px-5 overflow-hidden"
            />
          )}
        </div>
      )}
    </div>
  );
};

export default BigChart;
