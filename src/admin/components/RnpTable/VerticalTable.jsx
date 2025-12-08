import React, { useMemo, useState } from "react";
import DataTable from "../DataTable/DataTable";
import ColumnSettings from "../ColumnSettings/ColumnSettings";
import Button from "../Button";
import dayjs from "dayjs";
import "./VerticalTable.css";
import { Tooltip } from "antd";

const getDateValue = (item) => item?.date?.value ?? item?.date ?? "-";

const formatDisplayDate = (value) => {
  if (!value || value === "-") {
    return "-";
  }

  const parsed = dayjs(value);

  return parsed.isValid() ? parsed.format("DD.MM.YYYY") : value;
};

export const VerticalTable = ({
  onSort,
  onCellClick,
  onSelectionChange,
  data = [],
  isSettingsOpen = false,
  onSettingsToggle = () => {},
  columnSettings = {},
  onColumnSettingsChange = () => {},
  columnOrder = [],
  loading = false,
}) => {
  // Данные для вертикального вида таблицы (по датам)

  const aggregatedData = useMemo(() => {
    const map = new Map();

    data.forEach((item) => {
      const date = getDateValue(item);

      if (!map.has(date)) {
        map.set(date, { __trendMeta: {} });
      }

      const target = map.get(date);
      const trendMeta = target.__trendMeta;

      Object.keys(item).forEach((key) => {
        const fieldData = item[key];

        if (key === "date") {
          const dateValue =
            typeof fieldData === "object" &&
            fieldData !== null &&
            "value" in fieldData
              ? fieldData.value
              : fieldData;
          target[key] = dateValue ?? "-";
          return;
        }

        let color;
        let isUp;
        let value = fieldData;

        if (
          typeof fieldData === "object" &&
          fieldData !== null &&
          "value" in fieldData
        ) {
          color = fieldData.color;
          isUp = fieldData.is_up;
          value = fieldData.value;
        } else if (
          typeof fieldData === "object" &&
          fieldData !== null &&
          "ru" in fieldData
        ) {
          value = "-";
        }

        const applyTrendMeta = (metaKey) => {
          if (!trendMeta[metaKey]) {
            trendMeta[metaKey] = {};
          }
          if (color !== undefined) {
            trendMeta[metaKey].color = color;
          }
          if (typeof isUp === "boolean") {
            trendMeta[metaKey].isUp = isUp;
          }
        };

        if (key === "products") {
          if (Array.isArray(value)) {
            target[key] = target[key] ? [...target[key], ...value] : [...value];
            applyTrendMeta(key);
          }
          return;
        }

        if (typeof value === "number" && !isNaN(value)) {
          target[key] = (target[key] || 0) + value;
          applyTrendMeta(key);
          return;
        }

        let displayValue = value ?? "-";
        if (
          typeof displayValue === "string" &&
          displayValue !== "-" &&
          key.toLowerCase().includes("date")
        ) {
          displayValue = formatDisplayDate(displayValue);
        } else if (typeof displayValue === "object" && displayValue !== null) {
          displayValue = JSON.stringify(displayValue);
        }

        target[key] = displayValue;
        if (color !== undefined || typeof isUp === "boolean") {
          applyTrendMeta(key);
        }
      });
    });

    return Array.from(map.values());
  }, [data]);

  // Динамическая генерация колонок на основе структуры данных
  const verticalColumns = useMemo(() => {
    if (!data.length) return [];

    const renderTrendValue = (value, trendMeta) => {
      const hasColor = Boolean(trendMeta?.color);
      const hasDirection = typeof trendMeta?.isUp === "boolean";
      const displayValue =
        value === undefined || value === null || value === "" ? "-" : value;

      return (
        <div className="flex items-center gap-1 text-[14px]">
          <span>
            {typeof displayValue === "number"
              ? displayValue.toLocaleString()
              : displayValue}
          </span>
          {hasColor && hasDirection && (
            <span style={hasColor ? { color: trendMeta.color } : undefined}>
              {trendMeta.isUp ? "↑" : "↓"}
            </span>
          )}
        </div>
      );
    };

    // Получаем первый элемент для определения структуры
    const firstItem = data[0];
    const columns = [];

    Object.keys(firstItem).forEach((key) => {
      const fieldData = firstItem[key];

      // Определяем название колонки и значение
      let title, value;
      if (key === "products") {
        title = "Продукты";
      } else if (
        typeof fieldData === "object" &&
        fieldData !== null &&
        "ru" in fieldData
      ) {
        // Убеждаемся, что мы извлекаем строковое значение, а не объект
        title =
          typeof fieldData.ru === "string"
            ? fieldData.ru
            : String(fieldData.ru);
        value = fieldData.value;
      } else {
        // Для старого формата используем заглушки
        title = key;
        value = fieldData;
      }

      // Специальная обработка для даты
      if (key === "date") {
        columns.push({
          key: "date",
          titleCentered: false,
          title: (
            <div className="text-[14px] font-medium min-h-[41px] flex items-center justify-center">
              {title}
            </div>
          ),
          cellClassName: "text-left !px-4",
          render: (value) => (
            <div className="text-[14px] flex items-center justify-start">
              {formatDisplayDate(value)}
            </div>
          ),
        });
      } else {
        // Обычные колонки
        columns.push({
          key: key,
          titleCentered: false,
          title: (
            <div className="min-h-[41px] flex items-center justify-start text-[14px] font-medium">
              {title}
            </div>
          ),
          cellClassName: "text-left !px-4",
          render: (value, row) => {
            const trendMeta = row?.__trendMeta?.[key];

            if (key === "products" && Array.isArray(value)) {
              const first = value[0];
              const restCount = value.length - 1;
              const content = (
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
                    <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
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
              );

              const hasColor = Boolean(trendMeta?.color);
              const hasDirection = typeof trendMeta?.isUp === "boolean";

              if (!hasColor && !hasDirection) {
                return content;
              }

              return (
                <div
                  className="flex items-center gap-1 text-[14px]"
                  style={hasColor ? { color: trendMeta.color } : undefined}
                >
                  {content}
                  {hasColor && hasDirection && (
                    <span>{trendMeta.isUp ? "↑" : "↓"}</span>
                  )}
                </div>
              );
            }

            if (key.toLowerCase().includes("date") && value) {
              return renderTrendValue(formatDisplayDate(value), trendMeta);
            }

            const displayValue =
              typeof value === "object" && value !== null
                ? JSON.stringify(value)
                : value;

            return renderTrendValue(displayValue, trendMeta);
          },
        });
      }
    });

    return columns;
  }, [data]);

  const orderedVerticalColumns = useMemo(() => {
    if (!verticalColumns.length) {
      return verticalColumns;
    }

    if (!Array.isArray(columnOrder) || columnOrder.length === 0) {
      return verticalColumns;
    }

    const orderMap = new Map(columnOrder.map((key, index) => [key, index]));

    const fallbackIndexMap = new Map(
      verticalColumns.map((col, index) => [col.key, index])
    );

    return [...verticalColumns].sort((a, b) => {
      const indexA = orderMap.has(a.key)
        ? orderMap.get(a.key)
        : columnOrder.length + (fallbackIndexMap.get(a.key) ?? 0);
      const indexB = orderMap.has(b.key)
        ? orderMap.get(b.key)
        : columnOrder.length + (fallbackIndexMap.get(b.key) ?? 0);

      return indexA - indexB;
    });
  }, [verticalColumns, columnOrder]);

  return (
    <div className="vertical-table-container">
      {/* Таблица с кастомным скроллом */}
      <DataTable
        data={aggregatedData}
        columns={orderedVerticalColumns}
        onSort={onSort}
        onCellClick={onCellClick}
        onSelectionChange={onSelectionChange}
        columnSettings={columnSettings}
        dynamicHeight={true}
        maxHeight="600px"
        loading={loading}
      />

      {/* Модальное окно настроек */}
      <ColumnSettings
        dndState
        isOpen={isSettingsOpen}
        onClose={() => onSettingsToggle(false)}
        columns={orderedVerticalColumns}
        onColumnSettingsChange={onColumnSettingsChange}
        initialSettings={columnSettings}
        columnsOrder={columnOrder}
      />
    </div>
  );
};
