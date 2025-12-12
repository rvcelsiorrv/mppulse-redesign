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
    return ["#4BC0C0", "#FFCD56", "#FF9F40", "#F06292", "#36A2EB"];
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
      width: 1,
      colors: ["#ffffff"],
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
          size: "70%",
          labels: { show: false },
        },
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

  // Показываем состояние загрузки
  if (loading) {
    return (
      <div
        className={`flex items-center flex-col bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] min-w-[324px] ${
          collapsed
            ? "xl:py-[20px] md:py-[15px] py-[13px]"
            : "xl:pt-[20px] md:pt-[15px] pt-[13px] min-[1500px]:h-[100%] max-[1400px]:h-[553px] md:h-[553px] xl:pb-[31px] md:pb-[31px] pb-[31px]"
        }`}
      >
        <h2 className="text-[#1F2A44] text-[14px] leading-[20px] font-[700] text-center tracking-[0.1px]">
          {chartTitle}
        </h2>
        {!collapsed && (
          <div className="flex-1 flex flex-col items-center justify-center gap-2">
            <Lottie
              animationData={animationData}
              loop={true}
              style={{ width: 50, height: 50 }}
            />
            <p className="text-[#6C7A99] text-[14px] font-[400] text-center">
              Загрузка данных...
            </p>
          </div>
        )}
      </div>
    );
  }

  // Если данных нет, показываем сообщение
  if (productsData.length === 0) {
    return (
      <div
        className={`flex items-center flex-col bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] min-w-[324px] ${
          collapsed
            ? "xl:py-[20px] md:py-[15px] py-[13px]"
            : "xl:pt-[20px] md:pt-[15px] pt-[13px] min-[1500px]:h-[100%] max-[1400px]:h-[553px] md:h-[553px] xl:pb-[31px] md:pb-[31px] pb-[31px]"
        }`}
      >
        <h2 className="text-[#1F2A44] text-[14px] leading-[20px] font-[700] text-center tracking-[0.1px]">
          {chartTitle}
        </h2>
        <span className="font-[400] text-[14px] text-[#6C7A99] text-center">
          за 30 дн.
        </span>
        {!collapsed && (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-[#6C7A99] text-[14px] font-[400] text-center">
              Нет данных для отображения
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] min-w-[324px] ${
        collapsed
          ? "py-[21px] px-5 items-start min-[1400px]:items-center"
          : "xl:pt-[20px] md:pt-[15px] pt-[13px] items-center min-[1500px]:h-[100%] max-[1400px]:h-[553px] md:h-[553px] xl:pb-[31px] md:pb-[31px] pb-[31px]"
      }`}
    >
      <div className="flex items-center justify-center gap-2">
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className={`min-[1400px]:absolute min-[1400px]:left-5 min-[1400px]:top-5 p-1 hover:bg-[#E9EEF5] rounded-[4px] transition-colors cursor-pointer flex items-center justify-center`}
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
        <h2 className="text-[#1F2A44] text-[14px] leading-[20px] font-[700] text-center tracking-[0.1px]">
          {chartTitle}
        </h2>
      </div>
      {!collapsed && (
        <span className="font-[400] text-[14px] text-[#6C7A99] text-center">
          за 30 дн.
        </span>
      )}

      {!collapsed && (
        <>
          {/* Легенда с цветами и названиями */}
          <div className="mt-[13px] grid grid-cols-2 gap-x-0 gap-y-1 ms-1">
            {productsData.map((product, index) => (
              <div
                key={product.nm_id || index}
                className={`flex items-center gap-2 ms-2 ${
                  productsData.length === 2
                    ? "col-span-1" // При 2 элементах - каждый занимает 1 колонку
                    : index === productsData.length - 1
                    ? "col-span-2 justify-center"
                    : ""
                }`}
              >
                <div
                  className="w-10 h-2.5 flex-shrink-0"
                  style={{ backgroundColor: colors[index] }}
                ></div>
                <Tooltip
                  arrow={false}
                  color="white"
                  overlayInnerStyle={{
                    borderRadius: "2px",
                    backgroundColor: "white",
                    border: "1px solid #E3E8F5",
                    padding: "10px 8px",
                    boxShadow: "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
                  }}
                  title={
                    <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                      {product.name}
                    </div>
                  }
                >
                  <span className="text-[#1F2A44] text-[11.81px] leading-[17.4px] font-[400] truncate max-w-[90px]">
                    {product.name}
                  </span>
                </Tooltip>
              </div>
            ))}
          </div>

          <div className="relative w-full h-[250px] items-center justify-center mt-[26px]">
            <Chart
              options={options}
              series={series}
              type="donut"
              height="100%"
            />
          </div>

          {/* Детальная легенда с значениями */}
          <div className="mt-[22px] flex flex-col items-center">
            {productsData.map((product, index) => (
              <div
                key={product.nm_id || index}
                className="flex items-center justify-between rounded-lg hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-1 text-[#6C7A99] text-[12px] font-[700] leading-[17.4px]">
                  <Tooltip
                    arrow={false}
                    color="white"
                    overlayInnerStyle={{
                      borderRadius: "2px",
                      backgroundColor: "white",
                      border: "1px solid #E3E8F5",
                      padding: "10px 8px",
                      boxShadow: "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
                    }}
                    title={
                      <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                        {product.name}
                      </div>
                    }
                  >
                    <span className="truncate max-w-[150px]">
                      {product.name}:
                    </span>
                  </Tooltip>
                  <span className="" style={{ color: colors[index] }}>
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
  );
};

export default ActivityChart;
