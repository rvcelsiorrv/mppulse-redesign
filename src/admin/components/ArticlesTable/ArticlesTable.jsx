import { useEffect, useState, useContext, useMemo } from "react";
import axios from "axios";
import { ShopContext } from "../../providers/ShopContext.jsx";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import { ArticlesTableData } from "../../api/ArticlesTableData";
import { getSkuColumnsSettings } from "../../api/getSkuColumnsSettings";
import { showMessage } from "../../utils/notify.js";
import Button from "../Button";
import ColumnSettings from "../ColumnSettings/ColumnSettings";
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
        {!isCollapsed && (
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
      <ColumnSettings
        dndState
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
