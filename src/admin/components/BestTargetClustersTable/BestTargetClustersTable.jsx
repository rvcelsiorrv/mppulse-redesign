import React, { useState, useEffect, useRef, useMemo, useContext } from "react";
import { Select, Spin, Tooltip } from "antd";
import { CardBody } from "../CardBody/CardBody";
import DataTable from "../DataTable/DataTable";
import axios from "axios";
import { showMessage } from "../../utils/notify";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";
import { ShopContext } from "../../providers/ShopContext";
import { useArticles } from "../../providers/ArticlesContext";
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
  const { selectedShop } = useContext(ShopContext);
  const { selectedArticles } = useArticles();

  // Получаем user_id из localStorage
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
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.BEST_TARGET_CLUSTERS_TABLE, false)
  );
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [sortConfig, setSortConfig] = useState({
    key: "rating",
    direction: "desc",
  });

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
    }, 0);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (searchAbortControllerRef.current) {
        searchAbortControllerRef.current.abort();
      }
    };
  }, [searchValue]);

  // Обновляем userId при изменении userInfo в localStorage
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

  // Загрузка данных таблицы
  useEffect(() => {
    if (!userId) {
      setTableData([]);
      return;
    }

    const fetchTableData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("authToken");
        const baseUrl = `${
          import.meta.env.VITE_BASE_URL
        }/v1/keyword-adv/get_data`;

        // Формируем параметры: всегда user_id и shop_id
        const params = {
          user_id: userId,
          shop_id: selectedShop,
        };

        // Приоритеты:
        // 1. Если выбраны категории в поиске - передаем только subject (не передаем product_ids)
        // 2. Если категории не выбраны, но выбраны артикулы - передаем только product_ids (не передаем subject)
        // 3. Если ничего не выбрано - не передаем ни subject, ни product_ids

        if (selectedCategories && selectedCategories.length > 0) {
          // Приоритет 1: выбраны категории - передаем только subject
          params.subject = selectedCategories; // Массив выбранных категорий
        } else {
          // Приоритет 2: категории не выбраны - проверяем артикулы
          // Сначала проверяем контекст, затем localStorage как fallback
          let articlesToUse = [];

          if (selectedArticles && selectedArticles.length > 0) {
            // Используем артикулы из контекста
            articlesToUse = selectedArticles;
          } else {
            // Fallback: проверяем localStorage
            const storageKey = `selectedArticles_${
              selectedShop || "default"
            }_advertising`;
            const savedArticlesData = localStorage.getItem(storageKey);

            if (savedArticlesData) {
              try {
                const parsed = JSON.parse(savedArticlesData);
                // Поддерживаем старый формат (только массив значений)
                if (Array.isArray(parsed)) {
                  articlesToUse = parsed;
                } else if (parsed.values) {
                  articlesToUse = parsed.values || [];
                }
              } catch (error) {
                console.error(
                  "Ошибка при парсинге данных из localStorage:",
                  error
                );
              }
            }
          }

          // Передаем product_ids только если есть артикулы
          if (articlesToUse.length > 0) {
            params.product_ids = articlesToUse;
          }
        }
        // Приоритет 3: ничего не выбрано - не передаем ни subject, ни product_ids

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

        // Обрабатываем новую структуру ответа
        let dataArray = [];

        if (
          response.data &&
          response.data.items &&
          Array.isArray(response.data.items)
        ) {
          // Новая структура с items
          dataArray = response.data.items;
        } else if (Array.isArray(response.data)) {
          // Старая структура (массив) - для обратной совместимости
          dataArray = response.data;
        } else if (response.data && Array.isArray(response.data.data)) {
          // Альтернативная структура
          dataArray = response.data.data;
        }

        // Преобразуем данные для таблицы
        const formattedData = dataArray.map((item) => ({
          cluster: item.cluster,
          subject: item.subject || "",
          keywords: item.keywords || [],
          stats: item.stats || {},
          // Добавляем поля из stats для удобства отображения
          conversion_to_cart: item.stats?.conversion_to_cart || 0,
          conversion_to_order: item.stats?.conversion_to_order || 0,
          orders: item.stats?.orders || 0,
          frequency: item.stats?.frequency || 0,
          cr: item.stats?.cr || null,
          cok: item.stats?.cok || null,
          rating: item.stats?.rating || null,
        }));

        setTableData(formattedData);
      } catch (error) {
        console.error("Ошибка при загрузке данных таблицы:", error);
        showMessage(
          "error",
          error?.response?.data?.message || "Не удалось загрузить данные"
        );
        setTableData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTableData();
  }, [userId, selectedShop, selectedCategories, selectedArticles]);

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
            conversion_to_cart: keyword.conversion_to_cart || 0,
            conversion_to_order: keyword.conversion_to_order || 0,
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
  };

  // Определение колонок таблицы
  const columns = useMemo(
    () => [
      {
        key: "cluster",
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            Кластер
          </div>
        ),
        tooltip:
          "Кластеры, по которым в выдаче чаще всего преобладает выбранный предмет",
        sortable: false,
        cellClassName: "text-left !px-4 !w-[120px]",
        render: (value, row) => {
          const isCluster = row.isCluster;
          const isExpanded = row.isExpanded;
          const clusterIndex = row.clusterIndex;

          if (isCluster) {
            // Используем название кластера для отслеживания развернутых строк
            const clusterName = value || "";
            const displayValue = clusterName || "-";
            return (
              <Tooltip
                arrow={false}
                color="white"
                mouseEnterDelay={0}
                overlayInnerStyle={{
                  borderRadius: "2px",
                  backgroundColor: "white",
                  border: "1px solid #E3E8F5",
                  padding: "10px 8px",
                  boxShadow: "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
                  zIndex: 9999,
                }}
                getPopupContainer={(triggerNode) => {
                  const wrapper =
                    triggerNode?.closest(".data-table-wrapper") ||
                    document.querySelector(".data-table-wrapper");
                  return wrapper || document.body;
                }}
                title={
                  <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                    {displayValue}
                  </div>
                }
              >
                <div className="flex items-center gap-2 w-full">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleRowExpand(clusterName);
                    }}
                    className="p-1 hover:bg-[#E9EEF5] rounded-[4px] transition-colors cursor-pointer flex items-center justify-center shrink-0"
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
                  <div className="text-[12px] text-[#1F2A44] leading-[16px] font-medium truncate max-w-full flex-1 min-w-0">
                    {displayValue}
                  </div>
                </div>
              </Tooltip>
            );
          } else {
            // Вложенная строка для keyword
            const keywordValue = row.keyword || "-";
            return (
              <div className="pl-6 w-full">
                <Tooltip
                  arrow={false}
                  color="white"
                  mouseEnterDelay={0}
                  overlayInnerStyle={{
                    borderRadius: "2px",
                    backgroundColor: "white",
                    border: "1px solid #E3E8F5",
                    padding: "10px 8px",
                    boxShadow: "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
                    zIndex: 9999,
                  }}
                  getPopupContainer={(triggerNode) => {
                    const wrapper =
                      triggerNode?.closest(".data-table-wrapper") ||
                      document.querySelector(".data-table-wrapper");
                    return wrapper || document.body;
                  }}
                  title={
                    <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                      {keywordValue}
                    </div>
                  }
                >
                  <div className="text-[12px] text-[#6C7A99] leading-[16px] truncate max-w-full">
                    {keywordValue}
                  </div>
                </Tooltip>
              </div>
            );
          }
        },
      },
      {
        key: "frequency",
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            Частотность
          </div>
        ),
        tooltip: "Частнотность кластера за месяц",
        sortable: true,
        cellClassName: "text-left !px-4 !w-[120px]",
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
      // {
      //   key: "subject",
      //   title: <div className="text-[12px] font-medium text-left">Предмет</div>,
      //   sortable: false,
      //   cellClassName: "text-left !px-4 min-w-[150px]",
      //   render: (value, row) => {
      //     const isKeyword = row.isKeyword;
      //     return (
      //       <span
      //         className={`text-[12px] ${
      //           isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
      //         }`}
      //       >
      //         {value || "-"}
      //       </span>
      //     );
      //   },
      // },
      // {
      //   key: "to_card",
      //   title: (
      //     <div className="text-[12px] font-medium text-left">
      //       Перешли в карточку
      //     </div>
      //   ),
      //   sortable: true,
      //   cellClassName: "text-left !px-4 min-w-[150px]",
      //   render: (value, row) => {
      //     const isKeyword = row.isKeyword;
      //     return (
      //       <span
      //         className={`text-[12px] ${
      //           isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
      //         }`}
      //       >
      //         {formatLocaleNumber(value)}
      //       </span>
      //     );
      //   },
      // },
      // {
      //   key: "to_cart",
      //   title: (
      //     <div className="text-[12px] font-medium text-left">
      //       Добавили в корзину
      //     </div>
      //   ),
      //   sortable: true,
      //   cellClassName: "text-left !px-4 min-w-[150px]",
      //   render: (value, row) => {
      //     const isKeyword = row.isKeyword;
      //     return (
      //       <span
      //         className={`text-[12px] ${
      //           isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
      //         }`}
      //       >
      //         {formatLocaleNumber(value)}
      //       </span>
      //     );
      //   },
      // },
      {
        key: "conversion_to_cart",
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            Конверсия в корзину
          </div>
        ),
        tooltip:
          "Общая доля добавлений в корзину от всех переходов в карточки товаров по кластеру (Клик→Корзина)",
        sortable: true,
        cellClassName: "text-left !px-4 !w-[120px]",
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
        key: "conversion_to_order",
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            Конверсия из корзины
          </div>
        ),
        tooltip:
          "Общая доля заказов от всех добавлений в корзину по кластеру (Корзина→Заказ)",
        sortable: true,
        cellClassName: "text-left !px-4 !w-[120px]",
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
      // {
      //   key: "orders",
      //   title: <div className="text-[12px] font-medium text-left">Заказы</div>,
      //   sortable: true,
      //   cellClassName: "text-left !px-4 min-w-[120px]",
      //   render: (value, row) => {
      //     const isKeyword = row.isKeyword;
      //     return (
      //       <span
      //         className={`text-[12px] ${
      //           isKeyword ? "text-[#9CA3AF]" : "text-[#6C7A99]"
      //         }`}
      //       >
      //         {formatLocaleNumber(value)}
      //       </span>
      //     );
      //   },
      // },
      {
        key: "cr",
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            CR, %
          </div>
        ),
        tooltip:
          "Общая конверсия кластера из перехода в заказ — доля заказов от количества переходов в карточки товаров по кластеру (Переход→Заказ)",
        sortable: true,
        cellClassName: "text-left !px-4 !w-[120px]",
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
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            COK, %
          </div>
        ),
        tooltip:
          "Среднее открытие карточек на пользователя — среднее число открытий карточек на одного пользователя по кластеру",
        sortable: true,
        cellClassName: "text-left !px-4 !w-[120px]",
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
        title: (
          <div className="!text-left !flex !items-center !justify-start min-h-[32px] text-[12px] font-medium">
            Рейтинг
          </div>
        ),
        tooltip:
          "Итоговая оценка кластера на основе CR и СОК (чем выше оба показателя, тем выше рейтинг)",
        sortable: true,
        cellClassName: "text-left !px-4 !w-[120px]",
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
                placeholder="Поиск предметов..."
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
          <div className="best-target-clusters-table-wrapper">
            <DataTable
              data={flattenedData}
              columns={columns}
              loading={loading}
              // height="400px"
              dynamicHeight={true}
              maxHeight="550px"
              titleCentered={false}
              clientSideSort={true}
              sortState={sortConfig}
              onSort={handleSort}
            />
          </div>
        </div>
      )}
    </CardBody>
  );
};

export default BestTargetClustersTable;
