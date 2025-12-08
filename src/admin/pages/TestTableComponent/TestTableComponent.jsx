import React, { useState } from "react";
import DataTable from "../../components/DataTable/DataTable";
import { CardBody } from "../../components/CardBody/CardBody";

const TestTableComponent = () => {
  // Функция для генерации случайных данных
  const generateRandomData = (baseData) => {
    return {
      ...baseData,
      revenue: Math.floor(Math.random() * 5000000) + 1000000,
      profit: Math.floor(Math.random() * 1500000) + 300000,
      margin: Math.floor(Math.random() * 40) + 15,
      views: Math.floor(Math.random() * 200000) + 50000,
      clicks: Math.floor(Math.random() * 40000) + 10000,
      ctr: Math.floor(Math.random() * 30) + 10,
      cpc: Math.floor(Math.random() * 100) + 20,
      cpm: Math.floor(Math.random() * 2000) + 500,
      roas: Math.random() * 5 + 1,
      roi: Math.floor(Math.random() * 400) + 100,
      lifetime: Math.floor(Math.random() * 2000) + 500,
    };
  };

  // Базовые данные для генерации
  const baseData = [
    {
      id: 1,
      cluster: "Спортивные брюки для женщин",
      frequency: 20,
      visibility: 20,
      avgPosition: 49.0,
      cardClicks: "14.08.2025",
      cartAdds: 1968,
      cartConversion: 16,
      orderConversion: 174,
      orders: 1942,
      cr: "1575,00 P",
    },
    {
      id: 2,
      cluster: "Спортивка",
      frequency: 22,
      visibility: 26,
      avgPosition: 49.0,
      cardClicks: "29.08.2025",
      cartAdds: 1958,
      cartConversion: 16,
      orderConversion: 174,
      orders: 1942,
      cr: "1575,00 P",
    },
    {
      id: 3,
      cluster: "Кроссовки",
      frequency: 24,
      visibility: 28,
      avgPosition: 35.0,
      cardClicks: "15.08.2025",
      cartAdds: 1970,
      cartConversion: 18,
      orderConversion: 180,
      orders: 1950,
      cr: "1600,00 P",
    },
    {
      id: 4,
      cluster: "Футболки мужские",
      frequency: 18,
      visibility: 22,
      avgPosition: 42.0,
      cardClicks: "12.08.2025",
      cartAdds: 1850,
      cartConversion: 14,
      orderConversion: 165,
      orders: 1820,
      cr: "1450,00 P",
    },
    {
      id: 5,
      cluster: "Джинсы классические",
      frequency: 25,
      visibility: 30,
      avgPosition: 38.0,
      cardClicks: "18.08.2025",
      cartAdds: 2100,
      cartConversion: 20,
      orderConversion: 185,
      orders: 2050,
      cr: "1680,00 P",
    },
    {
      id: 6,
      cluster: "Платья летние",
      frequency: 15,
      visibility: 18,
      avgPosition: 55.0,
      cardClicks: "10.08.2025",
      cartAdds: 1650,
      cartConversion: 12,
      orderConversion: 150,
      orders: 1620,
      cr: "1320,00 P",
    },
    {
      id: 7,
      cluster: "Куртки демисезонные",
      frequency: 28,
      visibility: 32,
      avgPosition: 33.0,
      cardClicks: "22.08.2025",
      cartAdds: 2250,
      cartConversion: 22,
      orderConversion: 195,
      orders: 2180,
      cr: "1750,00 P",
    },
    {
      id: 8,
      cluster: "Ботинки кожаные",
      frequency: 12,
      visibility: 15,
      avgPosition: 62.0,
      cardClicks: "08.08.2025",
      cartAdds: 1450,
      cartConversion: 10,
      orderConversion: 140,
      orders: 1420,
      cr: "1250,00 P",
    },
    {
      id: 9,
      cluster: "Сумки кожаные",
      frequency: 16,
      visibility: 20,
      avgPosition: 48.0,
      cardClicks: "16.08.2025",
      cartAdds: 1750,
      cartConversion: 15,
      orderConversion: 160,
      orders: 1720,
      cr: "1420,00 P",
    },
    {
      id: 10,
      cluster: "Рубашки офисные",
      frequency: 21,
      visibility: 25,
      avgPosition: 41.0,
      cardClicks: "20.08.2025",
      cartAdds: 1900,
      cartConversion: 17,
      orderConversion: 170,
      orders: 1880,
      cr: "1520,00 P",
    },
    {
      id: 11,
      cluster: "Шорты спортивные",
      frequency: 19,
      visibility: 23,
      avgPosition: 45.0,
      cardClicks: "14.08.2025",
      cartAdds: 1800,
      cartConversion: 16,
      orderConversion: 165,
      orders: 1780,
      cr: "1480,00 P",
    },
    {
      id: 12,
      cluster: "Пальто зимние",
      frequency: 30,
      visibility: 35,
      avgPosition: 28.0,
      cardClicks: "25.08.2025",
      cartAdds: 2400,
      cartConversion: 25,
      orderConversion: 210,
      orders: 2350,
      cr: "1850,00 P",
    },
    {
      id: 13,
      cluster: "Свитеры вязаные",
      frequency: 17,
      visibility: 21,
      avgPosition: 47.0,
      cardClicks: "13.08.2025",
      cartAdds: 1700,
      cartConversion: 14,
      orderConversion: 155,
      orders: 1680,
      cr: "1380,00 P",
    },
    {
      id: 14,
      cluster: "Брюки офисные",
      frequency: 23,
      visibility: 27,
      avgPosition: 39.0,
      cardClicks: "19.08.2025",
      cartAdds: 2000,
      cartConversion: 18,
      orderConversion: 175,
      orders: 1950,
      cr: "1620,00 P",
    },
    {
      id: 15,
      cluster: "Туфли классические",
      frequency: 14,
      visibility: 17,
      avgPosition: 58.0,
      cardClicks: "11.08.2025",
      cartAdds: 1550,
      cartConversion: 11,
      orderConversion: 145,
      orders: 1520,
      cr: "1280,00 P",
    },
    {
      id: 16,
      cluster: "Юбки деловые",
      frequency: 13,
      visibility: 16,
      avgPosition: 61.0,
      cardClicks: "09.08.2025",
      cartAdds: 1400,
      cartConversion: 9,
      orderConversion: 135,
      orders: 1380,
      cr: "1180,00 P",
    },
    {
      id: 17,
      cluster: "Галстуки шелковые",
      frequency: 8,
      visibility: 10,
      avgPosition: 75.0,
      cardClicks: "07.08.2025",
      cartAdds: 1200,
      cartConversion: 7,
      orderConversion: 120,
      orders: 1180,
      cr: "980,00 P",
    },
    {
      id: 18,
      cluster: "Ремни кожаные",
      frequency: 11,
      visibility: 14,
      avgPosition: 68.0,
      cardClicks: "06.08.2025",
      cartAdds: 1300,
      cartConversion: 8,
      orderConversion: 125,
      orders: 1280,
      cr: "1080,00 P",
    },
    {
      id: 19,
      cluster: "Носки хлопковые",
      frequency: 35,
      visibility: 40,
      avgPosition: 25.0,
      cardClicks: "28.08.2025",
      cartAdds: 2800,
      cartConversion: 28,
      orderConversion: 220,
      orders: 2750,
      cr: "2100,00 P",
    },
    {
      id: 20,
      cluster: "Трусы мужские",
      frequency: 32,
      visibility: 38,
      avgPosition: 27.0,
      cardClicks: "26.08.2025",
      cartAdds: 2600,
      cartConversion: 26,
      orderConversion: 205,
      orders: 2550,
      cr: "1950,00 P",
    },
  ];

  // Пример данных для таблицы
  const [tableData, setTableData] = useState(baseData.map(generateRandomData));

  // Конфигурация колонок
  const columns = [
    {
      key: "cluster",
      title: "Кластер",
      sortable: true,
      cellClassName: "text-left min-w-[136px]",
      render: (value) => (
        <div className="leading-[16px] underline text-[#1F2A44] text-[12px]">
          {value}
        </div>
      ),
    },
    {
      key: "frequency",
      title: <div className="text-center">Частотность</div>,
      sortable: true,
      cellClassName: "text-center min-w-[150px]",
      render: (value) => <span>{value.toLocaleString()}</span>,
    },
    {
      key: "visibility",
      title: <div className="text-center">Видимость, %</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value}%</span>,
    },
    {
      key: "avgPosition",
      title: <div className="text-center">Средняя позиция</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value}</span>,
    },
    {
      key: "cardClicks",
      title: <div className="text-center">Переходы в карточку</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => {
        // Проверяем, является ли значение валидной датой
        if (!value || value === "Invalid Date") {
          return <span>-</span>;
        }

        // Парсим дату в формате DD.MM.YYYY
        const dateParts = value.split(".");
        if (dateParts.length === 3) {
          const [day, month, year] = dateParts;
          const date = new Date(year, month - 1, day); // month - 1, так как месяцы в JS начинаются с 0

          // Проверяем, что дата валидна
          if (!isNaN(date.getTime())) {
            return <span>{date.toLocaleDateString("ru-RU")}</span>;
          }
        }

        // Если не удалось распарсить, пробуем стандартный способ
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return <span>{date.toLocaleDateString("ru-RU")}</span>;
        }

        return <span>-</span>;
      },
    },
    {
      key: "cartAdds",
      title: <div className="text-center">Положили в корзину</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value.toLocaleString()}</span>,
    },
    {
      key: "cartConversion",
      title: <div className="text-center">Конверсия в корзину,%</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value}%</span>,
    },
    {
      key: "orderConversion",
      title: <div className="text-center">Конверсия из корзины,%</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value}%</span>,
    },
    {
      key: "orders",
      title: <div className="text-center">Заказали, шт</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value.toLocaleString()}</span>,
    },
    {
      key: "cr",
      title: <div className="text-center">CR</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => {
        const numValue = parseFloat(value.replace(",", "."));
        return <span>{numValue.toLocaleString("ru-RU")} ₽</span>;
      },
    },
    {
      key: "revenue",
      title: <div className="text-center">Выручка, руб</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => {
        const formatted =
          value > 1000000
            ? `${(value / 1000000).toFixed(1)}М ₽`
            : value > 1000
            ? `${(value / 1000).toFixed(1)}К ₽`
            : `${value.toLocaleString()} ₽`;
        return <span>{formatted}</span>;
      },
    },
    {
      key: "profit",
      title: <div className="text-center">Прибыль, руб</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => {
        const formatted =
          value > 1000000
            ? `${(value / 1000000).toFixed(1)}М ₽`
            : value > 1000
            ? `${(value / 1000).toFixed(1)}К ₽`
            : `${value.toLocaleString()} ₽`;
        return <span>{formatted}</span>;
      },
    },
    {
      key: "margin",
      title: <div className="text-center">Маржа, %</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value}%</span>,
    },
    {
      key: "views",
      title: <div className="text-center">Просмотры</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => {
        const formatted =
          value > 100000
            ? `${(value / 1000).toFixed(0)}К`
            : value.toLocaleString();
        return <span>{formatted}</span>;
      },
    },
    {
      key: "clicks",
      title: <div className="text-center">Клики</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => {
        const formatted =
          value > 10000
            ? `${(value / 1000).toFixed(0)}К`
            : value.toLocaleString();
        return <span>{formatted}</span>;
      },
    },
    {
      key: "ctr",
      title: <div className="text-center">CTR, %</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value}%</span>,
    },
    {
      key: "cpc",
      title: <div className="text-center">CPC, руб</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value.toLocaleString()} ₽</span>,
    },
    {
      key: "cpm",
      title: <div className="text-center">CPM, руб</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => <span>{value.toLocaleString()} ₽</span>,
    },
    {
      key: "roas",
      title: <div className="text-center">ROAS</div>,
      sortable: true,
      cellClassName: "text-center min-w-[170px]",
      render: (value) => (
        <div>
          <span>{value}</span>
        </div>
      ),
    },
    {
      key: "roi",
      title: <div className="text-center">ROI, %</div>,
      sortable: true,
      cellClassName: "text-center percentage min-w-[170px]",
      render: (value) => <span>{value}%</span>,
    },
    {
      key: "lifetime",
      title: <div className="text-center">LTV, руб</div>,
      sortable: true,
      cellClassName: "text-center currency min-w-[170px]",
      render: (value) => {
        const formatted =
          value > 1000000
            ? `${(value / 1000000).toFixed(1)}М ₽`
            : value > 1000
            ? `${(value / 1000).toFixed(1)}К ₽`
            : `${value.toLocaleString()} ₽`;
        return <span>{formatted}</span>;
      },
    },
  ];

  // Обработчик сортировки
  const handleSort = (columnKey, direction) => {
    const sortedData = [...tableData].sort((a, b) => {
      const aVal = a[columnKey];
      const bVal = b[columnKey];

      if (typeof aVal === "string" && typeof bVal === "string") {
        return direction === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return direction === "asc" ? aVal - bVal : bVal - aVal;
      }

      return 0;
    });

    setTableData(sortedData);
  };

  // Обработчик клика по ячейке
  const handleCellClick = (row, column, rowIndex, colIndex) => {};

  // Обработчик выбора строк
  const handleSelectionChange = (selectedRows) => {};

  return (
    <div className="mx-[276px] mt-[69px]">
      <h1 className="text-2xl font-bold mb-6">Кастомная таблица</h1>
      <CardBody>
        <div className="text-[#1F2A44] text-[14px] font-bold mb-5 pt-[4px] leading-[20.3px]">
          Реклама
        </div>
        <DataTable
          data={tableData}
          columns={columns}
          header={<div>Реклама</div>}
          footer={<div>Всего записей: {tableData.length}</div>}
          onSort={handleSort}
          onCellClick={handleCellClick}
          // selectable={true}
          onSelectionChange={handleSelectionChange}
          className=""
        />
      </CardBody>
    </div>
  );
};

export default TestTableComponent;
