import React, { useContext, useEffect, useRef } from "react";
import { useState } from "react";
import { CustomDateRangePicker } from "../../CustomRange/CustomRangePicker.jsx";
import dayjs from "dayjs";
import CollapsibleForm from "./CollapsibleForm.jsx";
import axios from "axios";
import { ShopContext } from "../../../providers/ShopContext.jsx";
import Selected from "../../Selected";
import MultiSelectArticle from "../../MultiSelectArticle/MultiSelectArticle";
import { useViewport } from "../../../hooks/use-viewport";
import { useMediaQuery } from "react-responsive";
import Button from "../../Button";
import "./CostPrice.css";
import CostPriceExcelImport from "./CostPriceExcelImport.jsx";
import CostPriceExcelImportWrapper from "./CostPriceExcelImportWrapper.jsx";
import { showMessage } from "../../../utils/notify.js";
import { Tooltip } from "antd";
import InstructionButton from "../../InstructionButton/InstructionButton.jsx";
import Lottie from "lottie-react";
import animationData from "../../../assets/anims/anim170ms.json";

export const CostPrice = () => {
  const isDesktop = !/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const [isImportOpen, setImportOpen] = useState(false);
  const [dataCostData, setCostData] = useState([]);
  const [loading, setLoading] = useState(true);
  const { selectedShop } = useContext(ShopContext);

  // Состояния для фильтров
  const [brands, setBrands] = useState("all");
  const [allBrands, setAllBrands] = useState([]);
  const [categories, setCategories] = useState("all");
  const [allCategories, setAllCategories] = useState([]);
  const [query, setQuery] = useState([]);

  // Состояния для пагинации
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Состояние для отслеживания рендеринга CollapsibleForm компонентов
  const [isCollapsibleFormsRendered, setIsCollapsibleFormsRendered] =
    useState(false);

  // Рефы для оптимизации запросов (как в CardList и BigChart)
  const prevParamsRef = useRef(""); // Храним предыдущие параметры для сравнения
  const isFirstRun = useRef(true); // Флаг для первого запуска
  const debounceTimerRef = useRef(null); // Таймер для дебаунсинга

  // Обработка изменения query с поддержкой как строк, так и объектов
  const handleQueryChange = (values) => {
    setQuery(values);
  };

  // Обработчики пагинации
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Сбрасываем на первую страницу
  };

  // Хуки для адаптивности
  const smScreen = useMediaQuery({ maxWidth: 560 });
  const [_, width] = useViewport();

  // Функция для получения брендов из API
  const fetchBrands = async () => {
    if (selectedShop === null) {
      return;
    }

    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo"));
      const userID = userInfo?.id;
      const shopID = selectedShop;

      if (!userID || !shopID) {
        return;
      }

      const response = await axios.get(
        `${
          import.meta.env.VITE_BASE_URL
        }/v1/users/${userID}/products/brands?user_id=${userID}&shop_id=${shopID}`,
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
        }
      );

      const brandList = Array.isArray(response.data?.brands)
        ? response.data.brands.filter(Boolean)
        : [];
      setAllBrands(brandList);
    } catch (error) {
      console.error("Error fetching brands:", error);
      setAllBrands([]);
    }
  };

  // Функция для получения категорий из API
  const fetchCategories = async () => {
    if (selectedShop === null) {
      return;
    }

    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo"));
      const userID = userInfo?.id;
      const shopID = selectedShop;

      if (!userID || !shopID) {
        return;
      }

      const response = await axios.get(
        `${
          import.meta.env.VITE_BASE_URL
        }/v1/users/${userID}/products/subjects?user_id=${userID}&shop_id=${shopID}`,
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
        }
      );

      const categoryList = Array.isArray(response.data?.subjects)
        ? response.data.subjects.filter(Boolean)
        : [];
      setAllCategories(categoryList);
    } catch (error) {
      console.error("Error fetching categories:", error);
      setAllCategories([]);
    }
  };

  // Оптимизированная функция для загрузки данных (как в CardList)
  const loadData = async () => {
    // Не делаем запрос, пока selectedShop еще не загружен (null)
    if (selectedShop === null) {
      return;
    }

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const makeRequest = async () => {
      setLoading(true);
      try {
        const userInfo = JSON.parse(localStorage.getItem("userInfo"));
        const userID = userInfo?.id;
        const shopID = selectedShop;

        if (!shopID) {
          setLoading(false);
          return;
        }

        // Создаем параметры запроса
        const params = {
          user_id: userID,
          shop_id: shopID,
          current_page: currentPage,
          per_page: itemsPerPage,
        };

        // Добавляем параметры фильтрации
        if (brands !== "all" && brands !== "Бренды") {
          params.brand = brands;
        }
        if (categories !== "all" && categories !== "Категории") {
          params.subject = categories;
        }
        if (query && query.length > 0) {
          params.query = query
            .map((selectedItem) => {
              if (typeof selectedItem === "object") {
                return selectedItem.vendor_code || selectedItem.value;
              } else if (typeof selectedItem === "string") {
                return selectedItem;
              }
              return null;
            })
            .filter(Boolean);
        }

        // Создаем ключ для сравнения параметров (как в CardList)
        const paramsKey = JSON.stringify({
          user_id: params.user_id,
          shop_id: params.shop_id,
          current_page: params.current_page,
          per_page: params.per_page,
          brand: params.brand,
          subject: params.subject,
          query: params.query,
        });

        // Пропускаем если параметры не изменились
        if (prevParamsRef.current === paramsKey) {
          return;
        }

        prevParamsRef.current = paramsKey;

        // Создаем URLSearchParams для запроса
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            value.forEach((v) => searchParams.append(key, v));
          } else if (value !== undefined && value !== null && value !== "") {
            searchParams.append(key, value);
          }
        });

        const url = `${import.meta.env.VITE_BASE_URL}/v1/cost_prices/periods`;
        const finalUrl = `${url}?${searchParams.toString()}`;

        // Загружаем данные только с /v1/cost_prices/periods
        const response = await axios.get(finalUrl, {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
        });

        const data = response.data;
        const items = data.items || [];

        // Обновляем информацию о пагинации
        if (data.total_pages !== undefined) {
          setTotalPages(data.total_pages);
          setTotalItems(data.total_items || items.length);
        } else if (data.pagination) {
          setTotalPages(data.pagination.total_pages || 1);
          setTotalItems(data.pagination.total_items || items.length);
        } else {
          setTotalPages(1);
          setTotalItems(items.length);
        }

        setCostData(items);
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    makeRequest();
  };

  // Загрузка брендов и категорий при изменении магазина
  useEffect(() => {
    if (selectedShop === null) {
      return;
    }

    fetchBrands();
    fetchCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShop]);

  // Загрузка данных при изменении магазина (как в CardList)
  useEffect(() => {
    // Не делаем запрос, пока selectedShop еще не загружен (null)
    if (selectedShop === null) {
      return;
    }

    // Сбрасываем фильтры и пагинацию при смене магазина
    setBrands("all");
    setCategories("all");
    setQuery([]);
    setCurrentPage(1);
    setItemsPerPage(10);

    // Очищаем предыдущие параметры при смене магазина
    prevParamsRef.current = "";

    // Для первого запуска даем небольшую задержку
    let timer;
    if (isFirstRun.current) {
      isFirstRun.current = false;
      timer = setTimeout(() => {
        loadData();
      }, 100);
    } else {
      // Добавляем дебаунсинг для последующих запросов
      debounceTimerRef.current = setTimeout(() => {
        loadData();
      }, 300);
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [selectedShop]);

  // Дебаунсированная загрузка данных при изменении фильтров и пагинации (как в BigChart)
  useEffect(() => {
    if (!selectedShop) {
      return;
    }

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Добавляем дебаунсинг для запросов
    debounceTimerRef.current = setTimeout(() => {
      loadData();
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [brands, categories, query, currentPage, itemsPerPage, selectedShop]);

  // Отслеживание рендеринга CollapsibleForm компонентов
  useEffect(() => {
    if (dataCostData.length > 0) {
      // Небольшая задержка для обеспечения полного рендеринга
      const timer = setTimeout(() => {
        setIsCollapsibleFormsRendered(true);
      }, 100);

      return () => clearTimeout(timer);
    } else {
      setIsCollapsibleFormsRendered(false);
    }
  }, [dataCostData]);

  // Функция для обновления данных после изменений в CollapsibleForm
  const refreshData = async () => {
    if (selectedShop) {
      // Очищаем предыдущие параметры для принудительного обновления
      prevParamsRef.current = "";
      await loadData();
    }
  };

  // Компонент пагинации
  const PaginationComponent = () => {
    const [showAllPages, setShowAllPages] = useState(false);

    // Вычисляем диапазон отображаемых товаров на основе данных с сервера
    const startItem = (currentPage - 1) * itemsPerPage + 1;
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
      <div className="pagination-container !p-0 !flex !items-start mt-6 mb-10">
        <div className="flex flex-col !gap-9">
          <div className="pagination-info !text-[#6C7A99] !text-[12px] pl-1 tracking-[0.25px] h-[22px] !flex !items-center !justify-start">
            {!smScreen && "Отображается"} {endItem} товаров из {totalItems}
          </div>
        </div>

        <div className="pagination-controls flex flex-col !items-end !justify-end !gap-4">
          <div className="pagination-items-per-page !gap-3">
            <span className="!text-[#6C7A99] !text-[12px]">
              {!smScreen ? "Показывать на странице..." : "Показывать по..."}
            </span>
            <select
              value={itemsPerPage}
              onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
              className="pagination-select !w-[47px] !h-[22px] !text-[13px] !text-[#6C7A99] !m-0 !p-0 !leading-[15px]"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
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
                  strokeLinecap="round"
                  strokeLinejoin="round"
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
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const handleDownloadExcel = async () => {
    const loadingKey = "cost-price-excel-loading";
    showMessage("loading", "Загрузка...", { key: loadingKey, duration: 0 });

    const userInfoRaw = localStorage.getItem("userInfo");
    let userId = null;

    try {
      userId = userInfoRaw ? JSON.parse(userInfoRaw)?.id : null;
    } catch (error) {
      console.error("Не удалось распарсить userInfo из localStorage:", error);
    }

    if (!userId || !selectedShop) {
      showMessage("error", "Ошибка", { key: loadingKey });
      return;
    }

    if (!Array.isArray(dataCostData) || dataCostData.length === 0) {
      showMessage("warning", "Нет данных для экспорта", { key: loadingKey });
      return;
    }

    const baseUrl = import.meta.env.VITE_BASE_URL;
    const token = localStorage.getItem("authToken");

    if (!baseUrl) {
      showMessage("error", "Ошибка", { key: loadingKey });
      return;
    }

    try {
      const response = await axios.post(
        `${baseUrl}/excel/generate`,
        {
          type: "cost_prices",
          user_id: userId,
          shop_id: selectedShop,
          payload: dataCostData,
        },
        {
          responseType: "blob",
          headers: {
            ...(token ? { Authorization: token } : {}),
          },
        }
      );

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "cost_price.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      showMessage("success", "Файл скачан", { key: loadingKey });
    } catch (error) {
      console.error("Ошибка при скачивании cost_price:", error);
      showMessage("error", "Ошибка при скачивании", { key: loadingKey });
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center mb-[80px]">
      <div className="w-full">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-3 min-[560px]:flex-row w-full mb-4">
            <div className="flex items-center gap-3">
              <Selected
                isGroupCreateSelect
                placeholder=""
                width={smScreen ? "100%" : "118px"}
                value={brands}
                onChange={setBrands}
                options={["Бренды", ...allBrands]}
                isMainSelectNotSecondary={true}
              />
              <Selected
                isGroupCreateSelect
                placeholder=""
                width={smScreen ? "100%" : "118px"}
                value={categories}
                onChange={setCategories}
                options={["Категории", ...allCategories]}
                isMainSelectNotSecondary={true}
              />
            </div>
            <div className="max-[900px]:w-full">
              <MultiSelectArticle
                allowGroups={false}
                value={query}
                width={width < 900 ? "100%" : "303px"}
                onChange={handleQueryChange}
                placeholder="Поиск..."
                singleSelect={true}
                returnObjects={true}
              />
            </div>
            <InstructionButton
              className="max-[410px]:w-full block max-[1300px]:!hidden"
              style={{ height: "36px" }}
            />
          </div>
          {isDesktop && (
            <div className="flex items-center justify-start gap-2 mb-4">
              <>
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
                  overlayClassName="operating-tooltip"
                  title={
                    <div
                      // style={{ display: "flex", flexDirection: "column", gap: 4 }}
                      className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center"
                    >
                      Импорт
                    </div>
                  }
                >
                  <button
                    className="cursor-pointer"
                    onClick={() => setImportOpen(true)}
                  >
                    <svg
                      width="20px"
                      height="20px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M13.5 3H12H8C6.34315 3 5 4.34315 5 6V18C5 19.6569 6.34315 21 8 21H12M13.5 3L19 8.625M13.5 3V7.625C13.5 8.17728 13.9477 8.625 14.5 8.625H19M19 8.625V11.8125"
                        stroke="#3f6be9"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                      <path
                        d="M17.5 15V21M17.5 21L15 18.5M17.5 21L20 18.5"
                        stroke="#3f6be9"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </Tooltip>

                {isImportOpen && (
                  <CostPriceExcelImportWrapper
                    onClose={() => setImportOpen(false)}
                  />
                )}
              </>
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
                overlayClassName="operating-tooltip"
                title={
                  <div
                    // style={{ display: "flex", flexDirection: "column", gap: 4 }}
                    className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center"
                  >
                    Экспорт
                  </div>
                }
              >
                <button
                  type="button"
                  className="cursor-pointer"
                  onClick={handleDownloadExcel}
                >
                  <svg
                    width="20px"
                    height="20px"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.5 3H12H8C6.34315 3 5 4.34315 5 6V18C5 19.6569 6.34315 21 8 21H12M13.5 3L19 8.625M13.5 3V7.625C13.5 8.17728 13.9477 8.625 14.5 8.625H19M19 8.625V11.8125"
                      stroke="#3f6be9"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      d="M17.5 21V15M17.5 15L15 17.5M17.5 15L20 17.5"
                      stroke="#3f6be9"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
              </Tooltip>
            </div>
          )}
        </div>
        <div className="space-y-4 w-full">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8">
              <Lottie
                animationData={animationData}
                loop={true}
                style={{ width: 50, height: 50 }}
              />
              <div className="text-[#6C7A99]">Загрузка данных...</div>
            </div>
          ) : dataCostData.length === 0 ? (
            <p className="text-[#6C7A99] text-[16px] text-center">Данных нет</p>
          ) : (
            dataCostData.map((item, index) => {
              // Находим последний период по последней дате для отображения в заголовке
              let lastPeriod = null;
              if (item.periods && item.periods.length > 0) {
                // Фильтруем периоды с датами (исключаем базовый период)
                const periodsWithDates = item.periods.filter(
                  (period) => !period.is_default && period.date
                );

                if (periodsWithDates.length > 0) {
                  // Сортируем по дате в порядке убывания и берем первый (самый поздний)
                  periodsWithDates.sort((a, b) => {
                    const dateA = dayjs(a.date);
                    const dateB = dayjs(b.date);
                    // Сортируем в порядке убывания: более поздние даты идут первыми
                    if (dateB.isAfter(dateA)) return 1;
                    if (dateB.isBefore(dateA)) return -1;
                    return 0;
                  });
                  lastPeriod = periodsWithDates[0];
                } else {
                  // Если периодов с датами нет, используем базовый период
                  lastPeriod = item.periods.find((period) => period.is_default);
                }
              }

              const costValue = lastPeriod?.cost_price || 0;
              const ffValue = lastPeriod?.ff || 0;
              const sizes = lastPeriod?.sizes || [];

              // Используем product_id как id, если id равен 0 или отсутствует
              const itemId =
                item.id && item.id !== 0 ? item.id : item.product_id || index;

              return (
                <CollapsibleForm
                  key={itemId}
                  id={item.id}
                  title={item.vendor_code}
                  subject={item.subject}
                  brand={item.brand}
                  cost={costValue}
                  ff={ffValue}
                  sku={item.sku}
                  productId={item.product_id}
                  sizes={sizes}
                  period={item.periods || []}
                  activePeriod={item.period_id}
                  img={item.photo}
                  onDataChange={refreshData}
                  // Данные уже приходят отфильтрованными из /cost_prices/periods
                />
              );
            })
          )}
        </div>

        {/* Компонент пагинации */}
        {isCollapsibleFormsRendered && <PaginationComponent />}
      </div>
    </div>
  );
};
