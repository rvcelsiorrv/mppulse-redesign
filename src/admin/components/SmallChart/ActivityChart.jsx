import { useState, useEffect, useContext } from "react";
import { ShopContext } from "../../providers/ShopContext.jsx";
import Chart from "react-apexcharts";
import axios from "axios";
import dayjs from "dayjs";
import { Tooltip } from "antd";
import Lottie from "lottie-react";
import animationData from "../../assets/anims/anim170ms.json";

const ActivityChart = ({
  activeTab,
  chart,
  startDate,
  endDate,
  chartTitle,
  link,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [cardData, setCardData] = useState([]);
  const [productsData, setProductsData] = useState([]);
  const [touchTooltipVisible, setTouchTooltipVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  // Получаем userId из localStorage
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;

  const url = `${
    import.meta.env.VITE_BASE_URL
  }/v1/users/${userId}/wb/daily-reports/${link}`;
  const token =
    localStorage.getItem("authToken") || localStorage.getItem("token");
  const { selectedShop } = useContext(ShopContext);

  useEffect(() => {
    const getCardData = async () => {
      setLoading(true);
      try {
        const token =
          localStorage.getItem("authToken") || localStorage.getItem("token");
        const params = {
          user_id: userId,
        };
        if (selectedShop) params.shop_id = selectedShop;
        const response = await axios.get(url, {
          headers: {
            Authorization: token,
          },
          params,
        });
        setCardData(response.data);

        const payload = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.items)
          ? response.data.items
          : [];

        const sortedData = payload
          .slice()
          .sort(
            (a, b) =>
              (link === "top-by-traffic" ? b.clicks : b.clear_profit || 0) -
              (link === "top-by-traffic" ? a.clicks : a.clear_profit || 0)
          );

        // Map server fields to the previously expected structure so UI doesn't break
        const transformed = sortedData.slice(0, 5).map((item, index) => ({
          name: item.vendor_code || item.sku,
          value:
            link === "top-by-traffic"
              ? item.clicks ?? 0
              : item.clear_profit ?? 0,
          profit_per_unit: item.profit_per_unit || 0,
          vendor_code: item.vendor_code,
          nm_id: item.sku || item.nm_id || index,
        }));

        setProductsData(transformed);
        // Очищаем тултипы при обновлении данных
        setTimeout(() => {
          const existingTooltips = document.querySelectorAll(
            "[data-apex-tooltip]"
          );
          existingTooltips.forEach((tooltip) => tooltip.remove());
        }, 50);
      } catch (error) {
        setProductsData([]);
        // Очищаем тултипы при ошибке
        setTimeout(() => {
          const existingTooltips = document.querySelectorAll(
            "[data-apex-tooltip]"
          );
          existingTooltips.forEach((tooltip) => tooltip.remove());
        }, 50);
      } finally {
        setLoading(false);
      }
    };

    getCardData();
  }, [activeTab, chart, selectedShop]);

  // Очищаем тултипы при размонтировании компонента
  useEffect(() => {
    return () => {
      const existingTooltips = document.querySelectorAll("[data-apex-tooltip]");
      existingTooltips.forEach((tooltip) => tooltip.remove());
    };
  }, []);

  // Определяем цвета в зависимости от типа операции
  const getColors = () => {
    return ["#A4F9DD", "#94B0FF", "#C19AFF", "#ED9AE2", "#95DEF5"];
  };

  // Преобразуем hex цвет в rgba с заданной прозрачностью
  const hexToRgba = (hex, alpha) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Получаем названия товаров для легенды
  const getProductNames = () => {
    return productsData.map((product) => product.name);
  };

  const getSeries = () => {
    return productsData.map((product) => product.value);
  };

  const categories = getProductNames();

  const options = {
    chart: {
      type: "donut",
      toolbar: { show: false },
      events: {
        // События для десктопов
        dataPointMouseEnter: (event, chartContext, config) => {
          setHoveredIndex(config.dataPointIndex);
          setTouchTooltipVisible(false);
        },
        dataPointMouseLeave: () => {
          setHoveredIndex(null);
          setTouchTooltipVisible(false);
          // Удаляем все существующие тултипы при выходе курсора
          setTimeout(() => {
            const existingTooltips = document.querySelectorAll(
              "[data-apex-tooltip]"
            );
            existingTooltips.forEach((tooltip) => tooltip.remove());
          }, 100);
        },
        // События для мобильных устройств
        dataPointSelection: (event, chartContext, config) => {
          // Для мобильных устройств показываем тултип при касании
          if (config.selectedDataPoints[0].length > 0) {
            const pointIndex = config.selectedDataPoints[0][0];
            setHoveredIndex(pointIndex);
            setTouchTooltipVisible(true);

            // Автоматически скрываем тултип через 3 секунды на мобильных устройствах
            setTimeout(() => {
              setTouchTooltipVisible(false);
              setHoveredIndex(null);
            }, 3000);
          }
        },
        // Обработка клика вне графика для скрытия тултипа
        click: (event, chartContext, config) => {
          // Если клик был вне точек данных, скрываем тултип
          if (!config.dataPointIndex && config.dataPointIndex !== 0) {
            setHoveredIndex(null);
            setTouchTooltipVisible(false);
          }
        },
      },
    },
    labels: categories,
    stroke: {
      show: true,
      width: 5,
      colors: ["#ffffff"],
      curve: "smooth",
    },
    colors: getColors(),
    legend: { show: false },
    tooltip: {
      enabled: true, // Включаем стандартные тултипы для мобильных устройств
      custom: function ({ series, seriesIndex, w }) {
        const value = series[seriesIndex];
        const productName = categories[seriesIndex];
        const color = getColors()[seriesIndex];

        // Для мобильных устройств используем фиксированную позицию
        if (window.innerWidth <= 768) {
          return `
            <div data-apex-tooltip style="
              min-width: 85px;
              background: #FFFFFF !important; 
              border: 1px solid #DDE4F3 !important; 
              border-radius: 2px !important; 
              text-align: start;
              padding: 6px 0px 0px 6px;
              position: fixed;
              box-shadow: 0px 4px 14px 0px rgba(63, 107, 232, 0.15) !important;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%);
              z-index: 9999;
            ">
              <div style="display: flex; align-items: center; justify-content: start; gap: 6px; margin-bottom: 0px;">
                <div style="font-weight: 400; font-size: 9.08px; color: #1F2A44; max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${productName}</div>
              </div>
              <div style="font-weight: 700; font-size: 9.08px; line-height: 18px; color: #1F2A44; display: flex; align-items: center; gap: 5px; justify-content: start;">
              <div style="width: 8px; height: 8px; background: ${color};"></div>
                ${
                  link === "top-by-traffic"
                    ? Number(value).toLocaleString("ru-RU")
                    : `${Number(value).toLocaleString(undefined, {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      })} ₽`
                }
              </div>
            </div>
          `;
        }

        // Для десктопов используем позицию относительно курсора
        const mouseY = w.globals.clientY;
        const tooltipHeight = 80;
        const tooltipPosition = mouseY < tooltipHeight * 2 ? "bottom" : "top";

        return `
          <div data-apex-tooltip style="
            min-width: 85px;
            background: #FFFFFF !important; 
            border: 1px solid #DDE4F3 !important; 
            border-radius: 2px !important; 
            text-align: start;
            padding: 6px 0px 0px 6px;
            position: fixed;
            box-shadow: 0px 4px 14px 0px rgba(63, 107, 232, 0.15) !important;
            ${
              tooltipPosition === "top"
                ? "bottom: " + (window.innerHeight - mouseY + 20) + "px;"
                : "top: " + (mouseY + 20) + "px;"
            }
            left: ${w.globals.clientX}px;
            transform: translateX(-50%);
            z-index: 9999;
          ">
            <div style="display: flex; align-items: center; justify-content: start; gap: 6px; margin-bottom: 0px;">
              <div style="font-weight: 400; font-size: 9.08px; color: #1F2A44; max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${productName}</div>
            </div>
            <div style="font-weight: 700; font-size: 9.08px; line-height: 18px; color: #1F2A44; display: flex; align-items: center; gap: 5px; justify-content: start;">
            <div style="width: 8px; height: 8px; background: ${color};"></div>
              ${
                link === "top-by-traffic"
                  ? Number(value).toLocaleString("ru-RU")
                  : `${Number(value).toLocaleString(undefined, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })} ₽`
              }
            </div>
          </div>
        `;
      },
    },
    dataLabels: { enabled: false },
    states: {
      hover: {
        filter: {
          type: "none",
        },
      },
      active: {
        allowMultipleDataPointsSelection: false,
        filter: {
          type: "none",
        },
      },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "65%",
          labels: { show: false },
        },
        borderRadius: 10,
      },
    },
  };

  const series = getSeries();
  const colors = getColors();

  const isHover = hoveredIndex !== null;
  const value = isHover
    ? series[hoveredIndex] ?? 0
    : series.reduce((a, b) => a + b, 0);
  const displayValue = `$ ${Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}`;

  const currentProduct = isHover ? productsData[hoveredIndex] : null;

  return (
    <div
      className={`relative flex flex-col bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] min-w-[324px] ${
        collapsed
          ? "py-8 px-8 items-start min-[1400px]:items-center"
          : "px-8 pt-8 pb-3"
      }`}
    >
      <div className="flex items-center w-full gap-[18px]">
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
        <h2 className="text-[#1F2A44] text-[20px] font-medium leading-[20.3px]">
          {chartTitle}
        </h2>
      </div>

      {!collapsed && (
        <div className="flex items-center justify-between w-full gap-2 mx-2">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 h-[260px]">
              <Lottie
                animationData={animationData}
                loop={true}
                style={{ width: 50, height: 50 }}
              />
              <p className="text-[#6C7A99] text-[14px] font-normal text-center">
                Загрузка данных...
              </p>
            </div>
          ) : productsData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 h-[260px]">
              <p className="text-[#6C7A99] text-[14px] font-normal text-center">
                Нет данных для отображения
              </p>
            </div>
          ) : (
            <>
              <div className="relative w-[260px] h-[260px] items-center justify-center mx-4">
                <Chart
                  options={options}
                  series={series}
                  type="donut"
                  height="100%"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-[#1F2A44] text-[32px] font-light">
                    30 дн.
                  </span>
                </div>
              </div>

              {/* Детальная легенда с значениями */}
              <div className="flex flex-col gap-[20px] w-full px-2">
                {productsData.map((product, index) => (
                  <div
                    key={product.nm_id || index}
                    className="flex items-center justify-between rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center justify-between w-full gap-4 text-[#6C7A99] text-[14px] font-light leading-[17.4px]">
                      <Tooltip
                        arrow={false}
                        color="white"
                        overlayInnerStyle={{
                          borderRadius: "2px",
                          backgroundColor: "white",
                          border: "1px solid #E3E8F5",
                          padding: "10px 8px",
                          boxShadow:
                            "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
                        }}
                        title={
                          <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                            {product.name}
                          </div>
                        }
                      >
                        <div className="flex items-center gap-[14px]">
                          <div
                            className="relative flex items-center justify-center"
                            style={{
                              width: "20px",
                              height: "20px",
                            }}
                          >
                            <div
                              className="absolute rounded-full"
                              style={{
                                width: "20px",
                                height: "20px",
                                backgroundColor: hexToRgba(colors[index], 0.24),
                              }}
                            ></div>
                            <div
                              className="absolute rounded-full"
                              style={{
                                width: "12px",
                                height: "12px",
                                backgroundColor: colors[index],
                              }}
                            ></div>
                          </div>

                          <span className="truncate max-w-[200px]">
                            {product.name}:
                          </span>
                        </div>
                      </Tooltip>
                      <span className="text-[#1F2A44] font-normal">
                        {link === "top-by-traffic"
                          ? Number(product.value).toLocaleString("ru-RU")
                          : `${Number(product.value).toLocaleString(undefined, {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })} ₽`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ActivityChart;
