import React, { useContext, useEffect, useState, useMemo, useRef } from "react";
import { CardBody } from "../CardBody/CardBody";
import Button from "../Button";
import { HorizontalTable } from "./HorizontalTable";
import { VerticalTable } from "./VerticalTable";
import { getRnp } from "./getRnp";
import { useDateRange } from "../../providers/DateRangeContext";
import { getRnpByDate } from "./getRnpByDate";
import { getRnpPeriod } from "./getRnpPeriod";
import { ShopContext } from "../../providers/ShopContext";
import { useMediaQuery } from "react-responsive";
import { showMessage } from "../../utils/notify";
import { useArticles } from "../../providers/ArticlesContext";
import axios from "axios";

export const RnpTable = ({ sku }) => {
  const smScreen = useMediaQuery({ query: "(max-width: 768px)" });
  const [dataRnp, setDataRnp] = useState([]);
  const [loading, setLoading] = useState(false);
  const { dateRange } = useDateRange();
  const { selectedShop } = useContext(ShopContext);
  const { selectedArticles } = useArticles();

  // Состояние для переключения между видами таблицы
  const [viewMode, setViewMode] = useState("horizontal"); // 'horizontal' или 'vertical'

  // Состояние для настроек столбцов (только для вертикального режима)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [columnSettings, setColumnSettings] = useState({});
  const [serverRnpSettings, setServerRnpSettings] = useState(null);
  const [columnOrder, setColumnOrder] = useState([]);

  // Состояние для закрепления столбцов в горизонтальном режиме
  const [isHorizontalPinningEnabled, setIsHorizontalPinningEnabled] =
    useState(false);
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;

  // Мемоизируем ключи для зависимостей, чтобы избежать лишних вызовов
  const dateRangeKey = useMemo(() => {
    if (!dateRange || !dateRange.length) return "no-date";
    if (!dateRange[0]) return "no-date";
    if (!dateRange[1]) return dateRange[0].format("YYYY-MM-DD");
    return `${dateRange[0].format("YYYY-MM-DD")}_${dateRange[1].format(
      "YYYY-MM-DD"
    )}`;
  }, [dateRange]);

  // Мемоизируем selectedArticles для избежания лишних перерендеров
  const selectedArticlesKey = useMemo(() => {
    if (!selectedArticles || !Array.isArray(selectedArticles)) {
      return "";
    }
    if (selectedArticles.length === 0) {
      return "";
    }
    return [...selectedArticles].sort().join(",");
  }, [selectedArticles]);

  // Мемоизируем combinedKey чтобы избежать двойных вызовов
  const combinedParamsKey = useMemo(() => {
    return JSON.stringify({
      sku,
      dateRangeKey,
      selectedShop,
      selectedArticlesKey,
      userId,
    });
  }, [sku, dateRangeKey, selectedShop, selectedArticlesKey, userId]);

  // Ref для отслеживания активных запросов
  const activeRequestRef = useRef(null);
  const prevParamsRef = useRef("");
  const selectedArticlesRef = useRef(selectedArticles);
  const debounceTimerRef = useRef(null);

  // Обновляем ref при изменении selectedArticles
  useEffect(() => {
    selectedArticlesRef.current = selectedArticles;
  }, [selectedArticles]);

  useEffect(() => {
    // Используем мемоизированный ключ для сравнения
    if (prevParamsRef.current === combinedParamsKey) {
      return;
    }

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Сохраняем новый ключ сразу, чтобы предотвратить повторные вызовы
    prevParamsRef.current = combinedParamsKey;

    // Отменяем предыдущий запрос, если он существует
    if (activeRequestRef.current) {
      activeRequestRef.current.cancelled = true;
    }

    const fetchData = async () => {
      const currentRequest = { cancelled: false };
      activeRequestRef.current = currentRequest;

      setLoading(true);

      try {
        let data;

        // Используем dateRangeKey для определения типа запроса
        if (!dateRange || !dateRange.length || !dateRange[0]) {
          data = await getRnp(userId, sku, selectedShop);
        } else if (!dateRange[1]) {
          const formattedDate = dateRange[0].format("YYYY-MM-DD");
          data = await getRnpByDate(userId, sku, formattedDate, selectedShop);
        } else {
          const startDate = dateRange[0].format("YYYY-MM-DD");
          const endDate = dateRange[1].format("YYYY-MM-DD");

          // Логируем данные перед вызовом getRnpPeriod
          const storageKey = `selectedArticles_${
            selectedShop || "default"
          }_rnp`;
          const savedArticlesData = localStorage.getItem(storageKey);
          console.log("=== РНП: RnpTable - ПЕРЕД ВЫЗОВОМ getRnpPeriod ===");
          console.log("📊 Компонент: RnpTable");
          console.log("📥 selectedArticles из контекста:", selectedArticles);
          console.log(
            "📥 selectedArticlesRef.current:",
            selectedArticlesRef.current
          );
          console.log("💾 localStorage:", {
            storageKey,
            rawData: savedArticlesData,
          });
          console.log("📅 Даты:", { startDate, endDate });
          console.log("🏪 Магазин:", selectedShop);
          // console.log("🔑 SKU:", sku);
          console.log("👤 User ID:", userId);
          console.log("📋 Параметры для getRnpPeriod:", {
            userId,
            sku,
            startDate,
            endDate,
            selectedShop,
            selectedArticles: selectedArticlesRef.current,
          });
          console.log("============================================");

          data = await getRnpPeriod(
            userId,
            sku,
            startDate,
            endDate,
            selectedShop,
            selectedArticlesRef.current
          );
        }

        // Only update state if this specific request hasn't been cancelled
        if (!currentRequest.cancelled && data) {
          setDataRnp(data);
        }
      } catch (error) {
        // Ошибка обрабатывается, но состояние загрузки все равно нужно сбросить
      } finally {
        if (!currentRequest.cancelled) {
          setLoading(false);
        }
      }
    };

    // Добавляем дебаунсинг для запросов
    debounceTimerRef.current = setTimeout(() => {
      fetchData();
    }, 300);

    // Cleanup function
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (activeRequestRef.current) {
        activeRequestRef.current.cancelled = true;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combinedParamsKey]);

  // Загружаем настройки видимости/закрепления столбцов из /v1/users/me
  useEffect(() => {
    const fetchRnpSettings = async () => {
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

        const settings = meResponse?.data?.settings_rnp || null;
        setServerRnpSettings(settings);

        if (settings) {
          const visibility = settings.visibility || {};
          const locked = settings.locked || {};
          const orderFromServer = Array.isArray(settings.columns)
            ? settings.columns.filter(Boolean)
            : [];

          if (orderFromServer.length) {
            setColumnOrder(orderFromServer);
          }

          const aggregatedKeys = Array.from(
            new Set([
              ...orderFromServer,
              ...Object.keys(visibility),
              ...Object.keys(locked),
            ])
          );

          if (aggregatedKeys.length) {
            const mapped = aggregatedKeys.reduce((acc, key) => {
              acc[key] = {
                visible: visibility[key] !== false,
                pinned: !!locked[key],
              };
              return acc;
            }, {});
            setColumnSettings(mapped);
          }
        }
      } catch (e) {
        // no-op, оставляем локальные настройки
      }
    };

    fetchRnpSettings();
  }, [selectedShop, userId]);

  const handleDownloadExcel = async () => {
    if (smScreen) {
      showMessage("warning", "Недоступно на мобильных устройствах");
      return;
    }
    const loadingKey = "excel-loading";
    showMessage("loading", "Загрузка...", { key: loadingKey, duration: 0 });

    if (!dataRnp || !dataRnp.length) {
      showMessage("warning", "Нет данных для экспорта", { key: loadingKey });
      return;
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/excel/generate`,
        {
          type: "rnp",
          user_id: userId,
          shop_id: selectedShop,
          payload: dataRnp,
        },
        {
          responseType: "blob",
        }
      );

      // Создаём ссылку и скачиваем blob
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "rnp_data.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      showMessage("success", "Файл успешно скачан", { key: loadingKey });
    } catch (error) {
      showMessage("error", "Ошибка при скачивании файла", { key: loadingKey });
    }
  };

  // Обработчики для переключения режимов
  const handleViewModeChange = (mode) => {
    setViewMode(mode);
  };

  // Обработчики для настроек столбцов
  const handleSettingsToggle = (isOpen) => {
    setIsSettingsOpen(isOpen);
  };

  const handleColumnSettingsChange = async ({
    settings: newSettings = {},
    order: newOrder = [],
  }) => {
    const nextSettings = newSettings || {};
    const normalizedOrder = Array.isArray(newOrder)
      ? newOrder.filter((key) => key in nextSettings)
      : [];

    const allKeys =
      normalizedOrder.length > 0
        ? [
            ...normalizedOrder,
            ...Object.keys(nextSettings).filter(
              (key) => !normalizedOrder.includes(key)
            ),
          ]
        : Object.keys(nextSettings);

    setColumnSettings(nextSettings);
    setColumnOrder(allKeys);

    // Готовим тело запроса: columns (список ключей), visibility и locked
    const visibility = allKeys.reduce((acc, key) => {
      acc[key] = nextSettings[key]?.visible !== false;
      return acc;
    }, {});
    const locked = allKeys.reduce((acc, key) => {
      acc[key] = !!nextSettings[key]?.pinned;
      return acc;
    }, {});

    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
      const uid = userInfo?.id;
      await axios.post(
        `${import.meta.env.VITE_BASE_URL}/v1/users/settings/rnp`,
        {
          columns: allKeys,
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
    } catch (e) {}
  };

  // Обработчик для переключения закрепления в горизонтальном режиме
  const handleHorizontalPinningToggle = () => {
    setIsHorizontalPinningEnabled(!isHorizontalPinningEnabled);
  };

  // Обработчики для таблиц
  const handleSort = (columnKey, direction) => {};

  const handleCellClick = (row, column, rowIndex, colIndex) => {};

  const handleSelectionChange = (selectedRows) => {};
  return (
    <div className="mb-[80px]">
      <CardBody className="pb-5">
        <div className="flex items-center gap-2 mb-[15px]">
          <div className="text-[#1F2A44] text-[14px] font-bold leading-[20.3px] ">
            Рука на пульсе (РНП)
          </div>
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
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M17.5 15V21M17.5 21L15 18.5M17.5 21L20 18.5"
                stroke="#3F6BE8"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        </div>
        <div
          className={`flex gap-3 justify-between mb-[20px] ${
            smScreen ? "flex-wrap" : ""
          }`}
        >
          <div className="flex gap-3 w-full">
            <div className="max-[768px]:w-full w-[112px]">
              <Button
                name="Горизонтально"
                width={"100%"}
                // width={smScreen ? "50%" : "112px"}
                height="36px"
                fontSize="12px"
                isHover={true}
                isActive={viewMode === "horizontal"}
                onClick={() => handleViewModeChange("horizontal")}
              />
            </div>
            <div className="max-[768px]:w-full w-[101px]">
              <Button
                name="Вертикально"
                width={"100%"}
                // width={smScreen ? "50%" : "101px"}
                height="36px"
                fontSize="12px"
                isHover={true}
                isActive={viewMode === "vertical"}
                onClick={() => handleViewModeChange("vertical")}
              />
            </div>
          </div>
          {viewMode === "vertical" && (
            <Button
              name="Настройка таблицы"
              width={smScreen ? "100%" : "160px"}
              height="36px"
              fontSize="12px"
              isHover={true}
              isActive={false}
              onClick={() => handleSettingsToggle(true)}
            />
          )}
          {viewMode === "horizontal" && (
            <Button
              name={
                isHorizontalPinningEnabled
                  ? "Открепить столбцы"
                  : "Закрепить столбцы"
              }
              width={smScreen ? "100%" : "160px"}
              height="36px"
              fontSize="12px"
              isHover={true}
              isActive={isHorizontalPinningEnabled}
              onClick={handleHorizontalPinningToggle}
            />
          )}
        </div>
        {viewMode === "horizontal" ? (
          <HorizontalTable
            onSort={handleSort}
            onCellClick={handleCellClick}
            onSelectionChange={handleSelectionChange}
            dataRnp={dataRnp}
            isPinningEnabled={isHorizontalPinningEnabled}
            loading={loading}
          />
        ) : (
          <VerticalTable
            onSort={handleSort}
            onCellClick={handleCellClick}
            onSelectionChange={handleSelectionChange}
            data={dataRnp}
            isSettingsOpen={isSettingsOpen}
            onSettingsToggle={handleSettingsToggle}
            columnSettings={columnSettings}
            onColumnSettingsChange={handleColumnSettingsChange}
            columnOrder={columnOrder}
            loading={loading}
          />
        )}
      </CardBody>
    </div>
  );
};
