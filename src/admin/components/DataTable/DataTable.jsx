import React, { useState, useRef, useEffect, useMemo } from "react";
import { Scrollbars } from "react-custom-scrollbars-2";
import "./DataTable.css";
import Button from "../Button";
import { useMediaQuery } from "react-responsive";
import { Tooltip } from "antd";
import Lottie from "lottie-react";
import animationData from "../../assets/anims/anim170ms.json";
// Функция для определения мобильного устройства
const isMobileDevice = () => {
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    ) ||
    window.innerWidth <= 768 ||
    "ontouchstart" in window
  );
};

const DataTable = ({
  // Основные данные
  data = [],
  columns = [], // Массив объектов с ключами: key, title, sortable, info, cellClassName, render

  // Header и Footer
  header,
  footer,

  // Стили
  className = "",
  cellClassName = "",
  height = "400px",
  maxHeight = null, // Максимальная высота для динамического режима
  enableVerticalScroll = false, // Проп для включения вертикального скролла
  dynamicHeight = false, // Проп для включения динамической высоты

  // Обработчики
  onSort,
  onCellClick,
  onRowClick,

  // Настройки
  sortable = true,
  resizable = false,
  selectable = false,
  onSelectionChange,
  titleCentered = true,
  titleEnd = false,
  actionButtons = false,
  // Пагинация
  pagination = null, // Объект с настройками пагинации или null для отключения
  isDashboardTable = false,

  // Настройки столбцов
  columnSettings = {}, // Объект с настройками столбцов: { key: { visible, pinned } }
  sortState = null,
  clientSideSort = false, // Флаг для включения клиентской сортировки

  // Состояние загрузки
  loading = false,
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const externalSortKey = sortState ? sortState.key ?? null : null;
  const externalSortDirection = sortState ? sortState.direction ?? null : null;

  useEffect(() => {
    if (sortState) {
      setSortConfig({
        key: externalSortKey,
        direction: externalSortDirection,
      });
    }
  }, [externalSortKey, externalSortDirection, sortState]);

  // Функция для клиентской сортировки данных (определена до использования)
  const sortData = (dataToSort, columnKey, direction) => {
    if (!Array.isArray(dataToSort) || !columnKey) {
      return dataToSort;
    }

    const sorted = [...dataToSort].sort((a, b) => {
      const aVal = a[columnKey];
      const bVal = b[columnKey];

      // Обработка null/undefined
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;

      // Если значения объекты с полем value (например, для форматированных значений)
      const aValue =
        typeof aVal === "object" && aVal !== null && "value" in aVal
          ? aVal.value
          : aVal;
      const bValue =
        typeof bVal === "object" && bVal !== null && "value" in bVal
          ? bVal.value
          : bVal;

      // Сравнение строк
      if (typeof aValue === "string" && typeof bValue === "string") {
        // Пытаемся сравнить как числа, если это возможно
        const aNum = parseFloat(aValue.replace(/\s/g, "").replace(",", "."));
        const bNum = parseFloat(bValue.replace(/\s/g, "").replace(",", "."));

        if (!isNaN(aNum) && !isNaN(bNum)) {
          return direction === "asc" ? aNum - bNum : bNum - aNum;
        }

        return direction === "asc"
          ? aValue.localeCompare(bValue, "ru")
          : bValue.localeCompare(aValue, "ru");
      }

      // Сравнение чисел
      if (typeof aValue === "number" && typeof bValue === "number") {
        return direction === "asc" ? aValue - bValue : bValue - aValue;
      }

      // Преобразуем в строки для сравнения
      const aStr = String(aValue);
      const bStr = String(bValue);
      return direction === "asc"
        ? aStr.localeCompare(bStr, "ru")
        : bStr.localeCompare(aStr, "ru");
    });

    return sorted;
  };

  // Вычисляем отсортированные данные с помощью useMemo
  const computedSortedData = useMemo(() => {
    if (!clientSideSort || !sortConfig.key || !sortConfig.direction) {
      return null;
    }
    const safeData = Array.isArray(data) ? data : [];
    return sortData(safeData, sortConfig.key, sortConfig.direction);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, sortConfig.key, sortConfig.direction, clientSideSort]);

  const [selectedRows, setSelectedRows] = useState(new Set());
  const [showVerticalScrollbar, setShowVerticalScrollbar] = useState(true);
  const [showHorizontalScrollbar, setShowHorizontalScrollbar] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const scrollbarsRef = useRef(null);
  const pinnedContainerRef = useRef(null);
  const mainContainerRef = useRef(null);
  // Состояние пагинации
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [showAllPages, setShowAllPages] = useState(false);

  const getTitleAlignment = (column) => {
    // Сначала проверяем titleEnd (высший приоритет)
    if (column.titleEnd) {
      return "justify-end";
    }

    // Затем проверяем выравнивание по центру
    const isCentered =
      column.titleCentered !== undefined ? column.titleCentered : titleCentered;

    return isCentered ? "justify-center" : "justify-start";
  };

  // Функция для рендеринга контента ячейки заголовка с тултипом
  const renderHeaderCellContent = (column, children) => {
    if (column.tooltip) {
      return (
        <Tooltip
          placement="top"
          arrow={false}
          color="white"
          overlayInnerStyle={{
            borderRadius: "2px",
            backgroundColor: "white",
            border: "1px solid #E3E8F5",
            padding: "10px 8px",
            boxShadow: "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
            zIndex: 9999,
          }}
          getPopupContainer={() => document.body}
          align={{ offset: [0, -8] }}
          builtinPlacements={{
            top: {
              points: ["bc", "tc"],
              offset: [0, -8],
              overflow: {
                adjustX: true,
                adjustY: true,
              },
            },
          }}
          title={
            <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
              {column.tooltip}
            </div>
          }
        >
          <div style={{ width: "100%", height: "100%", minHeight: "100%" }}>
            {children}
          </div>
        </Tooltip>
      );
    }

    return children;
  };

  // Получаем стили для контейнера таблицы
  const getTableContainerStyles = () => {
    if (dynamicHeight) {
      const styles = {
        width: "100%",
        height: "auto", // Высота по контенту
        overflowX: "auto", // Горизонтальный скролл
      };

      if (maxHeight) {
        styles.maxHeight = maxHeight;
        styles.overflowY = "auto"; // Включаем вертикальный скролл при превышении maxHeight
      } else {
        styles.overflowY = "visible";
      }

      return styles;
    }

    if (enableVerticalScroll) {
      return {
        width: "100%",
        height: height, // Фиксированная высота
        overflowY: "auto", // Вертикальный скролл
        overflowX: "auto", // Горизонтальный скролл
      };
    }
    return {
      width: "100%",
      height: "auto", // Высота по контенту
      overflowY: "visible", // Убираем вертикальный скролл
      overflowX: "auto", // Оставляем горизонтальный скролл
    };
  };

  // Инициализация пагинации из пропсов
  useEffect(() => {
    if (pagination) {
      const newCurrentPage = pagination.currentPage || 1;
      const newItemsPerPage = pagination.itemsPerPage || 10;
      // Обновляем только если значения действительно изменились
      setCurrentPage((prev) =>
        prev !== newCurrentPage ? newCurrentPage : prev
      );
      setItemsPerPage((prev) =>
        prev !== newItemsPerPage ? newItemsPerPage : prev
      );
    }
  }, [pagination?.currentPage, pagination?.itemsPerPage]);

  // Вычисление данных для отображения
  const getDisplayData = () => {
    // Убеждаемся, что data является массивом
    let safeData = Array.isArray(data) ? data : [];

    // Применяем клиентскую сортировку, если включена
    if (clientSideSort && computedSortedData !== null) {
      safeData = computedSortedData;
    }

    if (!pagination) {
      return safeData;
    }

    if (pagination.serverSide) {
      return safeData;
    }

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return safeData.slice(startIndex, endIndex);
  };

  const displayData = getDisplayData();
  const safeData = Array.isArray(data) ? data : [];
  // При клиентской сортировке используем длину отсортированных данных для подсчета totalItems
  const dataForTotalItems =
    clientSideSort && computedSortedData !== null
      ? computedSortedData
      : safeData;
  const totalItems = pagination?.totalItems ?? dataForTotalItems.length;
  const totalPages = pagination
    ? Math.max(
        1,
        pagination.totalPages && pagination.totalPages > 0
          ? pagination.totalPages
          : Math.ceil(totalItems / (itemsPerPage || 1))
      )
    : 1;

  // Обработка настроек столбцов
  const getProcessedColumns = () => {
    if (Object.keys(columnSettings).length === 0) {
      return columns;
    }

    // Фильтруем видимые столбцы
    return columns.filter((column) => {
      const key = column.key;
      const settings = columnSettings[key];
      return settings ? settings.visible !== false : true;
    });
  };

  // Получение закрепленных столбцов
  const getPinnedColumns = () => {
    if (Object.keys(columnSettings).length === 0) {
      return [];
    }

    return processedColumns.filter((column) => {
      const settings = columnSettings[column.key];
      return settings?.pinned === true;
    });
  };

  // Получение незакрепленных столбцов
  const getUnpinnedColumns = () => {
    if (Object.keys(columnSettings).length === 0) {
      return processedColumns;
    }

    return processedColumns.filter((column) => {
      const settings = columnSettings[column.key];
      return settings?.pinned !== true;
    });
  };

  const processedColumns = getProcessedColumns();
  const pinnedColumns = getPinnedColumns();
  const unpinnedColumns = getUnpinnedColumns();

  // Обработчики пагинации
  const handlePageChange = (page) => {
    const nextPage = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(nextPage);
    if (pagination?.onPageChange) {
      pagination.onPageChange(nextPage);
    }
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Сбрасываем на первую страницу
    if (pagination?.onItemsPerPageChange) {
      pagination.onItemsPerPageChange(newItemsPerPage);
    }
  };

  // Проверка необходимости скроллбаров
  const checkScrollbars = () => {
    if (scrollbarsRef.current) {
      const { scrollHeight, clientHeight, scrollWidth, clientWidth } =
        scrollbarsRef.current.getValues();

      const needsVerticalScroll = scrollHeight > clientHeight;
      const needsHorizontalScroll = scrollWidth > clientWidth;

      setShowVerticalScrollbar(needsVerticalScroll);
      setShowHorizontalScrollbar(needsHorizontalScroll);
    }
  };

  // Проверяем скроллбары при изменении данных
  useEffect(() => {
    const timer = setTimeout(checkScrollbars, 100);
    return () => clearTimeout(timer);
  }, [data, columns]);

  // Определяем мобильное устройство при монтировании
  useEffect(() => {
    setIsMobile(isMobileDevice());

    // Обработчик изменения размера окна
    const handleResize = () => {
      setIsMobile(isMobileDevice());
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Синхронизация вертикального скролла между закрепленным и основным контейнерами
  useEffect(() => {
    if (pinnedColumns.length === 0) return;

    const pinnedContainer = pinnedContainerRef.current;
    const mainContainer = mainContainerRef.current;

    if (!pinnedContainer || !mainContainer) return;

    let isScrolling = false;

    const handlePinnedScroll = () => {
      if (isScrolling) return;
      isScrolling = true;
      mainContainer.scrollTop = pinnedContainer.scrollTop;
      requestAnimationFrame(() => {
        isScrolling = false;
      });
    };

    const handleMainScroll = () => {
      if (isScrolling) return;
      isScrolling = true;
      pinnedContainer.scrollTop = mainContainer.scrollTop;
      requestAnimationFrame(() => {
        isScrolling = false;
      });
    };

    pinnedContainer.addEventListener("scroll", handlePinnedScroll);
    mainContainer.addEventListener("scroll", handleMainScroll);

    return () => {
      pinnedContainer.removeEventListener("scroll", handlePinnedScroll);
      mainContainer.removeEventListener("scroll", handleMainScroll);
    };
  }, [pinnedColumns.length]);

  // Обработка сортировки
  const handleSort = (columnKey) => {
    if (!sortable) return;

    let direction = "desc";
    if (sortConfig.key === columnKey) {
      direction = sortConfig.direction === "desc" ? "asc" : "desc";
    }

    setSortConfig({ key: columnKey, direction });

    // Если включена клиентская сортировка, сбрасываем страницу на первую
    if (clientSideSort) {
      // Сбрасываем страницу на первую при сортировке
      if (pagination && !pagination.serverSide) {
        setCurrentPage(1);
      }
    } else if (onSort) {
      // Иначе вызываем callback для серверной сортировки
      onSort(columnKey, direction);
    }
  };

  // Обработка выбора строк
  const handleRowSelect = (rowIndex) => {
    if (!selectable) return;

    const newSelected = new Set(selectedRows);
    if (newSelected.has(rowIndex)) {
      newSelected.delete(rowIndex);
    } else {
      newSelected.add(rowIndex);
    }
    setSelectedRows(newSelected);
    onSelectionChange && onSelectionChange(Array.from(newSelected));
  };

  // Получение стилей для ячейки
  const getCellStyles = (column, row, cellValue) => {
    let styles = cellClassName;

    // Если в колонке есть функция для стилей
    if (column.cellClassName) {
      if (typeof column.cellClassName === "function") {
        styles += " " + column.cellClassName(cellValue, row);
      } else {
        styles += " " + column.cellClassName;
      }
    }

    return styles;
  };

  // Рендер таблицы с нативными скроллбарами для мобильных
  const renderTableWithNativeScroll = () => (
    <div
      className="data-table-wrapper"
      data-enable-vertical-scroll={
        enableVerticalScroll || dynamicHeight ? "true" : "false"
      }
      style={{
        width: "100%",
        height: "auto",
        overflowY: "visible", // Убираем вертикальный скролл
        overflowX: "auto", // Оставляем горизонтальный скролл
        WebkitOverflowScrolling: "touch",
        touchAction: "pan-x", // Только горизонтальный скролл
      }}
    >
      <table className={`data-table`}>
        <thead>
          <tr>
            {selectable && (
              <th className="data-table-th-select">
                <input
                  type="checkbox"
                  checked={
                    selectedRows.size === safeData.length && safeData.length > 0
                  }
                  onChange={() => {
                    if (selectedRows.size === safeData.length) {
                      setSelectedRows(new Set());
                      onSelectionChange && onSelectionChange([]);
                    } else {
                      setSelectedRows(
                        new Set(safeData.map((_, index) => index))
                      );
                      onSelectionChange &&
                        onSelectionChange(safeData.map((_, index) => index));
                    }
                  }}
                />
              </th>
            )}
            {/* Закрепленные столбцы */}
            {pinnedColumns.map((column, index) => {
              const leftPosition = getPinnedColumnPosition(index);

              return (
                <th
                  key={column.key || index}
                  className={`data-table-th ${
                    column.sortable ? "sortable" : ""
                  } ${column.headerClassName || ""} data-table-th-pinned`}
                  onClick={() => column.sortable && handleSort(column.key)}
                  style={{
                    position: "sticky",
                    left: leftPosition,
                    zIndex: 20,
                  }}
                  ref={(el) => (pinnedHeaderRefs.current[index] = el)}
                >
                  {renderHeaderCellContent(
                    column,
                    <div
                      className={`data-table-th-content ${getTitleAlignment(
                        column
                      )}`}
                    >
                      <span className="data-table-th-text flex items-center justify-center gap-2">
                        {column.title}{" "}
                        {column.sortable && (
                          <span className="data-table-sort-icon">
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 14 14"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <g clip-path="url(#clip0_1_33)">
                                <path
                                  d="M10.1391 13.7293L6.27802 9.86818L6.72139 9.4248L10.1391 12.8425L13.5567 9.4248L14.0001 9.86818L10.1391 13.7293Z"
                                  fill="white"
                                />
                                <path
                                  d="M9.82513 0.729858H10.4529V13.286H9.82513V0.729858Z"
                                  fill="white"
                                />
                                <path
                                  d="M7.27855 4.59084L3.86096 1.17326L0.443378 4.59084L0 4.14746L3.86096 0.286499L7.72193 4.14746L7.27855 4.59084Z"
                                  fill="white"
                                />
                                <path
                                  d="M3.54712 0.729858H4.17488V13.286H3.54712V0.729858Z"
                                  fill="white"
                                />
                              </g>
                              <defs>
                                <clipPath id="clip0_1_33">
                                  <rect width="14" height="14" fill="white" />
                                </clipPath>
                              </defs>
                            </svg>
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </th>
              );
            })}
            {/* Незакрепленные столбцы */}
            {unpinnedColumns.map((column, index) => {
              return (
                <th
                  key={column.key || index}
                  className={`data-table-th ${
                    column.sortable ? "sortable" : ""
                  } ${column.headerClassName || ""}`}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  {renderHeaderCellContent(
                    column,
                    <div
                      className={`data-table-th-content ${getTitleAlignment(
                        column
                      )}`}
                    >
                      <span className="data-table-th-text flex items-center justify-center gap-2">
                        {column.title}{" "}
                        {column.sortable && (
                          <span className="data-table-sort-icon">
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 14 14"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <g clip-path="url(#clip0_1_33)">
                                <path
                                  d="M10.1391 13.7293L6.27802 9.86818L6.72139 9.4248L10.1391 12.8425L13.5567 9.4248L14.0001 9.86818L10.1391 13.7293Z"
                                  fill="white"
                                />
                                <path
                                  d="M9.82513 0.729858H10.4529V13.286H9.82513V0.729858Z"
                                  fill="white"
                                />
                                <path
                                  d="M7.27855 4.59084L3.86096 1.17326L0.443378 4.59084L0 4.14746L3.86096 0.286499L7.72193 4.14746L7.27855 4.59084Z"
                                  fill="white"
                                />
                                <path
                                  d="M3.54712 0.729858H4.17488V13.286H3.54712V0.729858Z"
                                  fill="white"
                                />
                              </g>
                              <defs>
                                <clipPath id="clip0_1_33">
                                  <rect width="14" height="14" fill="white" />
                                </clipPath>
                              </defs>
                            </svg>
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {displayData.length === 0 ? (
            <tr className="data-table-row">
              <td
                colSpan={processedColumns.length + (selectable ? 1 : 0)}
                style={{
                  height: "200px",
                  padding: 0,
                }}
              >
                {/* Пустая ячейка для сохранения структуры таблицы */}
              </td>
            </tr>
          ) : (
            displayData.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={`data-table-row ${
                  selectedRows.has(rowIndex) ? "selected" : ""
                } ${onRowClick ? "cursor-pointer hover:bg-gray-50" : ""}`}
                onClick={() => onRowClick && onRowClick(row, rowIndex)}
              >
                {selectable && (
                  <td className="data-table-td-select">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(rowIndex)}
                      onChange={() => handleRowSelect(rowIndex)}
                    />
                  </td>
                )}
                {/* Закрепленные ячейки */}
                {pinnedColumns.map((column, colIndex) => {
                  const cellValue = row[column.key];
                  const cellStyles = getCellStyles(column, row, cellValue);
                  const leftPosition = getPinnedColumnPosition(colIndex);

                  return (
                    <td
                      key={column.key || colIndex}
                      className={`data-table-td ${cellStyles} data-table-td-pinned`}
                      style={{
                        position: "sticky",
                        left: leftPosition,
                        zIndex: 10,
                      }}
                      ref={(el) => {
                        if (rowIndex === 0)
                          pinnedBodyRefs.current[colIndex] = el;
                      }}
                      onClick={(e) => {
                        // Останавливаем всплытие только если есть onCellClick
                        if (onCellClick) {
                          e.stopPropagation();
                          onCellClick(row, column, rowIndex, colIndex);
                        }
                      }}
                    >
                      {column.render ? (
                        column.render(cellValue, row, rowIndex)
                      ) : typeof cellValue === "boolean" ? (
                        <input
                          type="checkbox"
                          checked={cellValue}
                          readOnly
                          className="data-table-checkbox"
                        />
                      ) : typeof cellValue === "object" &&
                        cellValue !== null ? (
                        JSON.stringify(cellValue)
                      ) : (
                        cellValue
                      )}
                    </td>
                  );
                })}
                {/* Незакрепленные ячейки */}
                {unpinnedColumns.map((column, colIndex) => {
                  const cellValue = row[column.key];
                  const cellStyles = getCellStyles(column, row, cellValue);

                  return (
                    <td
                      key={column.key || colIndex}
                      className={`data-table-td ${cellStyles}`}
                      id={`id-column-${colIndex}`}
                      onClick={(e) => {
                        if (onCellClick) {
                          e.stopPropagation();
                          onCellClick(row, column, rowIndex, colIndex);
                        }
                      }}
                    >
                      {column.render ? (
                        column.render(cellValue, row, rowIndex)
                      ) : typeof cellValue === "boolean" ? (
                        <input
                          type="checkbox"
                          checked={cellValue}
                          readOnly
                          className="data-table-checkbox"
                        />
                      ) : typeof cellValue === "object" &&
                        cellValue !== null ? (
                        JSON.stringify(cellValue)
                      ) : (
                        cellValue
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  // Компонент пагинации
  const PaginationComponent = () => {
    const smScreen = useMediaQuery({ maxWidth: 545 });
    const mdScreen = useMediaQuery({ minWidth: 670 });

    if (!pagination) return null;

    const startItem =
      totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    const renderPageNumbers = () => {
      const pages = [];

      if (totalPages <= 1) {
        // Если только одна страница, показываем только её
        pages.push(
          <button
            key={1}
            onClick={() => handlePageChange(1)}
            className="pagination-page pagination-page-active"
          >
            1
          </button>
        );
      } else if (showAllPages) {
        // Показываем все страницы если развернуто
        for (let i = 1; i <= totalPages; i++) {
          pages.push(
            <button
              key={i}
              onClick={() => handlePageChange(i)}
              className={`pagination-page ${
                currentPage === i ? "pagination-page-active" : ""
              }`}
            >
              {i}
            </button>
          );
        }
      } else {
        // Показываем первую страницу
        pages.push(
          <button
            key={1}
            onClick={() => handlePageChange(1)}
            className={`pagination-page ${
              currentPage === 1 ? "pagination-page-active" : ""
            }`}
          >
            1
          </button>
        );

        // Показываем многоточие как кнопку для разворачивания
        if (totalPages > 2) {
          pages.push(
            <button
              key="ellipsis"
              onClick={() => setShowAllPages(true)}
              className="pagination-ellipsis"
              style={{ cursor: "pointer" }}
            >
              ...
            </button>
          );
        }

        // Показываем последнюю страницу (если она не первая)
        if (totalPages > 1) {
          pages.push(
            <button
              key={totalPages}
              onClick={() => handlePageChange(totalPages)}
              className={`pagination-page ${
                currentPage === totalPages ? "pagination-page-active" : ""
              }`}
            >
              {totalPages}
            </button>
          );
        }
      }

      return pages;
    };

    return (
      <div
        className={`pagination-container !p-0 !flex !items-center ${
          isDashboardTable ? "mt-4" : "mt-6 mb-10"
        }`}
      >
        <div
          className={`flex flex-col ${isDashboardTable ? `!gap-3` : "!gap-9"}`}
        >
          <div className="pagination-info !text-[#6C7A99] !text-[12px] pl-1 tracking-[0.25px] h-[22px] !flex !items-center !justify-start">
            {!smScreen && "Отображается"} {endItem} товаров из {totalItems}
          </div>
        </div>
        <div className="pagination-navigation">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="pagination-nav"
          >
            <svg
              width="6"
              height="10"
              viewBox="0 0 6 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.99982 8.99994L0.999817 4.99994L4.99982 0.999939"
                stroke="#6C7A99"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>

          {renderPageNumbers()}

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="pagination-nav rotate-180"
          >
            <svg
              width="6"
              height="10"
              viewBox="0 0 6 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.99982 8.99994L0.999817 4.99994L4.99982 0.999939"
                stroke="#6C7A99"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>
        <div
          className={`pagination-controls flex flex-col !items-end !justify-end ${
            isDashboardTable ? `!gap-3` : "!gap-9"
          }`}
        >
          <div className="pagination-items-per-page !gap-3">
            <span className="!text-[#6C7A99] !text-[12px]">Показать по</span>
            <select
              value={itemsPerPage}
              onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
              className="pagination-select !w-[47px] !h-[22px] !text-[13px] !text-[#6C7A99] !m-0 !p-0 !leading-[15px]"
            >
              {/* <option value={5}>5</option> */}
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className={`data-table-container ${className}`}>
        <div
          className="data-table-wrapper"
          data-enable-vertical-scroll={
            enableVerticalScroll || dynamicHeight ? "true" : "false"
          }
          style={getTableContainerStyles()}
        >
          {/* Контейнер для закрепленных столбцов */}
          {pinnedColumns.length > 0 && (
            <div
              className="data-table-pinned-container"
              ref={pinnedContainerRef}
            >
              <table className="data-table-pinned">
                <thead>
                  <tr>
                    {selectable && (
                      <th className="data-table-th-select">
                        <input
                          type="checkbox"
                          checked={
                            selectedRows.size === safeData.length &&
                            safeData.length > 0
                          }
                          onChange={() => {
                            if (selectedRows.size === safeData.length) {
                              setSelectedRows(new Set());
                              onSelectionChange && onSelectionChange([]);
                            } else {
                              setSelectedRows(
                                new Set(safeData.map((_, index) => index))
                              );
                              onSelectionChange &&
                                onSelectionChange(
                                  safeData.map((_, index) => index)
                                );
                            }
                          }}
                        />
                      </th>
                    )}
                    {pinnedColumns.map((column, index) => (
                      <th
                        key={column.key || index}
                        className={`data-table-th ${
                          column.sortable ? "sortable" : ""
                        } ${column.headerClassName || ""} data-table-th-pinned`}
                        onClick={() =>
                          column.sortable && handleSort(column.key)
                        }
                      >
                        {renderHeaderCellContent(
                          column,
                          <div
                            className={`data-table-th-content ${getTitleAlignment(
                              column
                            )}`}
                          >
                            <span className="data-table-th-text flex items-center justify-center gap-2">
                              {column.title}{" "}
                              {column.sortable && (
                                <span className="data-table-sort-icon">
                                  <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 14 14"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                  >
                                    <g clip-path="url(#clip0_1_33)">
                                      <path
                                        d="M10.1391 13.7293L6.27802 9.86818L6.72139 9.4248L10.1391 12.8425L13.5567 9.4248L14.0001 9.86818L10.1391 13.7293Z"
                                        fill="white"
                                      />
                                      <path
                                        d="M9.82513 0.729858H10.4529V13.286H9.82513V0.729858Z"
                                        fill="white"
                                      />
                                      <path
                                        d="M7.27855 4.59084L3.86096 1.17326L0.443378 4.59084L0 4.14746L3.86096 0.286499L7.72193 4.14746L7.27855 4.59084Z"
                                        fill="white"
                                      />
                                      <path
                                        d="M3.54712 0.729858H4.17488V13.286H3.54712V0.729858Z"
                                        fill="white"
                                      />
                                    </g>
                                    <defs>
                                      <clipPath id="clip0_1_33">
                                        <rect
                                          width="14"
                                          height="14"
                                          fill="white"
                                        />
                                      </clipPath>
                                    </defs>
                                  </svg>
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayData.length === 0 ? (
                    <tr className="data-table-row">
                      <td
                        colSpan={pinnedColumns.length + (selectable ? 1 : 0)}
                        style={{
                          height: "200px",
                          padding: 0,
                        }}
                      >
                        {/* Пустая ячейка для сохранения структуры таблицы */}
                      </td>
                    </tr>
                  ) : (
                    displayData.map((row, rowIndex) => (
                      <tr
                        key={rowIndex}
                        className={`data-table-row ${
                          selectedRows.has(rowIndex) ? "selected" : ""
                        } ${
                          onRowClick ? "cursor-pointer hover:bg-gray-50" : ""
                        }`}
                        onClick={() => onRowClick && onRowClick(row, rowIndex)}
                      >
                        {selectable && (
                          <td className="data-table-td-select">
                            <input
                              type="checkbox"
                              checked={selectedRows.has(rowIndex)}
                              onChange={() => handleRowSelect(rowIndex)}
                            />
                          </td>
                        )}
                        {pinnedColumns.map((column, colIndex) => {
                          const cellValue = row[column.key];
                          const cellStyles = getCellStyles(
                            column,
                            row,
                            cellValue
                          );

                          return (
                            <td
                              key={column.key || colIndex}
                              className={`data-table-td ${cellStyles} data-table-td-pinned`}
                              onClick={(e) => {
                                if (onCellClick) {
                                  e.stopPropagation();
                                  onCellClick(row, column, rowIndex, colIndex);
                                }
                              }}
                            >
                              {column.render ? (
                                column.render(cellValue, row, rowIndex)
                              ) : typeof cellValue === "boolean" ? (
                                <input
                                  type="checkbox"
                                  checked={cellValue}
                                  readOnly
                                  className="data-table-checkbox"
                                />
                              ) : typeof cellValue === "object" &&
                                cellValue !== null ? (
                                JSON.stringify(cellValue)
                              ) : (
                                cellValue
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Основная таблица с незакрепленными столбцами */}
          <div className="data-table-main-container" ref={mainContainerRef}>
            <table className="data-table">
              <thead>
                <tr>
                  {selectable && pinnedColumns.length === 0 && (
                    <th className="data-table-th-select">
                      <input
                        type="checkbox"
                        checked={
                          selectedRows.size === safeData.length &&
                          safeData.length > 0
                        }
                        onChange={() => {
                          if (selectedRows.size === safeData.length) {
                            setSelectedRows(new Set());
                            onSelectionChange && onSelectionChange([]);
                          } else {
                            setSelectedRows(
                              new Set(safeData.map((_, index) => index))
                            );
                            onSelectionChange &&
                              onSelectionChange(
                                safeData.map((_, index) => index)
                              );
                          }
                        }}
                      />
                    </th>
                  )}
                  {unpinnedColumns.map((column, index) => (
                    <th
                      key={column.key || index}
                      className={`data-table-th ${
                        column.sortable ? "sortable" : ""
                      } ${column.headerClassName || ""}`}
                      onClick={() => column.sortable && handleSort(column.key)}
                    >
                      {renderHeaderCellContent(
                        column,
                        <div
                          className={`data-table-th-content ${getTitleAlignment(
                            column
                          )}`}
                        >
                          <span className="data-table-th-text flex items-center justify-center gap-2">
                            {column.title}{" "}
                            {column.sortable && (
                              <span className="data-table-sort-icon">
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 14 14"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <g clip-path="url(#clip0_1_33)">
                                    <path
                                      d="M10.1391 13.7293L6.27802 9.86818L6.72139 9.4248L10.1391 12.8425L13.5567 9.4248L14.0001 9.86818L10.1391 13.7293Z"
                                      fill="white"
                                    />
                                    <path
                                      d="M9.82513 0.729858H10.4529V13.286H9.82513V0.729858Z"
                                      fill="white"
                                    />
                                    <path
                                      d="M7.27855 4.59084L3.86096 1.17326L0.443378 4.59084L0 4.14746L3.86096 0.286499L7.72193 4.14746L7.27855 4.59084Z"
                                      fill="white"
                                    />
                                    <path
                                      d="M3.54712 0.729858H4.17488V13.286H3.54712V0.729858Z"
                                      fill="white"
                                    />
                                  </g>
                                  <defs>
                                    <clipPath id="clip0_1_33">
                                      <rect
                                        width="14"
                                        height="14"
                                        fill="white"
                                      />
                                    </clipPath>
                                  </defs>
                                </svg>
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayData.length === 0 && pinnedColumns.length === 0 ? (
                  <tr className="data-table-row">
                    <td
                      colSpan={unpinnedColumns.length + (selectable ? 1 : 0)}
                      style={{
                        height: "200px",
                        padding: 0,
                      }}
                    >
                      {/* Пустая ячейка для сохранения структуры таблицы */}
                    </td>
                  </tr>
                ) : (
                  displayData.map((row, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className={`data-table-row ${
                        selectedRows.has(rowIndex) ? "selected" : ""
                      } ${onRowClick ? "cursor-pointer hover:bg-gray-50" : ""}`}
                      onClick={() => onRowClick && onRowClick(row, rowIndex)}
                    >
                      {selectable && pinnedColumns.length === 0 && (
                        <td className="data-table-td-select">
                          <input
                            type="checkbox"
                            checked={selectedRows.has(rowIndex)}
                            onChange={() => handleRowSelect(rowIndex)}
                          />
                        </td>
                      )}
                      {unpinnedColumns.map((column, colIndex) => {
                        const cellValue = row[column.key];
                        const cellStyles = getCellStyles(
                          column,
                          row,
                          cellValue
                        );

                        return (
                          <td
                            key={column.key || colIndex}
                            className={`data-table-td ${cellStyles}`}
                            id={`id-column-${colIndex}`}
                            onClick={(e) => {
                              if (onCellClick) {
                                e.stopPropagation();
                                onCellClick(row, column, rowIndex, colIndex);
                              }
                            }}
                          >
                            {column.render ? (
                              column.render(cellValue, row, rowIndex)
                            ) : typeof cellValue === "boolean" ? (
                              <input
                                type="checkbox"
                                checked={cellValue}
                                readOnly
                                className="data-table-checkbox"
                              />
                            ) : typeof cellValue === "object" &&
                              cellValue !== null ? (
                              JSON.stringify(cellValue)
                            ) : (
                              cellValue
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Overlay для состояния загрузки */}
          {loading && (
            <div className="data-table-empty-overlay">
              <div className="flex flex-col items-center justify-center gap-2">
                <Lottie
                  animationData={animationData}
                  loop={true}
                  style={{ width: 50, height: 50 }}
                />
                <div className="text-[#6C7A99]">Загрузка данных...</div>
              </div>
            </div>
          )}

          {/* Overlay для пустого состояния */}
          {!loading && displayData.length === 0 && (
            <div className="data-table-empty-overlay">
              Нет данных для отображения
            </div>
          )}
        </div>

        {/* Пагинация */}
      </div>
      <PaginationComponent />
    </div>
  );
};

export default DataTable;
