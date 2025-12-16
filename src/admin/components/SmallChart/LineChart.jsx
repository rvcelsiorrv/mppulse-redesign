import { useEffect, useState, useContext } from "react";
import { ShopContext } from "../../providers/ShopContext.jsx";
import axios from "axios";
import Lottie from "lottie-react";
import animationData from "../../assets/anims/anim170ms.json";

const LineChart = ({
  startDate,
  endDate,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [chartData, setChartData] = useState([]);
  const [months, setMonths] = useState([]);
  const [values, setValues] = useState([]);
  const [loading, setLoading] = useState(true);
  const userInfo = localStorage.getItem("userInfo");
  const userId = userInfo ? JSON.parse(userInfo).id : 9;

  const url = `${
    import.meta.env.VITE_BASE_URL
  }/v1/users/${userId}/wb/daily-reports/orders-by-month`;
  const { selectedShop } = useContext(ShopContext);

  useEffect(() => {
    const getChartData = async () => {
      setLoading(true);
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
      } finally {
        setLoading(false);
      }
    };

    getChartData();
  }, [startDate, endDate, selectedShop]);

  const maxValue = values.length > 0 ? Math.max(...values) : 1;

  return (
    <div
      className={`w-full h-full  flex flex-col gap-5 bg-white rounded-[16px] shadow-[0px_4px_14px_0px_#3F6BE826] ${
        collapsed ? "p-8" : "p-8"
      }`}
    >
      <div className={`flex items-center gap-[18px] ${collapsed ? "" : ""}`}>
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
                fillRule="evenodd"
                clipRule="evenodd"
                d="M20.4968 18.1219C20.6677 17.951 20.6677 17.674 20.4968 17.5031L16.1218 13.1282C15.951 12.9573 15.674 12.9573 15.5032 13.1282L11.1281 17.5031C10.9573 17.674 10.9573 17.951 11.1281 18.1219C11.299 18.2927 11.576 18.2927 11.7469 18.1219L15.8125 14.0562L19.8782 18.1219C20.049 18.2927 20.326 18.2927 20.4968 18.1219Z"
                fill="white"
              />
            </svg>
          </button>
        )}
        <h2 className="text-[#1F2A44] text-[20px] font-medium leading-[20.3px]">
          Продажи по месяцам
        </h2>
      </div>
      {!collapsed && (
        <div className="flex items-end justify-between gap-2">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 h-[220px]">
              <Lottie
                animationData={animationData}
                loop={true}
                style={{ width: 50, height: 50 }}
              />
              <p className="text-[#6C7A99] text-[14px] font-normal text-center">
                Загрузка данных...
              </p>
            </div>
          ) : months.length === 0 || values.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 h-[220px]">
              <p className="text-[#6C7A99] text-[14px] font-normal text-center">
                Нет данных для отображения
              </p>
            </div>
          ) : (
            months.map((month, index) => {
              const percent =
                maxValue > 0 ? (values[index] / maxValue) * 100 : 0;
              return (
                <div
                  key={month}
                  className="flex flex-col items-center gap-4 mt-px flex-1 h-full"
                >
                  <span className="text-[14px] text-[#1F2A44] font-light leading-[10px]">
                    {month}
                  </span>
                  <div
                    className="w-4 flex-1 bg-gray-100 rounded-full relative overflow-hidden"
                    style={{ minHeight: "167px" }}
                  >
                    <div
                      className="w-full bg-[#3F6BE8] rounded-t-full transition-all duration-300 absolute bottom-0 left-0"
                      style={{ height: `${percent}%` }}
                    ></div>
                  </div>
                  <span className="text-[14px] text-[#1F2A44] font-light leading-[10px]">
                    {values[index].toLocaleString("ru-RU")}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default LineChart;
