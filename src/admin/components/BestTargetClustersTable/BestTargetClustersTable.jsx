import React, { useState, useEffect, useRef, useMemo } from "react";
import { Select, Spin } from "antd";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import axios from "axios";
import { showMessage } from "../../utils/notify";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";
import "./BestTargetClustersTable.css";

const formatLocaleNumber = (value, { defaultValue = 0, options } = {}) => {
  const resolvedValue = value ?? defaultValue;

  if (typeof resolvedValue === "number" && Number.isFinite(resolvedValue)) {
    return resolvedValue.toLocaleString("ru-RU", options);
  }

  return resolvedValue;
};

const BestTargetClustersTable = () => {
  const STORAGE_KEY = "best-target-clusters-selected-categories";

  // Загружаем выбранные категории из localStorage при инициализации
  const loadSelectedCategories = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (error) {
      console.error(
        "Ошибка при загрузке выбранных категорий из localStorage:",
        error
      );
    }
    return [];
  };

  const [searchValue, setSearchValue] = useState("");
  const [searchOptions, setSearchOptions] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState(
    loadSelectedCategories
  );
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.BEST_TARGET_CLUSTERS_TABLE, false)
  );
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  const debounceTimerRef = useRef(null);
  const searchAbortControllerRef = useRef(null);

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.BEST_TARGET_CLUSTERS_TABLE, isCollapsed);
  }, [isCollapsed]);

  // Дебаунсинг для поиска категорий
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (searchAbortControllerRef.current) {
      searchAbortControllerRef.current.abort();
    }

    if (!searchValue.trim()) {
      setSearchOptions([]);
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      setSearchLoading(true);
      searchAbortControllerRef.current = new AbortController();

      try {
        const token = localStorage.getItem("authToken");
        const baseUrl = `${
          import.meta.env.VITE_BASE_URL
        }/v1/keyword-adv/search`;

        const response = await axios.get(baseUrl, {
          params: {
            query: searchValue.trim(),
          },
          headers: {
            Authorization: token || "",
          },
          signal: searchAbortControllerRef.current.signal,
        });

        if (Array.isArray(response.data)) {
          const options = response.data.map((item) => ({
            value: item,
            label: item,
          }));
          setSearchOptions(options);
        } else {
          setSearchOptions([]);
        }
      } catch (error) {
        if (error.name !== "CanceledError") {
          console.error("Ошибка при поиске категорий:", error);
          setSearchOptions([]);
        }
      } finally {
        setSearchLoading(false);
      }
    }, 500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (searchAbortControllerRef.current) {
        searchAbortControllerRef.current.abort();
      }
    };
  }, [searchValue]);

  // Загрузка данных таблицы после выбора категорий
  useEffect(() => {
    if (!selectedCategories || selectedCategories.length === 0) {
      setTableData([]);
      setTotalItems(0);
      setTotalPages(1);
      return;
    }

    const fetchTableData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("authToken");
        const baseUrl = `${
          import.meta.env.VITE_BASE_URL
        }/v1/keyword-adv/get_data`;

        // Формируем параметры для массива категорий
        // subject передается как массив - каждая категория будет отдельным параметром
        // Например: ?subject=шкаф&subject=игрушки&current_page=1&per_page=25
        const params = {
          subject: selectedCategories, // Массив выбранных категорий
          current_page: currentPage,
          per_page: pageSize,
        };

        const response = await axios.get(baseUrl, {
          params: params,
          paramsSerializer: (params) => {
            const searchParams = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => {
              if (Array.isArray(value)) {
                // Для массивов добавляем каждый элемент как отдельный параметр с тем же ключом
                value.forEach((v) => searchParams.append(key, v));
              } else if (
                value !== undefined &&
                value !== null &&
                value !== ""
              ) {
                searchParams.append(key, value);
              }
            });
            return searchParams.toString();
          },
          headers: {
            Authorization: token || "",
          },
        });

        // Обрабатываем новую структуру ответа с серверной пагинацией
        let dataArray = [];
        let responseTotalItems = 0;
        let responseTotalPages = 1;

        if (
          response.data &&
          response.data.items &&
          Array.isArray(response.data.items)
        ) {
          // Новая структура с пагинацией
          dataArray = response.data.items;
          responseTotalItems = response.data.total_items || 0;
          responseTotalPages = response.data.total_pages || 1;
        } else if (Array.isArray(response.data)) {
          // Старая структура (массив) - для обратной совместимости
          dataArray = response.data;
          responseTotalItems = response.data.length;
          responseTotalPages = Math.ceil(responseTotalItems / pageSize) || 1;
        } else if (response.data && Array.isArray(response.data.data)) {
          // Альтернативная структура
          dataArray = response.data.data;
          responseTotalItems = response.data.total || response.data.data.length;
          responseTotalPages = Math.ceil(responseTotalItems / pageSize) || 1;
        }

        // Преобразуем данные для таблицы
        const formattedData = dataArray.map((item) => ({
          cluster: item.cluster,
          subject: item.subject || "",
          keywords: item.keywords || [],
          stats: item.stats || {},
          // Добавляем поля из stats для удобства отображения
          to_card: item.stats?.to_card || 0,
          to_cart: item.stats?.to_cart || 0,
          orders: item.stats?.orders || 0,
          frequency: item.stats?.frequency || 0,
          cr: item.stats?.cr || null,
          cok: item.stats?.cok || null,
          rating: item.stats?.rating || null,
        }));

        setTableData(formattedData);
        setTotalItems(responseTotalItems);
        setTotalPages(responseTotalPages);
      } catch (error) {
        console.error("Ошибка при загрузке данных таблицы:", error);
        showMessage(
          "error",
          error?.response?.data?.message || "Не удалось загрузить данные"
        );
        setTableData([]);
        setTotalItems(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    };

    fetchTableData();
  }, [selectedCategories, currentPage, pageSize]);

  const handleSearchChange = (value) => {
    setSearchValue(value);
    if (!value) {
      setSearchOptions([]);
    }
  };

  const handleCategoriesChange = (values) => {
    const newCategories = values || [];
    setSelectedCategories(newCategories);

    // Сохраняем выбранные категории в localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newCategories));
    } catch (error) {
      console.error(
        "Ошибка при сохранении выбранных категорий в localStorage:",
        error
      );
    }

    setCurrentPage(1); // Сбрасываем на первую страницу при изменении категорий
    setExpandedRows(new Set()); // Сбрасываем развернутые строки при смене категорий
    setSortConfig({ key: null, direction: null }); // Сбрасываем сортировку при изменении категорий
  };

  // Функция для разворачивания/сворачивания строк
  // Поддерживает разворачивание нескольких строк одновременно
  // Используем название кластера вместо индекса для сохранения состояния при сортировке
  const toggleRowExpand = (clusterName) => {
    // Используем функциональное обновление для получения актуального состояния
    setExpandedRows((prevExpanded) => {
      const newExpanded = new Set(prevExpanded);
      if (newExpanded.has(clusterName)) {
        // Сворачиваем строку
        newExpanded.delete(clusterName);
      } else {
        // Разворачиваем строку (можно развернуть несколько одновременно)
        newExpanded.add(clusterName);
      }
      return newExpanded;
    });
  };

  // Функция для сортировки кластеров
  const sortClusters = (clusters, columnKey, direction) => {
    if (!columnKey || !direction) return clusters;

    return [...clusters].sort((a, b) => {
      const aVal = a[columnKey];
      const bVal = b[columnKey];

      // Обработка null/undefined - считаем их "меньше всех"
      // При сортировке по возрастанию null идут в начало, по убыванию - в конец
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) {
        // aVal null - при asc идем в начало (-1), при desc в конец (1)
        return direction === "asc" ? -1 : 1;
      }
      if (bVal == null) {
        // bVal null - при asc идем в начало (1), при desc в конец (-1)
        return direction === "asc" ? 1 : -1;
      }

      // Сравнение чисел
      if (typeof aVal === "number" && typeof bVal === "number") {
        return direction === "asc" ? aVal - bVal : bVal - aVal;
      }

      // Преобразуем в строки для сравнения
      const aStr = String(aVal);
      const bStr = String(bVal);
      return direction === "asc"
        ? aStr.localeCompare(bStr, "ru")
        : bStr.localeCompare(aStr, "ru");
    });
  };

  // Сортируем кластеры перед созданием flattenedData
  const sortedTableData = useMemo(() => {
    if (!sortConfig.key || !sortConfig.direction) {
      return tableData;
    }
    return sortClusters(tableData, sortConfig.key, sortConfig.direction);
  }, [tableData, sortConfig]);

  // Преобразуем данные для отображения с вложенностью
  // При серверной пагинации используем данные напрямую (без клиентской пагинации)
  const flattenedData = useMemo(() => {
    const result = [];
    sortedTableData.forEach((clusterRow, localIndex) => {
      // Используем название кластера для отслеживания развернутых строк
      // Это позволяет сохранить состояние развернутости при сортировке
      const clusterName = clusterRow.cluster || "";
      const isExpanded = expandedRows.has(clusterName);

      // Добавляем строку кластера
      result.push({
        ...clusterRow,
        isCluster: true,
        clusterIndex: localIndex, // Используем локальный индекс для серверной пагинации
        isExpanded: isExpanded,
      });

      // Если строка развернута, добавляем вложенные строки для keywords
      if (isExpanded && clusterRow.keywords) {
        clusterRow.keywords.forEach((keyword, keywordIndex) => {
          result.push({
            keyword: keyword.keyword || "",
            subject: keyword.subject || "",
            to_card: keyword.to_card || 0,
            to_cart: keyword.to_cart || 0,
            orders: keyword.orders || 0,
            frequency: keyword.frequency || 0,
            cr: keyword.cr || null,
            cok: keyword.cok || null,
            rating: keyword.rating || null,
            isKeyword: true,
            clusterIndex: localIndex,
            keywordIndex,
          });
        });
      }
    });
    return result;
  }, [sortedTableData, expandedRows]);

  // Обработчик сортировки
  const handleSort = (columnKey, direction) => {
    setSortConfig({ key: columnKey, direction });
    // Сбрасываем страницу на первую при сортировке
    setCurrentPage(1);
  };

  // Определение колонок таблицы
  const columns = useMemo(
    () => [
      {
        key: "cluster",
        title: <div className="text-[12px] font-medium text-left">Кластер</div>,
        sortable: false,
        cellClassName: "text-left !px-4 min-w-[200px]",
        render: (value, row) => {
          const isCluster = row.isCluster;
          const isExpanded = row.isExpanded;
          const clusterIndex = row.clusterIndex;

          if (isCluster) {
            // Используем название кластера для отслеживания развернутых строк
            const clusterName = value || "";
            return (
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleRowExpand(clusterName);
                  }}
                  className="p-1 hover:bg-[#E9EEF5] rounded-[4px] transition-colors cursor-pointer flex items-center justify-center flex-shrink-0"
                  title={isExpanded ? "Свернуть" : "Развернуть"}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={`transition-transform ${
                      isExpanded ? "rotate-90" : ""
                    }`}
                  >
                    <path
                      d="M4.5 3L7.5 6L4.5 9"
                      stroke="#6C7A99"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div className="text-[12px] text-[#1F2A44] leading-[16px] font-medium">
                  {value || "-"}
                </div>
              </div>
            );
          } else {
            // Вложенная строка для keyword
            return (
              <div className="flex items-center gap-2 pl-6">
                <div className="text-[12px] text-[#6C7A99] leading-[16px]">
                  {row.keyword || "-"}
                </div>
              </div>
            );
          }
        },
      },
      {
        key: "subject",
        title: (
          <div className="text-[12px] font-medium text-left">Категория</div>
        ),
        sortable: false,
        cellClassName: "text-left !px-4 min-w-[150px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {value || "-"}
            </span>
          );
        },
      },
      {
        key: "to_card",
        title: (
          <div className="text-[12px] font-medium text-left">
            Переходы в карточку
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[150px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value)}
            </span>
          );
        },
      },
      {
        key: "to_cart",
        title: (
          <div className="text-[12px] font-medium text-left">
            Переходы в корзину
          </div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[150px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value)}
            </span>
          );
        },
      },
      {
        key: "orders",
        title: <div className="text-[12px] font-medium text-left">Заказы</div>,
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[120px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value)}
            </span>
          );
        },
      },
      {
        key: "frequency",
        title: (
          <div className="text-[12px] font-medium text-left">Частотность</div>
        ),
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[120px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value)}
            </span>
          );
        },
      },
      {
        key: "cr",
        title: <div className="text-[12px] font-medium text-left">CR, %</div>,
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          if (value === null || value === undefined) {
            return (
              <span
                className={`text-[12px] ${
                  isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
                }`}
              >
                -
              </span>
            );
          }
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value, {
                options: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
              })}
              %
            </span>
          );
        },
      },
      {
        key: "cok",
        title: <div className="text-[12px] font-medium text-left">COK, %</div>,
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[100px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          if (value === null || value === undefined) {
            return (
              <span
                className={`text-[12px] ${
                  isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
                }`}
              >
                -
              </span>
            );
          }
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value, {
                options: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
              })}
              %
            </span>
          );
        },
      },
      {
        key: "rating",
        title: <div className="text-[12px] font-medium text-left">Рейтинг</div>,
        sortable: true,
        cellClassName: "text-left !px-4 min-w-[120px]",
        render: (value, row) => {
          const isKeyword = row.isKeyword;
          if (value === null || value === undefined) {
            return (
              <span
                className={`text-[12px] ${
                  isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
                }`}
              >
                -
              </span>
            );
          }
          return (
            <span
              className={`text-[12px] ${
                isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
              }`}
            >
              {formatLocaleNumber(value, {
                options: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
              })}
            </span>
          );
        },
      },
    ],
    []
  );

  // Конфигурация серверной пагинации
  const paginationConfig = useMemo(
    () => ({
      currentPage,
      itemsPerPage: pageSize,
      totalItems: totalItems,
      totalPages: totalPages,
      serverSide: true,
      onPageChange: (page) => {
        setCurrentPage(page);
        setExpandedRows(new Set()); // Сбрасываем развернутые строки при смене страницы
      },
      onItemsPerPageChange: (value) => {
        setPageSize(value);
        setCurrentPage(1);
        setExpandedRows(new Set()); // Сбрасываем развернутые строки при изменении размера страницы
      },
    }),
    [currentPage, pageSize, totalItems, totalPages]
  );

  return (
    <CardBody>
      <div
        className={`flex max-[470px]:flex-col max-[470px]:items-start max-[470px]:gap-2 items-center justify-between ${
          isCollapsed ? "mb-0" : "mb-[15px]"
        }`}
      >
        <div className="flex max-[800px]:flex-col gap-4 min-[800px]:items-center w-full">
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
            <div className="text-[#1F2A44] text-[14px] font-bold leading-[20.3px]w-full">
              Лучшие целевые кластеры
            </div>
          </div>
          {!isCollapsed && (
            <div className="w-full min-[800px]:max-w-[400px]">
              <Select
                mode="multiple"
                showSearch
                arrow={false}
                suffixIcon={null}
                allowClear
                value={selectedCategories}
                options={searchOptions}
                onSearch={handleSearchChange}
                onChange={handleCategoriesChange}
                onClear={handleCategoriesChange}
                placeholder="Поиск категорий..."
                style={{ width: "100%" }}
                filterOption={false}
                notFoundContent={
                  searchLoading ? (
                    <Spin size="small" />
                  ) : searchValue.trim() ? (
                    "Нет результатов"
                  ) : (
                    "Введите текст для поиска"
                  )
                }
                maxTagCount="responsive"
                listHeight={400}
                className="best-target-clusters-select"
              />
            </div>
          )}
        </div>
      </div>
      {!isCollapsed && (
        <div className="flex flex-col gap-4">
          {!selectedCategories || selectedCategories.length === 0 ? (
            <div className="flex items-center justify-center py-12 border border-[#e3e8f5] rounded-[8px] min-h-[250px]">
              <p className="text-[16px] text-[#6C7A99] font-light">
                Выберите категорию в поиске
              </p>
            </div>
          ) : (
            <DataTable
              isDashboardTable={true}
              data={flattenedData}
              columns={columns}
              loading={loading}
              pagination={paginationConfig}
              height="400px"
              titleCentered={false}
              clientSideSort={false}
              sortState={sortConfig}
              onSort={handleSort}
            />
          )}
        </div>
      )}
    </CardBody>
  );
};

export default BestTargetClustersTable;
