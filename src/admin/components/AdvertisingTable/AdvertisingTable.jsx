import React, { useContext, useEffect, useState, useMemo } from "react";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import Button from "../Button";
import { showMessage } from "../../utils/notify";
import { advertisingMockData } from "../../assets/advertisingMocks";
import { ShopContext } from "../../providers/ShopContext";
import axios from "axios";
import { useMediaQuery } from "react-responsive";
import { Tooltip } from "antd";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";
import TableSettingsModal from "../TableSettingsModal/TableSettingsModal";

const formatLocaleNumber = (value, { defaultValue = 0, options } = {}) => {
  const resolvedValue = value ?? defaultValue;

  if (typeof resolvedValue === "number" && Number.isFinite(resolvedValue)) {
    return resolvedValue.toLocaleString("ru-RU", options);
  }

  return resolvedValue;
};

const AdvertisingTable = ({
  dataAdverts = [],
  onSortChange,
  loading = false,
  error = null,
  clientSideSort = false,
}) => {
  // Функция для генерации случайных данных

  const [tableData, setTableData] = useState(advertisingMockData);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [columnSettings, setColumnSettings] = useState({});
  const [serverAdvertsSettings, setServerAdvertsSettings] = useState(null);
  const [useMockData, setUseMockData] = useState(false);
  const [columnsOrder, setColumnsOrder] = useState([]);
  const [tooltips, setTooltips] = useState({});
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.ADVERTISING_TABLE, false)
  );

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.ADVERTISING_TABLE, isCollapsed);
  }, [isCollapsed]);

  const { selectedShop } = useContext(ShopContext);
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;
  const smScreen = useMediaQuery({ query: "(max-width: 768px)" });

  // Функция для проверки, является ли элемент объектом с тултипами
  const isTooltipObject = (element) => {
    return (
      element &&
      typeof element === "object" &&
      !Array.isArray(element) &&
      // Проверяем, что все значения - строки (это тултипы)
      Object.values(element).every(
        (val) => typeof val === "string" && val !== null
      ) &&
      // Проверяем, что ключ "date" содержит текст "Дата" (признак объекта с тултипами)
      element.date === "Дата"
    );
  };

  // Обновляем данные при изменении пропса
  useEffect(() => {
    if (!Array.isArray(dataAdverts) || dataAdverts.length === 0) {
      setTableData(dataAdverts);
      setTooltips({});
      return;
    }

    // Ищем объект с тултипами в любом месте массива
    const tooltipIndex = dataAdverts.findIndex(isTooltipObject);

    if (tooltipIndex !== -1) {
      // Найден объект с тултипами, отделяем его от данных
      const tooltipObject = dataAdverts[tooltipIndex];
      const dataWithoutTooltips = [
        ...dataAdverts.slice(0, tooltipIndex),
        ...dataAdverts.slice(tooltipIndex + 1),
      ];
      setTableData(dataWithoutTooltips);
      setTooltips(tooltipObject);
    } else {
      // Если объект с тултипами не найден, используем все данные
      setTableData(dataAdverts);
      setTooltips({});
    }
  }, [dataAdverts]);

  // Загружаем настройки видимости/закрепления столбцов из /v1/users/me
  useEffect(() => {
    const fetchAdvertsSettings = async () => {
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

        const settings = meResponse?.data?.settings_adverts || null;
        setServerAdvertsSettings(settings);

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

    fetchAdvertsSettings();
  }, [selectedShop]);

  // Базовые данные для генерации

  // Пример данных для таблицы
  // const [tableData, setTableData] = useState(dataAdverts);

  // Конфигурация колонок с динамическими тултипами
  const columns = useMemo(() => {
    const baseColumns = [
      // {
      //   key: "sku",
      //   titleCentered: false,
      //   title: (
      //     <div className="!text-left !flex !items-center !justify-start min-h-[41px]">
      //       Артикул WB
      //     </div>
      //   ),
      //   sortable: true,
      //   cellClassName: "text-left !px-4 !px-4 min-w-[146px]",
      //   render: (value) => (
      //     <div className="leading-[16px] text-[#1F2A44] text-[12px]">
      //       {value ?? "-"}
      //     </div>
      //   ),
      // },
      {
        key: "cluster",
        titleCentered: false,
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[41px]">
            Кластер
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[146px] max-w-[300px]",
        render: (value) => {
          const displayValue = value ?? "-";
          const handleClusterClick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (displayValue && displayValue !== "-") {
              const encodedCluster = encodeURIComponent(displayValue);
              const url = `https://www.wildberries.ru/catalog/0/search.aspx?search=${encodedCluster}`;
              window.open(url, "_blank", "noopener,noreferrer");
            }
          };
          return (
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
              getPopupContainer={() =>
                document.querySelector(".data-table-wrapper")
              }
              title={
                <div
                  // style={{ display: "flex", flexDirection: "column", gap: 4 }}
                  className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center"
                >
                  {displayValue}
                </div>
              }
            >
              <div
                className="truncate max-w-full leading-[16px] underline text-[#1F2A44] text-[12px] cursor-pointer"
                onClick={handleClusterClick}
              >
                {displayValue}
              </div>
            </Tooltip>
          );
        },
      },
      {
        key: "frequency",
        titleCentered: false,
        title: (
          <div className="!text-left !flex !items-start !justify-start">
            Частотность
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[110px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}</span>;
        },
      },
      {
        key: "visibility",
        titleCentered: false,
        title: (
          <div className="!text-left !flex !items-start !justify-start">
            Видимость, %
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[150px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}%</span>;
        },
      },
      {
        key: "average_position",
        titleCentered: false,
        title: (
          <div className="!text-left !flex !items-start !justify-start">
            Ср. позиция
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[110px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}</span>;
        },
      },
      {
        key: "open_card",
        titleCentered: false,
        title: (
          <div className="!text-left !flex !items-start !justify-start">
            Переходы
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[133px]",
        render: (value) => {
          // Проверяем, является ли значение валидной датой
          if (!value || value === "Invalid Date") {
            return <span>0</span>;
          }

          // Парсим дату в формате DD.MM.YYYY
          // const dateParts = value.split(".");
          // if (dateParts.length === 3) {
          //   const [day, month, year] = dateParts;
          //   const date = new Date(year, month - 1, day); // month - 1, так как месяцы в JS начинаются с 0

          //   // Проверяем, что дата валидна
          //   if (!isNaN(date.getTime())) {
          //     return <span>{date.toLocaleDateString("ru-RU")}</span>;
          //   }
          // }

          // // Если не удалось распарсить, пробуем стандартный способ
          // const date = new Date(value);
          // if (!isNaN(date.getTime())) {
          //   return <span>{date.toLocaleDateString("ru-RU")}</span>;
          // }

          return <span>{value}</span>;
        },
      },
      {
        key: "add_to_cart",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            Корзины
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[110px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}</span>;
        },
      },
      {
        key: "conversion_to_cart",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            В корзину (%)
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[133px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}%</span>;
        },
      },
      {
        key: "conversion_to_order",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            Из корзины (%)
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[143px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}%</span>;
        },
      },
      {
        key: "orders",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            Заказы
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[150px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}</span>;
        },
      },
      {
        key: "cr",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            CR
          </div>
        ),
        tooltip: "Информация о CR",
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue} %</span>;
        },
      },
      {
        key: "ctr",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            CTR
          </div>
        ),
        tooltip: "Информация о CTR",
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue} %</span>;
        },
      },
      {
        key: "views",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            Показы
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue}</span>;
        },
      },
      {
        key: "expenses",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            Расход
          </div>
        ),
        tooltip: "Информация о расходах",
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue} ₽</span>;
        },
      },
      {
        key: "cps",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            CPS
          </div>
        ),
        tooltip: "Информация о CPS",
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue} ₽</span>;
        },
      },
      {
        key: "cpo",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            CPO
          </div>
        ),
        tooltip: "Информация о CPO",
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue} ₽</span>;
        },
      },
      {
        key: "profit",
        titleCentered: false,
        title: (
          <div className="!text-left min-h-[41px] !flex !items-center !justify-start">
            Прибыль
          </div>
        ),
        tooltip: "Информация о прибыли",
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value) => {
          const displayValue = formatLocaleNumber(value);
          return <span>{displayValue} ₽</span>;
        },
      },
    ];

    // Обновляем тултипы для колонок, которые имеют поле tooltip
    return baseColumns.map((column) => {
      // Если у колонки есть поле tooltip и есть соответствующий тултип из ответа
      if (column.tooltip !== undefined && tooltips[column.key]) {
        return {
          ...column,
          tooltip: tooltips[column.key],
        };
      }
      return column;
    });
  }, [tooltips]);

  // Обработчик сортировки
  const handleSort = (columnKey, direction) => {
    // Если включена клиентская сортировка, не вызываем callback для серверной сортировки
    if (!clientSideSort && onSortChange) {
      onSortChange(columnKey, direction);
    }
    // При клиентской сортировке DataTable обработает сортировку самостоятельно
  };

  // Обработчик клика по ячейке
  const handleCellClick = (row, column, rowIndex, colIndex) => {};

  // Обработчик выбора строк
  const handleSelectionChange = (selectedRows) => {};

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

    const baseOrder = columns.map((column) => column.key).filter(Boolean);
    const effectiveOrder =
      nextOrder.length > 0
        ? nextOrder
        : columnsOrder.length > 0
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
        `${import.meta.env.VITE_BASE_URL}/v1/users/settings/adverts`,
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
    } catch (e) {}
  };

  // Обработчики пагинации
  const handlePageChange = (page) => {};

  const handleItemsPerPageChange = (itemsPerPage) => {};

  const handleDownloadExcel = async () => {
    if (smScreen) {
      showMessage("warning", "Недоступно на мобильных устройствах");
      return;
    }
    const loadingKey = "excel-loading";
    showMessage("loading", "Загрузка...", { key: loadingKey, duration: 0 });

    if (!tableData || !tableData.length) {
      showMessage("warning", "Нет данных для экспорта", { key: loadingKey });
      return;
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/excel/generate`,
        {
          type: "advert",
          user_id: userId,
          shop_id: selectedShop,
          payload: tableData,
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
      a.download = "advert_data.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      showMessage("success", "Файл успешно скачан", { key: loadingKey });
    } catch (error) {
      showMessage("error", "Ошибка при скачивании файла", { key: loadingKey });
    }
  };

  return (
    <div>
      <CardBody className="pb-5">
        <div
          className={`flex max-[470px]:flex-col max-[470px]:items-start max-[470px]:gap-2 items-center justify-between ${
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
              Статистика по кластерам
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
            <Button
              name="Настройка таблицы"
              onClick={() => setIsSettingsOpen(true)}
              className="max-[470px]:w-full w-[160px]"
              // width="160px"
              height="36px"
              fontSize="12px"
              isHover={true}
              isActive={false}
            />
          )}
        </div>
        {!isCollapsed && (
          <DataTable
            data={tableData}
            columns={[
              ...columnsOrder
                .map((key) => columns.find((column) => column.key === key))
                .filter(Boolean),
              ...columns.filter((column) => !columnsOrder.includes(column.key)),
            ]}
            header={<div>Реклама</div>}
            footer={<div>Всего записей: {tableData?.length}</div>}
            onSort={handleSort}
            onCellClick={handleCellClick}
            // selectable={true}
            onSelectionChange={handleSelectionChange}
            columnSettings={columnSettings}
            className=""
            dynamicHeight={true}
            maxHeight="550px"
            clientSideSort={true}
            loading={loading}
          />
        )}
      </CardBody>

      {/* Модальное окно настроек */}
      <TableSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        columns={columns}
        onColumnSettingsChange={handleColumnSettingsChange}
        initialSettings={columnSettings}
        columnsOrder={columnsOrder}
        enableDragAndDrop={false}
      />
    </div>
  );
};

export default AdvertisingTable;
