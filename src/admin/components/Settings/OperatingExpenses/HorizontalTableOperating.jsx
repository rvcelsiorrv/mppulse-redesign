import React from "react";
import DataTable from "../../DataTable/DataTable";

export const HorizontalTableOperating = ({ onSort, onCellClick, onSelectionChange }) => {
  // Данные для горизонтальной таблицы (метрики как строки, даты как колонки)
  const horizontalTableData = [
    {
      id: 1,
      metric: "Заказы",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 2,
      metric: "Продажи",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 3,
      metric: "Оборачиваемость, дней",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 4,
      metric: "Остаток кончится",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 5,
      metric: "Общее кол-во остатка",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 6,
      metric: "В пути ОТ",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 7,
      metric: "В пути ДО",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 8,
      metric: "На ВБ",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 9,
      metric: "Цена до СПП",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 10,
      metric: "Цена после СПП",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 11,
      metric: "СПП, %",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 12,
      metric: "Переходы",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 13,
      metric: "CR% переход-заказ",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 14,
      metric: "Добавили в корзину",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 15,
      metric: "% Конверсия в корзину",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
    {
      id: 16,
      metric: "Конверсия в заказ",
      total: 20,
      "14.08.2025": 20,
      "15.08.2025": 49,
      "16.08.2025": "14.08.2025",
      "17.08.2025": 1968,
      "18.08.2025": 16,
      "19.08.2025": 174,
      "20.08.2025": 1942,
      "21.08.2025": "1 575,00 ₽",
      "22.08.2025": "1 197,00 ₽",
    },
  ];

  // Конфигурация колонок для горизонтального вида (метрики как строки, даты как колонки)
  const horizontalColumns = [
    {
      key: "metric",
      title: (
        <div className="text-[14px] font-medium min-h-[41px] flex items-center justify-center">
          Метрики
        </div>
      ),
      cellClassName: "text-left min-w-[172px]",
      render: (value) => (
        <div className="text-[14px] font-medium min-h-[30px] flex items-center justify-start leading-[16px]">
          {value}
        </div>
      ),
    },
    {
      key: "total",
      title: <div className="text-[14px] font-medium">Общий итог</div>,
      cellClassName: "text-center min-w-[124px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
    {
      key: "14.08.2025",
      title: <div className="text-[14px] font-medium">14.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
    {
      key: "15.08.2025",
      title: <div className="text-[14px] font-medium">15.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">
          {value.toFixed(2)}
        </span>
      ),
    },
    {
      key: "16.08.2025",
      title: <div className="text-[14px] font-medium">16.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
    {
      key: "17.08.2025",
      title: <div className="text-[14px] font-medium">17.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">
          {value.toLocaleString()}
        </span>
      ),
    },
    {
      key: "18.08.2025",
      title: <div className="text-[14px] font-medium">18.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
    {
      key: "19.08.2025",
      title: <div className="text-[14px] font-medium">19.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
    {
      key: "20.08.2025",
      title: <div className="text-[14px] font-medium">20.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">
          {value.toLocaleString()}
        </span>
      ),
    },
    {
      key: "21.08.2025",
      title: <div className="text-[14px] font-medium">21.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
    {
      key: "22.08.2025",
      title: <div className="text-[14px] font-medium">22.08.2025</div>,
      cellClassName: "text-center min-w-[116px]",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
  ];

  return (
    <DataTable
      data={horizontalTableData}
      columns={horizontalColumns}
      header={<div>Метрики</div>}
      footer={<div>Всего записей: {horizontalTableData.length}</div>}
      onSort={onSort}
      onCellClick={onCellClick}
      onSelectionChange={onSelectionChange}
      className=""
      height="calc(100vh - 320px)"
    />
  );
};
