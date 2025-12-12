import { useEffect, useState, useContext, useMemo } from "react";
import axios from "axios";
import { ShopContext } from "../../providers/ShopContext.jsx";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import { ArticlesTableData } from "../../api/ArticlesTableData";
import { showMessage } from "../../utils/notify.js";
import Button from "../Button";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";

const isNegativeValue = (value) => {
  return typeof value === "number" && value < 0;
};

const formatCurrency = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  const number = Number(value);
  if (Number.isNaN(number)) {
    return value;
  }

  return `${number.toLocaleString("ru-RU")} ₽`;
};

const formatPercent = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  const number = Number(value);
  if (Number.isNaN(number)) {
    return value;
  }

  return `${number.toLocaleString("ru-RU")} %`;
};

export const ArticlesTable = ({ startDate, endDate }) => {
  const [allData, setAllData] = useState([]); // Все загруженные данные без сортировки
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_ARTICLES_TABLE, false)
  );

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.DASHBOARD_ARTICLES_TABLE, isCollapsed);
  }, [isCollapsed]);

  const [userId, setUserId] = useState(() => {
    try {
      const storedUserInfo = localStorage.getItem("userInfo");
      if (storedUserInfo) {
        const parsed = JSON.parse(storedUserInfo);
        return parsed?.id ?? null;
      }
    } catch (error) {
      return null;
    }
    return null;
  });

  const { selectedShop } = useContext(ShopContext);

  useEffect(() => {
    try {
      const storedUserInfo = localStorage.getItem("userInfo");
      if (storedUserInfo) {
        const parsed = JSON.parse(storedUserInfo);
        setUserId(parsed?.id ?? null);
      } else {
        setUserId(null);
      }
    } catch (error) {
      setUserId(null);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const fetchData = async () => {
      if (!userId) {
        setError("Не найден идентификатор пользователя.");
        setAllData([]);
        return;
      }

      if (!startDate || !endDate) {
        setAllData([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        // API возвращает простой массив объектов
        const allItems = await ArticlesTableData({
          userId,
          shopId: selectedShop,
          startDate,
          endDate,
        });

        if (!isCancelled) {
          // Сохраняем все данные без сортировки
          // Сортировка будет применяться через useMemo
          setAllData(allItems);
        }
      } catch (error) {
        const errorMessage =
          error?.response?.data?.message ||
          error?.message ||
          "Не удалось загрузить данные таблицы.";

        if (!isCancelled) {
          setError(errorMessage);
          showMessage("error", errorMessage);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isCancelled = true;
    };
  }, [selectedShop, startDate, endDate, userId]);

  useEffect(() => {
    // Сбрасываем данные при изменении фильтров
    setAllData([]);
  }, [selectedShop, startDate, endDate]);

  // Применяем сортировку на клиенте к уже загруженным данным
  const tableData = useMemo(() => {
    if (!allData || allData.length === 0) {
      return [];
    }

    if (!sortColumn || !sortDirection) {
      return allData;
    }

    // Создаем копию массива для сортировки
    const sortedItems = [...allData];
    sortedItems.sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];

      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      const comparison =
        typeof aVal === "number" && typeof bVal === "number"
          ? aVal - bVal
          : String(aVal).localeCompare(String(bVal));

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return sortedItems;
  }, [allData, sortColumn, sortDirection]);

  // Функция для рендеринга ABC значений
  const renderAbcValue = (value) => {
    if (value === null || value === undefined) {
      return (
        <span className="text-[12px] flex justify-start text-[#6C7A99]">—</span>
      );
    }

    const stringValue = String(value).trim();

    if (!stringValue) {
      return (
        <span className="text-[12px] flex justify-start text-[#6C7A99]">—</span>
      );
    }

    const getLetterColor = (letter) => {
      if (!letter) {
        return "#6C7A99";
      }

      const normalized = letter.trim().charAt(0).toUpperCase();
      const latinEquivalent = normalized
        .replace("А", "A")
        .replace("В", "B")
        .replace("С", "C");

      switch (latinEquivalent) {
        case "A":
          return "#16A34A";
        case "B":
          return "#F59E0B";
        case "C":
          return "#EF4444";
        default:
          return "#6C7A99";
      }
    };

    return (
      <span className="text-[12px] flex justify-start gap-[2px]">
        {stringValue.split("").map((char, index) => (
          <span
            key={`${char}-${index}`}
            style={{ color: getLetterColor(char), fontWeight: 600 }}
          >
            {char}
          </span>
        ))}
      </span>
    );
  };

  // Маппинг названий столбцов
  const columnTitles = {
    photo: "Фото",
    vendor_code: "Артикул",
    sku: "Артикул WB",
    sell_sum: "Продажи ₽",
    sell_qty: "Продажи шт",
    revenue_share: "Доля выручки %",
    clear_profit: "Прибыль ₽",
    profit_share: "Доля прибыли %",
    profit_per_unit: "Прибыль на 1 шт",
    logistic_per_unit: "Логистика на 1 шт",
    sell_per_unit: "Ср цена продажи",
    orders_sum: "Заказы ₽",
    orders_qty: "Заказы шт",
    advert_sum: "Расход на рекламу",
    drr: "ДРР %",
    marginality: "Маржинальность",
    roi: "ROI",
    cost_price: "Себестоимость продаж",
    wb_commission: "Комиссия",
    logistic_total: "Логистика",
    storage_total: "Хранение",
    capitalization: "Капитализация по себестоимости",
    return_qty: "Возвраты",
    tax: "Налог",
    operational_expenses: "Операционные расходы",
  };

  // Определение, какие столбцы сортируемые
  const sortableColumns = [
    "sku",
    "sell_sum",
    "sell_qty",
    "revenue_share",
    "clear_profit",
    "profit_share",
    "profit_per_unit",
    "logistic_per_unit",
    "sell_per_unit",
    "orders_sum",
    "orders_qty",
    "advert_sum",
    "drr",
    "marginality",
    "roi",
    "cost_price",
    "wb_commission",
    "logistic_total",
    "storage_total",
    "capitalization",
    "return_qty",
    "tax",
    "operational_expenses",
  ];

  // Определение рендереров для специальных столбцов
  const getColumnRender = (key) => {
    switch (key) {
      // Фото
      case "photo":
        return (value, row) =>
          value ? (
            <img
              src={value}
              alt={row?.vendor_code || row?.sku || "Фото товара"}
              className="w-10 h-10 object-cover rounded"
            />
          ) : (
            <span className="text-[12px] flex justify-start text-[#6C7A99]">
              —
            </span>
          );
      // Текстовые поля
      case "sku":
      case "vendor_code":
        return (value) => (
          <div className="text-[12px] flex justify-start">{value ?? "—"}</div>
        );
      // Денежные поля
      case "sell_sum":
      case "clear_profit":
      case "profit_per_unit":
      case "orders_sum":
      case "cost_price":
      case "wb_commission":
      case "logistic_total":
      case "storage_total":
      case "capitalization":
      case "tax":
      case "operational_expenses":
      case "advert_sum":
      case "logistic_per_unit":
      case "sell_per_unit":
        return (value) => (
          <span className="text-[12px] flex justify-start">
            {formatCurrency(value)}
          </span>
        );
      // Процентные поля
      case "roi":
      case "drr":
      case "revenue_share":
      case "profit_share":
      case "marginality":
        return (value) => (
          <span className="text-[12px] flex justify-start">
            {formatPercent(value)}
          </span>
        );
      // Количественные поля
      case "sell_qty":
      case "orders_qty":
      case "return_qty":
        return (value) => (
          <span className="text-[12px] flex justify-start">
            {value !== null && value !== undefined
              ? value.toLocaleString("ru-RU")
              : "—"}
          </span>
        );
      default:
        return (value) => (
          <span className="text-[12px] flex justify-start">{value ?? "—"}</span>
        );
    }
  };

  // Определение классов для столбцов
  const getColumnClassName = (key) => {
    switch (key) {
      case "photo":
        return "text-center !w-[80px] !min-w-[80px] !max-w-[80px] !px-6 !h-[49.38px]";
      case "sku":
      case "vendor_code":
        return "text-left min-w-[120px] !px-4 !h-[49.38px]";
      // Все остальные столбцы с одинаковой минимальной шириной
      default:
        return "text-center min-w-[120px] !px-4 !h-[49.38px]";
    }
  };

  // Динамическая генерация колонок на основе данных с сервера
  const columns = useMemo(() => {
    // Фиксированный порядок столбцов - всегда используем его для этой таблицы
    const fixedColumnOrder = [
      "photo",
      "vendor_code",
      "sku",
      "sell_sum",
      "sell_qty",
      "revenue_share",
      "clear_profit",
      "profit_share",
      "profit_per_unit",
      "logistic_per_unit",
      "sell_per_unit",
      "orders_sum",
      "orders_qty",
      "advert_sum",
      "drr",
      "marginality",
      "roi",
      "cost_price",
      "wb_commission",
      "logistic_total",
      "storage_total",
      "capitalization",
      "return_qty",
      "tax",
      "operational_expenses",
    ];

    // Всегда используем фиксированный порядок для этой таблицы
    // Фильтруем только те столбцы, которые есть в columnTitles
    const validColumnKeys = fixedColumnOrder.filter((key) =>
      columnTitles.hasOwnProperty(key)
    );

    // Генерируем столбцы в нужном порядке
    // Столбцы отображаются всегда, даже если данных нет
    return validColumnKeys.map((key) => ({
      key,
      title: (
        <span
          className="text-[12px] font-medium leading-tight whitespace-normal text-left block"
          // style={{ wordBreak: "break-word" }}
        >
          {columnTitles[key] || key}
        </span>
      ),
      sortable: sortableColumns.includes(key),
      cellClassName: getColumnClassName(key),
      render: getColumnRender(key),
      titleCentered: !["sku", "vendor_code"].includes(key),
    }));
  }, []);

  // Обработчик сортировки (всегда клиентская, так как API возвращает все данные)
  const handleSort = (columnKey, direction) => {
    setSortColumn(columnKey);
    setSortDirection(direction);
  };

  // Обработчик клика по ячейке
  const handleCellClick = (row, column, rowIndex, colIndex) => {};

  // Обработчик выбора строк
  const handleSelectionChange = (selectedRows) => {};

  const handleDownloadExcel = () => {
    showMessage("info", "Функция в разработке");
  };

  const handleSettingsClick = () => {
    showMessage("info", "Функция в разработке");
  };

  return (
    <CardBody>
      <div
        className={`flex gap-2 max-[445px]:items-start items-center max-[445px]:flex-col justify-between ${
          isCollapsed ? "mb-0" : "mb-[15px]"
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 hover:bg-[#E9EEF5] rounded-[4px] transition-colors cursor-pointer flex items-center justify-center"
            title={isCollapsed ? "Развернуть таблицу" : "Свернуть таблицу"}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`transition-transform ${
                isCollapsed ? "rotate-180" : ""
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
          <div className="text-[#1F2A44] text-[14px] font-bold leading-[20.3px]">
            По артикулам
          </div>
          {/* {!isCollapsed && (
            <div className="cursor-pointer" onClick={handleDownloadExcel}>
              <svg
                width="20px"
                height="20px"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M13.5 3H12H8C6.34315 3 5 4.34315 5 6V18C5 19.6569 6.34315 21 8 21H12M13.5 3L19 8.625M13.5 3V7.625C13.5 8.17728 13.9477 8.625 14.5 8.625H19M19 8.625V11.8125"
                  stroke="#3F6BE8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M17.5 15V21M17.5 21L15 18.5M17.5 21L20 18.5"
                  stroke="#3F6BE8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )} */}
        </div>
        {/* {!isCollapsed && (
          <div className="flex gap-2 max-[445px]:w-full">
            <Button
              name="Настройка таблицы"
              onClick={handleSettingsClick}
              className="max-[445px]:w-full w-[160px]"
              height="36px"
              fontSize="12px"
              isHover={true}
              isActive={false}
            />
          </div>
        )} */}
      </div>
      {!isCollapsed && (
        <DataTable
          data={tableData}
          columns={columns}
          header={<div>По артикулам</div>}
          footer={<div>Всего записей: {tableData.length}</div>}
          onSort={handleSort}
          onCellClick={handleCellClick}
          onSelectionChange={handleSelectionChange}
          className=""
          height="536.11px"
          enableVerticalScroll={true}
          isDashboardTable={true}
          sortState={{ key: sortColumn, direction: sortDirection }}
          loading={loading}
        />
      )}
    </CardBody>
  );
};
