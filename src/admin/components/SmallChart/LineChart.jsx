import Chart from "react-apexcharts";
import { useEffect, useState, useContext } from "react";
import { ShopContext } from "../../providers/ShopContext.jsx";
import axios from "axios";
import dayjs from "dayjs";

const LineChart = ({ startDate, endDate }) => {
  const [chartData, setChartData] = useState([]);
  const [months, setMonths] = useState([]);
  const [values, setValues] = useState([]);
  const userInfo = localStorage.getItem("userInfo");
  const userId = userInfo ? JSON.parse(userInfo).id : 9;

  const url = `${
    import.meta.env.VITE_BASE_URL
  }/v1/users/${userId}/wb/daily-reports/orders-by-month`;
  const { selectedShop } = useContext(ShopContext);

  useEffect(() => {
    const getChartData = async () => {
      try {
        const token =
          localStorage.getItem("authToken") || localStorage.getItem("token");
        const params = {};
        if (selectedShop) params.shop_id = selectedShop;
        const response = await axios.get(url, {
          headers: {
            Authorization: token,
          },
          params,
        });

        // response contains { year, items: [ { month, month_name, year, sell_qty } ] }
        const items = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.items)
          ? response.data.items
          : [];

        // Map month number -> sell_qty
        const byMonth = {};
        items.forEach((it) => {
          if (typeof it.month === "number") {
            byMonth[it.month] = Number(it.sell_qty ?? 0);
          }
        });

        const allMonths = [
          "Янв",
          "Фев",
          "Мар",
          "Апр",
          "Май",
          "Июн",
          "Июл",
          "Авг",
          "Сен",
          "Окт",
          "Ноя",
          "Дек",
        ];

        const orderValues = allMonths.map((_, idx) => byMonth[idx + 1] ?? 0);

        setMonths(allMonths);
        setValues(orderValues);
        setChartData(response.data);
      } catch (error) {
        setMonths([]);
        setValues([]);
      }
    };

    getChartData();
  }, [startDate, endDate, selectedShop]);

  const maxValue = values.length > 0 ? Math.max(...values) : 1;

  // Если данных нет, показываем сообщение
  if (months.length === 0 || values.length === 0) {
    return (
      <div
        className="w-full h-full bg-white rounded-[16px] px-[25px] min-[1600px]:pb-[10px] pb-[30px] 
        min-[768px]:max-[1599px]:pb-[12px] shadow-[0px_4px_14px_0px_#3F6BE826] xl:min-h-[447px]"
      >
        <h1 className="text-center text-[#1F2A44] text-[14px] font-[700] min-[1600px]:pt-[10px] pt-[30px] min-[768px]:max-[1599px]:pt-[14px] pb-[12px] tracking-[0.1px]">
          Продажи по месяцам
        </h1>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-[#6C7A99] text-[14px] font-[400] text-center">
            Нет данных для отображения
          </p>
        </div>
      </div>
    );
  }

  // Создаем данные для графика с месяцами
  const series = [
    {
      name: "Заказы",
      data: values,
    },
  ];

  const options = {
    chart: {
      type: "line",
      toolbar: { show: false },
      zoom: { enabled: false },
      parentHeightOffset: 0,
      height: 120,
      animations: { enabled: false },
    },
    grid: {
      show: false,
      padding: {
        top: -25,
        right: 0,
        bottom: 0,
        left: 0,
      },
    },
    stroke: {
      curve: "straight",
      width: 2,
      colors: ["#3F6BE8"],
    },
    markers: {
      size: 3.5,
      strokeWidth: 1,
      strokeColors: "#3F6BE8",
      colors: ["#FFFFFF"],
      hover: { size: 8 },
    },
    xaxis: {
      categories: months,
      tooltip: {
        enabled: false,
      },
      labels: {
        show: true,
        hideOverlappingLabels: false,
        style: {
          colors: "#6C7A99",
          fontSize: "10px",
          fontFamily: "Arial, sans-serif",
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
      crosshairs: {
        show: false,
      },
    },
    yaxis: {
      labels: { show: false },
      min: 0,
      max: maxValue * 1.1,
    },
    tooltip: {
      custom: function ({ series, seriesIndex, dataPointIndex, w }) {
        const value = series[seriesIndex][dataPointIndex];
        const month = months[dataPointIndex]; // Берем месяц из нашего состояния

        return `
          <div style="
            min-width: 90px;
            background: #FFFFFF;
            border: 1px solid #DDE4F3;
            border-radius: 4px;
            text-align: left;
            padding: 6px 8px;
            box-shadow: 0px 2px 6px rgba(63, 107, 232, 0.15);
          ">
            <div style="
              font-size: 12px;
              font-weight: 700;
              color: #1F2A44;
            ">
              ${month}: ${Number(value).toLocaleString("ru-RU")}
            </div>
          </div>
        `;
      },
    },
  };

  return (
    <div
      className="w-full h-full bg-white rounded-[16px] px-[25px] min-[1600px]:pb-[10px] pb-[30px] 
      min-[768px]:max-[1599px]:pb-[12px] shadow-[0px_4px_14px_0px_#3F6BE826] xl:min-h-[463px]"
    >
      <h1 className="text-center text-[#1F2A44] text-[14px] font-[700] min-[1600px]:pt-[10px] pt-[30px] min-[768px]:max-[1599px]:pt-[14px] pb-[12px] tracking-[0.1px]">
        Продажи по месяцам
      </h1>
      <div className="flex flex-col justify-between h-[calc(100%-45px)]">
        <div className="min-[1400px]:h-[250px]">
          {months.map((month, index) => {
            const percent = maxValue > 0 ? (values[index] / maxValue) * 100 : 0;
            return (
              <>
                <div
                  key={month}
                  className="flex items-center gap-0.5 text-[12px] text-[#1F2A44] font-[500] min-[1400px]:mb-1.2 mb-1.5 min-[768px]:max-[1599px]:mb-1.5"
                >
                  <h3 className="w-10">{month}</h3>
                  <div className="w-full h-2 bg-gray-100 rounded-full">
                    <div
                      className="h-2 bg-[#3F6BE8] rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                  <h3 className="w-8 text-right">{values[index]}</h3>
                </div>
              </>
            );
          })}
          <hr className="min-[1600px]:mt-[16px] mt-[16px] min-[768px]:max-[1599px]:mt-[32px] min-[1600px]:mb-[20px] mb-[20px] min-[768px]:max-[1599px]:mb-[33px] text-[#E3E8F5]" />
        </div>
        <div
          className="bg-[#F7F9FD] rounded-[12px] 
        min-[1600px]:px-[10px] min-[768px]:max-[1599px]:px-[10px] px-6 py-[4px] 
        min-[768px]:max-[1599px]:pt-0 pt-[0px] min-[1600px]:pt-[0px]"
        >
          <Chart
            options={options}
            series={series}
            type="line"
            width="100%"
            height="93"
          />
        </div>
      </div>
    </div>
  );
};

export default LineChart;
