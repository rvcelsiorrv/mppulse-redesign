import { useEffect, useState, useContext, useMemo } from "react";
import axios from "axios";
import { ShopContext } from "../../providers/ShopContext.jsx";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import { ArticlesTableData } from "../../api/ArticlesTableData";
import { getSkuColumnsSettings } from "../../api/getSkuColumnsSettings";
import { showMessage } from "../../utils/notify.js";
import Button from "../Button";
import TableSettingsModal from "../TableSettingsModal/TableSettingsModal";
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
  const [sortColumn, setSortColumn] = useState("sell_sum");
  const [sortDirection, setSortDirection] = useState("desc");
  const [columnsOrder, setColumnsOrder] = useState(null);
  const [fallbackColumnsOrder, setFallbackColumnsOrder] = useState(null);
  const [isPinningEnabled, setIsPinningEnabled] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [columnSettings, setColumnSettings] = useState({});
  const [serverSkuSettings, setServerSkuSettings] = useState(null);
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

          // Сохраняем порядок столбцов из данных как fallback
          if (allItems.length > 0) {
            setFallbackColumnsOrder(Object.keys(allItems[0]));
          }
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

  // Загрузка всех настроек столбцов из /v1/users/settings/sku
  useEffect(() => {
    let isCancelled = false;

    const fetchColumnsSettings = async () => {
      if (!userId) {
        setColumnsOrder(null);
        setColumnSettings({});
        return;
      }

      try {
        const settings = await getSkuColumnsSettings({
          userId,
          shopId: selectedShop,
        });

        if (!isCancelled) {
          // Порядок столбцов
          if (Array.isArray(settings?.columns) && settings.columns.length > 0) {
            setColumnsOrder(settings.columns);
          } else {
            setColumnsOrder(null);
          }

          // Настройки видимости и закрепления
          if (settings && settings.visibility && settings.locked) {
            const visibility = settings.visibility;
            const locked = settings.locked;
            // Создаем маппинг для всех столбцов из visibility
            // Это важно, чтобы знать, какие столбцы скрыты
            const mapped = Object.keys(visibility).reduce((acc, key) => {
              acc[key] = {
                visible: visibility[key] === true, // Явно проверяем true, false означает скрыт
                pinned: !!locked[key],
              };
              return acc;
            }, {});
            setColumnSettings(mapped);
            setServerSkuSettings(settings);
          } else {
            setColumnSettings({});
            setServerSkuSettings(null);
          }
        }
      } catch (error) {
        console.error("Ошибка при загрузке настроек столбцов:", error);
        // При ошибке сбрасываем настройки
        if (!isCancelled) {
          setColumnsOrder(null);
          setColumnSettings({});
          setServerSkuSettings(null);
        }
      }
    };

    fetchColumnsSettings();

    return () => {
      isCancelled = true;
    };
  }, [userId, selectedShop]);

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
        return "text-center !w-[64px] !min-w-[64px] !max-w-[64px] !px-4 !h-[49.38px]";
      case "sku":
      case "vendor_code":
        return "text-left min-w-[120px] !px-4 !h-[49.38px]";
      // Все остальные столбцы с одинаковой минимальной шириной
      default:
        return "text-center min-w-[120px] !px-4 !h-[49.38px]";
    }
  };

  // Настройки закрепления столбцов (объединяем существующую логику с настройками из модального окна)
  const mergedColumnSettings = useMemo(() => {
    // Если включено закрепление через кнопку, применяем его
    if (isPinningEnabled) {
      return {
        ...columnSettings,
        photo: {
          visible: columnSettings.photo?.visible !== false,
          pinned: true,
        },
        vendor_code: {
          visible: columnSettings.vendor_code?.visible !== false,
          pinned: true,
        },
      };
    }
    // Иначе используем настройки из модального окна
    return columnSettings;
  }, [isPinningEnabled, columnSettings]);

  // Динамическая генерация колонок на основе данных с сервера
  const columns = useMemo(() => {
    // Базовый порядок столбцов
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

    // Порядок столбцов берется из /v1/users/settings/sku (columnsOrder)
    // Если columnsOrder не загружен, используем fallback
    let orderToUse = columnsOrder;
    if (!orderToUse || orderToUse.length === 0) {
      // Fallback: используем порядок из данных
      orderToUse = fallbackColumnsOrder;
    }

    // Если и fallback нет, используем фиксированный порядок
    if (!orderToUse || orderToUse.length === 0) {
      orderToUse = fixedColumnOrder;
    }

    // Используем порядок из настроек или fallback
    let columnKeys = orderToUse.filter((key) =>
      columnTitles.hasOwnProperty(key)
    );

    // Добавляем любые дополнительные ключи, которых нет в порядке
    const allKeys = fixedColumnOrder.filter((key) =>
      columnTitles.hasOwnProperty(key)
    );
    const missingKeys = allKeys.filter((key) => !columnKeys.includes(key));
    columnKeys = [...columnKeys, ...missingKeys];

    // Фильтруем столбцы по видимости из настроек
    // Если visibility[key] === false, столбец скрыт
    const visibleColumns = columnKeys.filter((key) => {
      const setting = mergedColumnSettings[key];
      // Если настройка есть и visible === false, столбец скрыт
      // Если настройки нет, считаем столбец видимым по умолчанию
      return setting === undefined || setting.visible !== false;
    });

    // Генерируем столбцы в порядке из настроек /v1/users/settings/sku или fallback
    return visibleColumns.map((key) => ({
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
      titleCentered: false,
    }));
  }, [columnsOrder, fallbackColumnsOrder, mergedColumnSettings]);

  // Все столбцы для модального окна настроек (включая скрытые)
  const allColumnsForSettings = useMemo(() => {
    // Порядок столбцов берется из /v1/users/settings/sku (columnsOrder)
    // Фильтруем только те столбцы, которые есть в нашей таблице (columnTitles)
    let orderToUse = columnsOrder;
    if (!orderToUse || orderToUse.length === 0) {
      // Fallback: используем порядок из данных
      orderToUse = fallbackColumnsOrder;
    }

    // Если и fallback нет, используем все ключи из columnTitles
    if (!orderToUse || orderToUse.length === 0) {
      orderToUse = Object.keys(columnTitles);
    }

    // Фильтруем порядок, оставляя только столбцы, которые есть в нашей таблице
    // НЕ фильтруем по видимости - нужны все столбцы для настроек
    let columnKeys = (orderToUse || []).filter((key) =>
      columnTitles.hasOwnProperty(key)
    );

    // Добавляем столбцы из visibility, которые есть в columnTitles, но отсутствуют в порядке
    // Это важно, чтобы показать все столбцы, включая скрытые
    const allKeysFromTitles = Object.keys(columnTitles);
    const missingKeys = allKeysFromTitles.filter(
      (key) => !columnKeys.includes(key)
    );
    columnKeys = [...columnKeys, ...missingKeys];

    // Также добавляем столбцы из columnSettings (visibility), которые есть в columnTitles
    // Это гарантирует, что все столбцы с настройками видимости будут в списке
    const keysFromSettings = Object.keys(columnSettings).filter(
      (key) => columnTitles.hasOwnProperty(key) && !columnKeys.includes(key)
    );
    columnKeys = [...columnKeys, ...keysFromSettings];

    // Генерируем все столбцы (включая скрытые) для модального окна
    return columnKeys.map((key) => ({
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
      titleCentered: false,
    }));
  }, [columnsOrder, fallbackColumnsOrder, columnSettings]);

  // Обработчик сортировки (всегда клиентская, так как API возвращает все данные)
  const handleSort = (columnKey, direction) => {
    setSortColumn(columnKey);
    setSortDirection(direction);
  };

  // Обработчик клика по ячейке
  const handleCellClick = (row, column, rowIndex, colIndex) => {};

  // Обработчик выбора строк
  const handleSelectionChange = (selectedRows) => {};

  // Обработчик переключения закрепления столбцов
  const handlePinningToggle = () => {
    setIsPinningEnabled(!isPinningEnabled);
  };

  // Обработчик изменения настроек столбцов
  const handleColumnSettingsChange = async (newSettingsPayload) => {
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

    const settings =
      (newSettingsPayload && newSettingsPayload.settings) ||
      newSettingsPayload ||
      {};
    const nextOrder =
      (newSettingsPayload &&
        Array.isArray(newSettingsPayload.order) &&
        newSettingsPayload.order.filter(Boolean)) ||
      [];

    setColumnSettings(settings);
    if (nextOrder.length) {
      setColumnsOrder(nextOrder);
    }

    // Используем текущие columns для получения базового порядка
    const baseOrder =
      columns.length > 0
        ? columns.map((column) => column.key).filter(Boolean)
        : allData.length > 0
        ? Object.keys(allData[0])
        : fixedColumnOrder;

    const effectiveOrder =
      nextOrder.length > 0
        ? nextOrder
        : columnsOrder && columnsOrder.length > 0
        ? columnsOrder
        : baseOrder;

    const keysForPayload = Array.from(
      new Set([...effectiveOrder, ...fixedColumnOrder])
    );

    const visibility = keysForPayload.reduce((acc, key) => {
      acc[key] = settings[key]?.visible !== false;
      return acc;
    }, {});
    const locked = keysForPayload.reduce((acc, key) => {
      acc[key] = !!settings[key]?.pinned;
      return acc;
    }, {});

    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
      const uid = userInfo?.id;
      await axios.post(
        `${import.meta.env.VITE_BASE_URL}/v1/users/settings/sku`,
        {
          columns: keysForPayload,
          visibility,
          locked,
        },
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
            "Content-Type": "application/json",
          },
          params: {
            ...(uid ? { user_id: uid } : {}),
            ...(selectedShop ? { shop_id: selectedShop } : {}),
          },
        }
      );
    } catch (e) {
      console.error("Ошибка при сохранении настроек столбцов:", e);
    }
  };

  const handleDownloadExcel = () => {
    showMessage("info", "Функция в разработке");
  };

  const handleSettingsClick = () => {
    setIsSettingsOpen(true);
  };

  return (
    <CardBody>
      <style>
        {`
          /* Высота строки заголовков закрепленных столбцов для ArticlesTable */
          .articles-table-wrapper .data-table-th-pinned {
            height: 45.5px !important;
            min-height: 45.5px !important;
          }
        `}
      </style>
      <div
        className={`flex gap-2 max-[445px]:items-start items-center max-[445px]:flex-col justify-between ${
          isCollapsed ? "mb-0" : "mb-[15px]"
        }`}
      >
        <div className="flex items-center gap-[18px]">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="py-1 transition-colors cursor-pointer flex items-center justify-center"
            title={isCollapsed ? "Развернуть таблицу" : "Свернуть таблицу"}
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`transition-transform ${
                isCollapsed ? "rotate-180" : ""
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
          <div className="text-[#1F2A44] text-[20px] font-medium leading-[20.3px]">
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
        {!isCollapsed && (
          <div className="flex items-center gap-4 max-[445px]:w-full bg-[#f5f8fb] rounded-[10px]">
            {/* <div
              className="cursor-pointer flex items-center gap-2"
              onClick={handleDownloadExcel}
            >
              <svg
                width="20"
                height="16"
                viewBox="0 0 20 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g clip-path="url(#clip0_1_234)">
                  <path
                    d="M13.2139 0.756903H4.93691C4.40568 0.756903 3.97336 1.18813 3.97336 1.72078V15.0109C3.97336 15.0289 3.97336 15.0489 3.97612 15.0661C3.97889 15.1117 3.98373 15.1572 3.99411 15.2C3.55141 15.1144 3.21525 14.7232 3.21525 14.254L3.21387 0.963882C3.21387 0.43123 3.64618 0 4.17742 0H12.5153L13.2139 0.756903Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M16.5125 3.50107L13.1283 0.0400235C13.1017 0.0128891 13.0678 0 13.0311 0H4.34891C3.72233 0 3.21387 0.47892 3.21387 1.07181V14.1384C3.21387 14.679 3.64023 15.1281 4.19335 15.2C4.17751 15.1579 4.16454 15.1132 4.15662 15.0684C4.14582 15.0263 4.14078 14.9816 4.1379 14.9368C3.75835 14.8473 3.47675 14.5223 3.47675 14.1377L3.47747 1.07183C3.47747 0.615292 3.86998 0.248296 4.34965 0.248296H12.9728L13.5785 0.868315H13.8205L16.5465 3.65713L16.5472 3.58522C16.5472 3.55266 16.5334 3.52278 16.5125 3.50107Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M16.2462 15.9999H5.18308C4.55646 15.9999 4.04796 15.5193 4.04796 14.9288L4.04724 1.87113C4.04724 1.28137 4.55574 0.800049 5.18236 0.800049H13.8644C13.9011 0.800049 13.9357 0.814963 13.9616 0.840045L17.346 4.29874C17.3669 4.32111 17.3806 4.35094 17.3806 4.3828V14.929C17.3813 15.5187 16.8728 16 16.2462 16L16.2462 15.9999ZM5.18308 1.04749C4.70122 1.04749 4.31084 1.41694 4.31084 1.87046V14.9281C4.31084 15.3816 4.7005 15.7511 5.18308 15.7511H16.2462C16.7281 15.7511 17.1185 15.3816 17.1185 14.9281L17.1178 4.43159L13.8067 1.04752L5.18308 1.04749Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M16.5472 4.00005L13.9334 3.96805C13.5338 3.96366 13.2139 3.67194 13.2139 3.31437L13.2573 0.800049L16.5472 4.00005Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M17.2314 4.80002L14.1945 4.76271C13.6534 4.75759 13.2139 4.35304 13.2139 3.86655L13.2642 0.931517C13.2642 0.878112 13.3032 0.826905 13.3593 0.808615C13.4162 0.789595 13.482 0.802763 13.5234 0.842998L17.3409 4.57546C17.3823 4.6157 17.3913 4.67202 17.3677 4.71958C17.3442 4.77079 17.2907 4.80002 17.2314 4.80002ZM13.556 1.27094L13.5113 3.86869C13.5113 4.20813 13.82 4.49197 14.2002 4.49491L16.8894 4.5271L13.556 1.27094Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M13.1368 8.95723L10.7067 12.5874C10.5174 12.8709 10.0789 12.8709 9.88956 12.5874L7.45662 8.95723C7.25234 8.6524 7.48386 8.25136 7.86518 8.25136H8.764V4.45788C8.764 4.20537 8.98054 4 9.24677 4H11.3433C11.6095 4 11.8261 4.20537 11.8261 4.45788V8.2507H12.7249C13.1116 8.2507 13.3432 8.65242 13.1368 8.95723Z"
                    fill="#6C7A99"
                  />
                </g>
                <defs>
                  <clipPath id="clip0_1_234">
                    <rect width="20" height="16" fill="white" />
                  </clipPath>
                </defs>
              </svg>
              <p className="text-[14px] font-light text-[#293452]">
                Скачать <span className="text-[#6C7A99]">(xls)</span>
              </p>
            </div>
            <div className="bg-[#CDD4E5] h-[27px] w-[1px]"></div> */}
            <div
              className="flex items-center gap-[10px] px-[16.3px] py-[12.5px] rounded-[10px] cursor-pointer transition-all duration-300 ease-in-out hover:bg-[#3366FF] group relative filter-btn-wrapper"
              onClick={handleSettingsClick}
            >
              <style>{`
                .filter-btn-wrapper:hover svg circle[fill="#3F6BE8"] {
                  fill: white !important;
                  transition: fill 0.3s ease-in-out;
                }
                .filter-btn-wrapper:hover svg circle[stroke="#6C7A99"] {
                  stroke: white !important;
                  transition: stroke 0.3s ease-in-out;
                }
                .filter-btn-wrapper:hover svg rect[fill="#6C7A99"] {
                  fill: white !important;
                  transition: fill 0.3s ease-in-out;
                }
              `}</style>
              <svg
                width="17"
                height="16"
                viewBox="0 0 17 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="13.5" cy="3.5" r="3.5" fill="#3F6BE8" />
                <circle cx="3.5" cy="12.5" r="3" stroke="#6C7A99" />
                <rect y="3" width="8" height="1" rx="0.5" fill="#6C7A99" />
                <rect
                  x="9"
                  y="12"
                  width="8"
                  height="1"
                  rx="0.5"
                  fill="#6C7A99"
                />
              </svg>
              <p className="text-[14px] font-light text-[#293452] transition-colors duration-300 ease-in-out group-hover:text-white">
                Фильтр таблицы
              </p>
            </div>
            {/* <Button
                      name="Настройка таблицы"
                      onClick={() => setIsSettingsOpen(true)}
                      className="max-[445px]:w-full w-[160px]"
                      height="36px"
                      fontSize="12px"
                      isHover={true}
                      isActive={false}
                    /> */}
            {/* <Button
                      name={
                        isPinningEnabled ? "Открепить столбцы" : "Закрепить столбцы"
                      }
                      className="w-[160px] max-[445px]:w-full"
                      height="36px"
                      fontSize="12px"
                      isHover={true}
                      isActive={isPinningEnabled}
                      onClick={handlePinningToggle}
                    /> */}
          </div>
        )}
      </div>
      {!isCollapsed && (
        <div className="articles-table-wrapper">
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
            columnSettings={mergedColumnSettings}
            loading={loading}
          />
        </div>
      )}

      {/* Модальное окно настроек */}
      <TableSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        columns={allColumnsForSettings}
        onColumnSettingsChange={handleColumnSettingsChange}
        initialSettings={columnSettings}
        columnsOrder={columnsOrder || []}
      />
    </CardBody>
  );
};
