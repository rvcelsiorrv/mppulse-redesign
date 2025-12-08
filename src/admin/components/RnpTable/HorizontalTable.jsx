import React, { useMemo } from "react";
import DataTable from "../DataTable/DataTable";
import dayjs from "dayjs";
import { useMediaQuery } from "react-responsive";
import { Tooltip } from "antd";

export const HorizontalTable = ({
  onSort,
  onCellClick,
  onSelectionChange,
  dataRnp = [],
  isPinningEnabled = false,
  loading = false,
}) => {
  // Определяем мобильное разрешение (ниже 768px)

  const isMobile = useMediaQuery({ maxWidth: 900 });
  // Динамическое создание карты метрик на основе структуры данных
  const metricsMap = useMemo(() => {
    if (!dataRnp.length) return [];

    const firstItem = dataRnp[0];
    const metrics = [];

    Object.keys(firstItem).forEach((key) => {
      const fieldData = firstItem[key];

      // Пропускаем дату, так как она будет отдельной колонкой
      if (key === "date") return;

      // Определяем название метрики
      let name;
      if (key === "products") {
        name = "Продукты";
      } else if (
        typeof fieldData === "object" &&
        fieldData !== null &&
        "ru" in fieldData
      ) {
        // Убеждаемся, что мы извлекаем строковое значение, а не объект
        name =
          typeof fieldData.ru === "string"
            ? fieldData.ru
            : String(fieldData.ru);
      } else {
        // Для старого формата используем ключ как название
        name = key;
      }

      metrics.push({ name, key });
    });

    return metrics;
  }, [dataRnp]);

  // Динамически получаем список уникальных дат
  const dates = useMemo(() => {
    const seen = new Set();
    const orderedDates = [];

    dataRnp.forEach((item) => {
      const dateValue = item?.date?.value ?? item?.date ?? "-";
      if (dateValue && !seen.has(dateValue)) {
        seen.add(dateValue);
        orderedDates.push(dateValue);
      }
    });

    return orderedDates;
  }, [dataRnp]);

  // Поля, которые содержат даты и должны форматироваться
  const dateFields = ["depletion_date", "date", "stock_soldout_date"];

  const summaryColumnKey = useMemo(() => {
    return dates.find((dateValue) => {
      if (typeof dateValue !== "string") {
        return false;
      }

      return dateValue.trim().toLowerCase() === "общий итог";
    });
  }, [dates]);

  // Формируем горизонтальные строки таблицы
  const horizontalTableData = useMemo(() => {
    const createEmptyCell = () => ({
      display: "-",
      color: undefined,
      isUp: undefined,
      isNode: false,
    });

    return metricsMap.map((metric, index) => {
      const row = { id: index + 1, metric: metric.name };
      const totalsByDate = {}; // для значений по каждой дате

      // Инициализируем все даты значением "-"
      dates.forEach((date) => {
        totalsByDate[date] = createEmptyCell();
      });

      dataRnp.forEach((item) => {
        const fieldData = item[metric.key];
        const date = item?.date?.value ?? item?.date ?? "-"; // поддержка нового формата

        // Извлекаем значение из нового формата
        let value;
        let color;
        let isUp;
        if (
          typeof fieldData === "object" &&
          fieldData !== null &&
          "value" in fieldData
        ) {
          value = fieldData.value;
          color = fieldData.color;
          isUp = fieldData.is_up;
        } else if (
          typeof fieldData === "object" &&
          fieldData !== null &&
          "ru" in fieldData
        ) {
          // Специальная обработка для полей типа nm_id с объектом {ru: "value"} - показываем прочерк
          value = "-";
        } else {
          value = fieldData;
        }

        if (metric.key === "products" && Array.isArray(value)) {
          const first = value[0];
          const restCount = value.length - 1;

          totalsByDate[date] = {
            display: (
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
                    {value.map((art) => (
                      <div key={art}>{art}</div>
                    ))}
                  </div>
                }
              >
                <div className="flex items-center gap-1 cursor-pointer">
                  <span className="">{first}</span>
                  {restCount > 0 && (
                    <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-[2px] rounded-full border border-blue-200 shadow-sm">
                      +{restCount}
                    </span>
                  )}
                </div>
              </Tooltip>
            ),
            color,
            isUp,
            isNode: true,
          };

          return;
        }

        // Для всех остальных значений показываем значение, пришедшее от сервера
        let displayValue = value ?? "-";

        // Проверяем, что displayValue не является объектом
        if (typeof displayValue === "object" && displayValue !== null) {
          displayValue = JSON.stringify(displayValue);
        }

        // Форматируем даты
        if (dateFields.includes(metric.key) && value && value !== "-") {
          try {
            // Проверяем, является ли значение датой (строка в формате YYYY-MM-DD или подобном)
            if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
              displayValue = dayjs(value).format("DD.MM.YYYY");
            } else if (dayjs(value).isValid()) {
              displayValue = dayjs(value).format("DD.MM.YYYY");
            }
          } catch (error) {
            // Если не удалось отформатировать, показываем как есть, но убеждаемся что это не объект
            displayValue =
              typeof value === "object" && value !== null
                ? JSON.stringify(value)
                : value;
          }
        }

        totalsByDate[date] = {
          display: displayValue,
          color,
          isUp,
          isNode: false,
        };
      });

      // Записываем все даты в row
      Object.keys(totalsByDate).forEach((date) => {
        row[date] = totalsByDate[date];
      });

      return row;
    });
  }, [dataRnp, metricsMap, dates, dateFields]);

  // Генерируем колонки: Метрика → Даты
  const horizontalColumns = useMemo(() => {
    // Если нет данных, возвращаем пустой массив колонок
    if (horizontalTableData.length === 0) {
      return [];
    }

    const cols = [
      {
        key: "metric",
        titleCentered: false,
        title: (
          <div className="text-[14px] font-medium min-h-[41px] !text-left !flex !items-center !justify-start">
            Метрики
          </div>
        ),
        cellClassName: "!text-left !px-4 min-w-[172px]",
        render: (value) => (
          <div className="text-[14px] font-medium min-h-[30px] flex items-center justify-start leading-[16px]">
            {value}
          </div>
        ),
      },
    ];

    const renderTrendCell = (cellData) => {
      if (cellData && typeof cellData === "object" && "display" in cellData) {
        const { display, color, isUp, isNode } = cellData;
        if (isNode && React.isValidElement(display)) {
          return display;
        }

        const hasColor = Boolean(color);
        const hasDirection = typeof isUp === "boolean";
        const resolvedDisplay =
          display === undefined || display === null || display === ""
            ? "-"
            : display;

        return (
          <div className="flex items-center gap-1 text-[14px]">
            <span>
              {typeof resolvedDisplay === "number"
                ? resolvedDisplay.toLocaleString("ru-RU")
                : resolvedDisplay}
            </span>
            {hasColor && hasDirection && (
              <span style={hasColor ? { color } : undefined}>
                {isUp ? "↑" : "↓"}
              </span>
            )}
          </div>
        );
      }

      const fallback =
        cellData === undefined || cellData === null || cellData === ""
          ? "-"
          : cellData;

      return <span className="text-[14px]">{fallback}</span>;
    };

    dates.forEach((date) => {
      cols.push({
        key: date,
        titleCentered: false,
        title: (
          <div className="text-[14px] min-h-[41px] font-medium !text-left !flex !items-center !justify-center">
            {dayjs(date).isValid() ? dayjs(date).format("DD.MM.YYYY") : date}
          </div>
        ),
        cellClassName: "!text-left !px-4 min-w-[116px]",
        render: renderTrendCell,
      });
    });

    return cols;
  }, [dates, horizontalTableData.length]);

  // Настройки закрепления столбцов для горизонтальной таблицы
  const horizontalColumnSettings = useMemo(() => {
    if (!isPinningEnabled) return {};

    const summarySettings = summaryColumnKey
      ? {
          [summaryColumnKey]: {
            visible: true,
            pinned: !isMobile,
          },
        }
      : {};

    if (isMobile) {
      return {
        metric: { visible: true, pinned: true },
        ...summarySettings,
      };
    }

    return {
      metric: { visible: true, pinned: true },
      ...summarySettings,
    };
  }, [isPinningEnabled, isMobile, summaryColumnKey]);

  return (
    <DataTable
      data={horizontalTableData}
      columns={horizontalColumns}
      header={<div>Метрики</div>}
      footer={<div>Всего записей: {horizontalTableData.length}</div>}
      onSort={onSort}
      onCellClick={onCellClick}
      onSelectionChange={onSelectionChange}
      columnSettings={horizontalColumnSettings}
      className=""
      dynamicHeight={true}
      maxHeight="600px"
      loading={loading}
    />
  );
};
