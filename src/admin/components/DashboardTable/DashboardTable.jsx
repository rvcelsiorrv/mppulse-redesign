import { useEffect, useState, useContext, useMemo } from "react";
import axios from "axios";
import { ShopContext } from "../../providers/ShopContext.jsx";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import { DashboardTableData } from "../../api/DashboardTableData";
import { getAbcColumnsSettings } from "../../api/getAbcColumnsSettings";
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

export const DashboardTable = ({
  startDate,
  endDate,
  clientSideSort = false,
}) => {
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState(null);
  const [columnsOrder, setColumnsOrder] = useState(null);
  const [fallbackColumnsOrder, setFallbackColumnsOrder] = useState(null);
  const [isPinningEnabled, setIsPinningEnabled] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [columnSettings, setColumnSettings] = useState({});
  const [serverAbcSettings, setServerAbcSettings] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_TABLE, false)
  );

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.DASHBOARD_TABLE, isCollapsed);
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
        setTableData([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await DashboardTableData({
          userId,
          shopId: selectedShop,
          perPage: itemsPerPage,
          currentPage,
          // Если включена клиентская сортировка, не передаем параметры сортировки на сервер
          filterColumn: clientSideSort ? null : sortColumn,
          filterType: clientSideSort ? null : sortDirection,
        });

        const items = Array.isArray(response?.items) ? response.items : [];

        const resolvedPerPage =
          typeof response?.per_page === "number" && response.per_page > 0
            ? response.per_page
            : itemsPerPage;

        const resolvedCurrentPage =
          typeof response?.current_page === "number" &&
          response.current_page > 0
            ? response.current_page
            : currentPage;

        const responseTotal =
          typeof response?.total_items === "number"
            ? response.total_items
            : typeof response?.total === "number"
            ? response.total
            : typeof response?.total_count === "number"
            ? response.total_count
            : typeof response?.count === "number"
            ? response.count
            : resolvedPerPage * (resolvedCurrentPage - 1) + items.length;

        const responseTotalPages =
          typeof response?.total_pages === "number" && response.total_pages > 0
            ? response.total_pages
            : Math.max(
                1,
                Math.ceil(
                  (responseTotal || items.length) / (resolvedPerPage || 1)
                )
              );

        if (!isCancelled) {
          setTableData(items);
          setItemsPerPage(resolvedPerPage);
          setTotalItems(responseTotal);
          setTotalPages(responseTotalPages);

          // Сохраняем порядок столбцов из ответа как fallback на случай, если настройки не загрузятся
          // Основной порядок все равно берется из /v1/users/settings/abc
          if (Array.isArray(response?.columns) && response.columns.length > 0) {
            setFallbackColumnsOrder(response.columns);
          } else if (items.length > 0) {
            // Если columns нет в ответе, используем порядок ключей из первого элемента как fallback
            setFallbackColumnsOrder(Object.keys(items[0]));
          }

          if (resolvedCurrentPage !== currentPage) {
            setCurrentPage(resolvedCurrentPage);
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
  }, [
    selectedShop,
    currentPage,
    itemsPerPage,
    startDate,
    endDate,
    userId,
    sortColumn,
    sortDirection,
    clientSideSort,
  ]);

  // Загрузка порядка столбцов из /v1/users/settings/abc
  // Это ЕДИНСТВЕННЫЙ источник порядка столбцов
  useEffect(() => {
    let isCancelled = false;

    const fetchColumnsSettings = async () => {
      if (!userId) {
        setColumnsOrder(null);
        return;
      }

      try {
        const settings = await getAbcColumnsSettings({
          userId,
          shopId: selectedShop,
        });

        if (!isCancelled) {
          // Порядок столбцов берется ТОЛЬКО из этой ручки
          if (Array.isArray(settings?.columns) && settings.columns.length > 0) {
            setColumnsOrder(settings.columns);
          } else {
            // Если настройки пустые, сбрасываем порядок
            setColumnsOrder(null);
          }
        }
      } catch (error) {
        console.error("Ошибка при загрузке настроек столбцов:", error);
        // При ошибке сбрасываем порядок, чтобы не использовать старый
        if (!isCancelled) {
          setColumnsOrder(null);
        }
      }
    };

    fetchColumnsSettings();

    return () => {
      isCancelled = true;
    };
  }, [userId, selectedShop]);

  // Загружаем настройки видимости/закрепления столбцов из /v1/users/me
  useEffect(() => {
    const fetchAbcSettings = async () => {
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

        const settings = meResponse?.data?.settings_abc || null;
        setServerAbcSettings(settings);

        if (settings && settings.visibility && settings.locked) {
          const visibility = settings.visibility;
          const locked = settings.locked;
          const mapped = Object.keys(visibility).reduce((acc, key) => {
            acc[key] = {
              visible: visibility[key] !== false,
              pinned: !!locked[key],
            };
            return acc;
          }, {});
          setColumnSettings(mapped);
          if (Array.isArray(settings.columns) && settings.columns.length) {
            setColumnsOrder(settings.columns);
          }
        }
      } catch (e) {
        // no-op, оставляем локальные настройки
      }
    };

    fetchAbcSettings();
  }, [selectedShop]);

  useEffect(() => {
    setCurrentPage(1);
    setTotalItems(0);
    setTotalPages(1);
    // Не сбрасываем fallbackColumnsOrder при изменении фильтров,
    // чтобы он оставался доступным как fallback, если настройки не загрузятся
    // columnsOrder перезагружается автоматически при изменении selectedShop через useEffect выше
  }, [selectedShop, startDate, endDate]);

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
    sku: "Артикул WB",
    vendor_code: "Артикул",
    sales: "Продажи ₽",
    profit: "Прибыль ₽",
    revenue_share: "Доля выручки %",
    profit_share: "Доля прибыли %",
    turnover: "Оборачиваемость",
    abc_profit: "ABC прибыль",
    abc_revenue: "ABC выручка",
    abc_marginality: "ABC маржинальность",
    abc_roi: "ABC ROI",
    abc_total: "ABC итог",
  };

  // Определение, какие столбцы сортируемые
  const sortableColumns = [
    "vendor_code",
    "sales",
    "profit",
    "revenue_share",
    "profit_share",
    "turnover",
    "abc_profit",
    "abc_revenue",
    "abc_marginality",
    "abc_roi",
    "abc_total",
  ];

  // Определение рендереров для специальных столбцов
  const getColumnRender = (key) => {
    switch (key) {
      case "photo":
        return (value, row) =>
          value ? (
            <img
              src={value}
              alt={row?.vendor_code || row?.sku || "Фото товара"}
              className="w-10 h-10 object-cover rounded"
            />
          ) : (
            <div className="text-[12px] text-[#6C7A99]">—</div>
          );
      case "sku":
        return (value) => (
          <div className="text-[12px] flex justify-start">{value ?? "—"}</div>
        );
      case "sales":
      case "profit":
        return (value) => (
          <span className="text-[12px] flex justify-start">
            {formatCurrency(value)}
          </span>
        );
      case "revenue_share":
      case "profit_share":
        return (value) => (
          <span className="text-[12px] flex justify-start">
            {formatPercent(value)}
          </span>
        );
      case "abc_profit":
      case "abc_revenue":
      case "abc_marginality":
      case "abc_roi":
      case "abc_total":
        return renderAbcValue;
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
        return "text-center min-w-[80px] !px-6 !h-[49.38px]";
      case "sku":
        return "text-left min-w-[124px] !px-4 !h-[49.38px]";
      case "vendor_code":
      case "sales":
      case "profit":
        return "text-center min-w-[120px] !px-4 !h-[49.38px]";
      case "revenue_share":
      case "profit_share":
        return "text-center min-w-[130px] !px-4 !h-[49.38px]";
      case "turnover":
        return "text-center min-w-[130px] !px-4 !h-[49.38px]";
      case "abc_profit":
      case "abc_revenue":
      case "abc_roi":
      case "abc_total":
        return "text-center min-w-[120px] !px-4 !h-[49.38px]";
      case "abc_marginality":
        return "text-center min-w-[150px] !px-4 !h-[49.38px]";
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
    if (!tableData || tableData.length === 0) {
      return [];
    }

    // Порядок столбцов берется из /v1/users/settings/abc (columnsOrder)
    // Если columnsOrder не загружен, используем fallback из ответа /abc-analysis
    let orderToUse = columnsOrder;
    if (!orderToUse || orderToUse.length === 0) {
      // Fallback: используем порядок из ответа /abc-analysis
      orderToUse = fallbackColumnsOrder;
    }

    // Если и fallback нет, используем порядок ключей из первого элемента
    if (!orderToUse || orderToUse.length === 0) {
      if (tableData[0]) {
        orderToUse = Object.keys(tableData[0]);
      } else {
        return [];
      }
    }

    // Используем порядок из настроек или fallback
    let columnKeys = orderToUse.filter(
      (key) => tableData[0] && key in tableData[0]
    );

    // Добавляем любые дополнительные ключи, которых нет в порядке
    const allKeys = Object.keys(tableData[0]);
    const missingKeys = allKeys.filter((key) => !columnKeys.includes(key));
    columnKeys = [...columnKeys, ...missingKeys];

    // Фильтруем столбцы по видимости из настроек
    // Если visibility[key] === false, столбец скрыт
    // Временно скрываем столбец "Оборачиваемость" (turnover)
    const visibleColumns = columnKeys.filter((key) => {
      // Временно скрываем столбец turnover
      if (key === "turnover") {
        return false;
      }
      const setting = mergedColumnSettings[key];
      // Если настройка есть и visible === false, столбец скрыт
      // Если настройки нет, считаем столбец видимым по умолчанию
      return setting === undefined || setting.visible !== false;
    });

    // Генерируем столбцы в порядке из настроек /v1/users/settings/abc или fallback
    return visibleColumns.map((key) => ({
      key,
      title: (
        <div className="text-[12px] font-medium">
          {columnTitles[key] || key}
        </div>
      ),
      sortable: sortableColumns.includes(key),
      cellClassName: getColumnClassName(key),
      render: getColumnRender(key),
      titleCentered: key === "photo",
    }));
  }, [tableData, columnsOrder, fallbackColumnsOrder, mergedColumnSettings]);

  // Все столбцы для модального окна настроек (включая скрытые)
  const allColumnsForSettings = useMemo(() => {
    // Порядок столбцов берется из /v1/users/settings/abc (columnsOrder)
    let orderToUse = columnsOrder;
    if (!orderToUse || orderToUse.length === 0) {
      // Fallback: используем порядок из ответа /abc-analysis
      orderToUse = fallbackColumnsOrder;
    }

    // Если и fallback нет, используем все ключи из columnTitles
    if (!orderToUse || orderToUse.length === 0) {
      orderToUse = Object.keys(columnTitles);
    }

    // Фильтруем порядок, оставляя только столбцы, которые есть в columnTitles
    // НЕ фильтруем по видимости - нужны все столбцы для настроек
    let columnKeys = (orderToUse || []).filter((key) =>
      columnTitles.hasOwnProperty(key)
    );

    // Добавляем столбцы из columnTitles, которые отсутствуют в порядке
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

    // Если есть данные, добавляем столбцы из данных, которых нет в columnTitles
    if (tableData && tableData.length > 0) {
      const dataKeys = Object.keys(tableData[0]);
      const missingDataKeys = dataKeys.filter(
        (key) => !columnKeys.includes(key) && !columnTitles.hasOwnProperty(key)
      );
      columnKeys = [...columnKeys, ...missingDataKeys];
    }

    // Генерируем все столбцы (включая скрытые) для модального окна
    return columnKeys.map((key) => ({
      key,
      title: (
        <div className="text-[12px] font-medium">
          {columnTitles[key] || key}
        </div>
      ),
      sortable: sortableColumns.includes(key),
      cellClassName: getColumnClassName(key),
      render: getColumnRender(key),
      titleCentered: key === "photo",
    }));
  }, [columnsOrder, fallbackColumnsOrder, columnSettings, tableData]);

  // Обработчик сортировки
  const handleSort = (columnKey, direction) => {
    // Если включена клиентская сортировка, не обновляем состояние для серверной сортировки
    if (!clientSideSort) {
      setSortColumn(columnKey);
      setSortDirection(direction);
      setCurrentPage(1);
    }
    // При клиентской сортировке DataTable обработает сортировку самостоятельно
  };

  // Обработчик клика по ячейке
  const handleCellClick = (row, column, rowIndex, colIndex) => {};

  // Обработчик выбора строк
  const handleSelectionChange = (selectedRows) => {};

  const handleDownloadExcel = async () => {
    const loadingKey = "abc-excel-loading";
    showMessage("loading", "Загрузка...", { key: loadingKey, duration: 0 });

    if (!userId) {
      showMessage("error", "Не найден идентификатор пользователя.", {
        key: loadingKey,
      });
      return;
    }

    if (!tableData || tableData.length === 0) {
      showMessage("warning", "Нет данных для экспорта", { key: loadingKey });
      return;
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/excel/generate`,
        {
          type: "abc",
          user_id: userId,
          shop_id: selectedShop,
          payload: tableData,
        },
        {
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "abc_analysis.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      showMessage("success", "Файл успешно скачан", { key: loadingKey });
    } catch (error) {
      showMessage("error", "Ошибка при скачивании файла", { key: loadingKey });
    }
  };

  const paginationConfig = useMemo(
    () => ({
      currentPage,
      itemsPerPage,
      totalItems,
      totalPages,
      serverSide: true,
      onPageChange: (page) => setCurrentPage(page),
      onItemsPerPageChange: (value) => {
        setItemsPerPage(value);
        setCurrentPage(1);
      },
    }),
    [currentPage, itemsPerPage, totalItems, totalPages]
  );

  // Обработчик переключения закрепления столбцов
  const handlePinningToggle = () => {
    setIsPinningEnabled(!isPinningEnabled);
  };

  // Обработчик изменения настроек столбцов
  const handleColumnSettingsChange = async (newSettingsPayload) => {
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

    // Используем все столбцы (включая скрытые) для базового порядка
    // Это гарантирует, что все столбцы будут сохранены в настройках
    // Сначала пробуем использовать все столбцы из columnTitles и данных
    const allPossibleKeys = Array.from(
      new Set([
        ...Object.keys(columnTitles),
        ...(tableData.length > 0 ? Object.keys(tableData[0]) : []),
        ...Object.keys(settings),
      ])
    );

    const baseOrder =
      allColumnsForSettings.length > 0
        ? allColumnsForSettings.map((column) => column.key).filter(Boolean)
        : allPossibleKeys;

    const effectiveOrder =
      nextOrder.length > 0
        ? nextOrder
        : columnsOrder && columnsOrder.length > 0
        ? columnsOrder
        : baseOrder;

    const keysForPayload = Array.from(
      new Set([...effectiveOrder, ...baseOrder])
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
        `${import.meta.env.VITE_BASE_URL}/v1/users/settings/abc`,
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
            ABC-анализ за 30 дней
          </div>
          {!isCollapsed && (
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
          )}
        </div>
        {!isCollapsed && (
          <div className="flex gap-2 max-[445px]:w-full">
            <Button
              name="Настройка таблицы"
              onClick={() => setIsSettingsOpen(true)}
              className="max-[445px]:w-full w-[160px]"
              height="36px"
              fontSize="12px"
              isHover={true}
              isActive={false}
            />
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
        <DataTable
          data={tableData}
          columns={
            columnsOrder && columnsOrder.length > 0
              ? [
                  ...columnsOrder
                    .map((key) => columns.find((column) => column.key === key))
                    .filter(Boolean),
                  ...columns.filter(
                    (column) => !columnsOrder.includes(column.key)
                  ),
                ]
              : columns
          }
          header={<div>ABC-анализ</div>}
          footer={<div>Всего записей: {totalItems}</div>}
          onSort={handleSort}
          onCellClick={handleCellClick}
          // selectable={true}
          onSelectionChange={handleSelectionChange}
          className=""
          height="536.11px"
          enableVerticalScroll={true}
          isDashboardTable={true}
          pagination={paginationConfig}
          sortState={{ key: sortColumn, direction: sortDirection }}
          columnSettings={mergedColumnSettings}
          // clientSideSort={true}
          loading={loading}
        />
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

// const generateRandomData = (baseData) => {
//   return {
//     ...baseData,
//     revenue: Math.floor(Math.random() * 5000000) + 1000000,
//     profit: Math.floor(Math.random() * 1500000) + 300000,
//     margin: Math.floor(Math.random() * 40) + 15,
//     views: Math.floor(Math.random() * 200000) + 50000,
//     clicks: Math.floor(Math.random() * 40000) + 10000,
//     ctr: Math.floor(Math.random() * 30) + 10,
//     cpc: Math.floor(Math.random() * 100) + 20,
//     cpm: Math.floor(Math.random() * 2000) + 500,
//     roas: Math.random() * 5 + 1,
//     roi: Math.floor(Math.random() * 400) + 100,
//     lifetime: Math.floor(Math.random() * 2000) + 500,
//   };
// };

//  const baseData = [
//     {
//       id: 1,
//       wbArticle: "222891855",
//       sellerArticle: "ART-855",
//       sales: "4,500,00 ₽",
//       profit: "32,530,40 ₽",
//       logistics: "4,500,00 ₽",
//       storage: "32,530,40 ₽",
//       advertising: "4,500,00 ₽",
//       roi: "32%",
//       profitability: "32%",
//     },
//     {
//       id: 2,
//       wbArticle: "223024368",
//       sellerArticle: "ART-445",
//       sales: "45,343,33 ₽",
//       profit: "4,342,33 ₽",
//       logistics: "45,343,33 ₽",
//       storage: "4,342,33 ₽",
//       advertising: "45,343,33 ₽",
//       roi: "2%",
//       profitability: "2%",
//     },
//     {
//       id: 3,
//       wbArticle: "267566502",
//       sellerArticle: "ART-433",
//       sales: "0,00 ₽",
//       profit: "0,00 ₽",
//       logistics: "0,00 ₽",
//       storage: "0,00 ₽",
//       advertising: "0,00 ₽",
//       roi: "0%",
//       profitability: "0%",
//     },
//     {
//       id: 4,
//       wbArticle: "287183266",
//       sellerArticle: "ART-954",
//       sales: "433 323,03 ₽",
//       profit: "1,000,32 ₽",
//       logistics: "433 323,03 ₽",
//       storage: "1,000,32 ₽",
//       advertising: "433 323,03 ₽",
//       roi: "65%",
//       profitability: "65%",
//     },
//     {
//       id: 5,
//       wbArticle: "223024368",
//       sellerArticle: "ART-387",
//       sales: "0,00 ₽",
//       profit: "0,00 ₽",
//       logistics: "0,00 ₽",
//       storage: "0,00 ₽",
//       advertising: "0,00 ₽",
//       roi: "0%",
//       profitability: "0%",
//     },
//     {
//       id: 6,
//       wbArticle: "222891855",
//       sellerArticle: "ART-258",
//       sales: "0,00 ₽",
//       profit: "0,00 ₽",
//       logistics: "0,00 ₽",
//       storage: "0,00 ₽",
//       advertising: "0,00 ₽",
//       roi: "0%",
//       profitability: "0%",
//     },
//     {
//       id: 7,
//       wbArticle: "223024368",
//       sellerArticle: "ART-123",
//       sales: "4,500,00 ₽",
//       profit: "32,530,40 ₽",
//       logistics: "4,500,00 ₽",
//       storage: "32,530,40 ₽",
//       advertising: "4,500,00 ₽",
//       roi: "32%",
//       profitability: "32%",
//     },
//     {
//       id: 8,
//       wbArticle: "267566502",
//       sellerArticle: "ART-954",
//       sales: "45,343,33 ₽",
//       profit: "4,342,33 ₽",
//       logistics: "45,343,33 ₽",
//       storage: "4,342,33 ₽",
//       advertising: "45,343,33 ₽",
//       roi: "2%",
//       profitability: "2%",
//     },
//     {
//       id: 9,
//       wbArticle: "267566502",
//       sellerArticle: "ART-387",
//       sales: "0,00 ₽",
//       profit: "0,00 ₽",
//       logistics: "0,00 ₽",
//       storage: "0,00 ₽",
//       advertising: "0,00 ₽",
//       roi: "0%",
//       profitability: "0%",
//     },
//     {
//       id: 10,
//       wbArticle: "287183266",
//       sellerArticle: "ART-258",
//       sales: "433 323,03 ₽",
//       profit: "1,000,32 ₽",
//       logistics: "433 323,03 ₽",
//       storage: "1,000,32 ₽",
//       advertising: "433 323,03 ₽",
//       roi: "65%",
//       profitability: "65%",
//     },
//     {
//       id: 11,
//       wbArticle: "223024368",
//       sellerArticle: "ART-123",
//       sales: "45,343,33 ₽",
//       profit: "4,342,33 ₽",
//       logistics: "45,343,33 ₽",
//       storage: "4,342,33 ₽",
//       advertising: "45,343,33 ₽",
//       roi: "2%",
//       profitability: "2%",
//     },
//     {
//       id: 12,
//       wbArticle: "287183266",
//       sellerArticle: "ART-258",
//       sales: "433 323,03 ₽",
//       profit: "1,000,32 ₽",
//       logistics: "433 323,03 ₽",
//       storage: "1,000,32 ₽",
//       advertising: "433 323,03 ₽",
//       roi: "65%",
//       profitability: "65%",
//     },
//   ];
