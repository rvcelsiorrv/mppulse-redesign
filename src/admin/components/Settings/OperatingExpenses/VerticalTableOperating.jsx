import React from "react";
import DataTable from "../../DataTable/DataTable";
import trash from "../../../assets/icons/trash.svg";
import copy from "../../../assets/icons/solar_copy-bold.svg";
import pen from "../../../assets/icons/pen.svg";
import Input from "../../Input";
import Checkbox from "antd/es/checkbox/Checkbox";
import { useState, useEffect, useContext } from "react";
import { Tooltip } from "antd";
import { ShopContext } from "../../../providers/ShopContext";
import axios from "axios";
import Modal from "../../Modal";
import Selected from "../../Selected";
import MultiSelectArticle from "../../MultiSelectArticle/MultiSelectArticle";
import { CustomDateRangePicker } from "../../CustomRange/CustomRangePicker";
import dayjs from "dayjs";
import { SearchInput } from "../../SearchInput";
import Button from "../../Button";
import plus from "../../../assets/ic_baseline-plus.svg";
import { showMessage } from "../../../utils/notify";
import Lottie from "lottie-react";
import animationData from "../../../assets/anims/anim170ms.json";

export const VerticalTableOperating = ({
  onSort,
  onCellClick,
  onRowClick,
  onSelectionChange,
  handleEditExpense,
  items,
  setItems,
  isOpen,
  isOpen1,
  isOpenFrom1,
  setIsOpenFrom1,
  setIsOpen1,
  setIsOpen,
  filters,
  availableFilters,
  setAvailableFilters,
  // Состояния для модалки
  amount,
  setAmount,
  state,
  setState,
  operationType,
  setOperationType,
  selected,
  setSelected,
  selecte,
  setSelecte,
  brand,
  setBrand,
  shop,
  setShop,
  frequency,
  setFrequency,
  expenseDate,
  setExpenseDate,
  fromTime,
  setFromTime,
  toTime,
  setToTime,
  localDateRange,
  setLocalDateRange,
  article,
  setArticle,
  editingExpense,
  setEditingExpense,
  // Локальные состояния для календаря в модальном окне
  modalDateRange,
  setModalDateRange,
  tempDateFrom,
  setTempDateFrom,
  tempDateTo,
  setTempDateTo,
  selectedProductsIds,
  setSelectedProductsIds,
  multiSelectResetKey,
  setMultiSelectResetKey,
  ...otherProps
}) => {
  const [userId, setUserId] = useState(null);
  const [shops, setShops] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [allBrands, setAllBrands] = useState([]);
  const [allCateg, setAllCateg] = useState([]);
  const [query, setQuery] = useState("");
  const [distributionMethodTooltip, setDistributionMethodTooltip] =
    useState("");
  const [distributionTypeTooltip, setDistributionTypeTooltip] = useState("");
  const { selectedShop } = useContext(ShopContext);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [expenseIdToDelete, setExpenseIdToDelete] = useState(null);
  // const [items, setItems] = useState([]);
  const ButtonName = (
    <h3 className="flex items-center px-[21px] gap-2">
      Добавить <img src={plus} alt="+" />
    </h3>
  );
  const frequencyOptions = [
    { label: "Ежедневно", value: "daily" },
    { label: "Еженедельно", value: "weekly" },
    { label: "Ежемесячно", value: "monthly" },
    { label: "Ежегодно", value: "yearly" },
  ];
  // Функция для сброса всех полей формы
  const resetFormFields = () => {
    setAmount("");
    setState("");
    setArticle("");
    setExpenseDate("");
    setShop("");
    setBrand("");
    setFrequency("");
    setEditingExpense(null);
    setOperationType("Разовая");
    setSelected("sales");
    setSelecte("store");
    if (setTempDateFrom) setTempDateFrom(null);
    if (setTempDateTo) setTempDateTo(null);
    if (setModalDateRange) setModalDateRange([null, null]);
    // Очищаем поиск артикулов
    clearArticleSearch();
  };

  // Функция для сброса только даты
  const handleDateReset = () => {
    if (setTempDateFrom) setTempDateFrom(null);
    if (setTempDateTo) setTempDateTo(null);
    if (setModalDateRange) setModalDateRange([null, null]);
    setExpenseDate("");
    setIsOpenFrom1(false);
    setIsOpenTo1(false);
  };

  // Функция для обработки изменения типа операции
  const handleOperationTypeChange = (newType) => {
    setOperationType(newType);
    // Очищаем дату при смене типа операции
    if (setTempDateFrom) setTempDateFrom(null);
    if (setTempDateTo) setTempDateTo(null);
    if (setModalDateRange) setModalDateRange([null, null]);
    setExpenseDate("");
    setIsOpenFrom1(false);
    setIsOpenTo1(false);
  };

  // Функция для блокировки скролла через CSS класс
  const disableBodyScroll = () => {
    document.body.classList.add("body-no-scroll");
  };

  // Функция для разблокировки скролла
  const enableBodyScroll = () => {
    document.body.classList.remove("body-no-scroll");
  };

  // Эффект для управления скроллом
  useEffect(() => {
    if (isOpen || isOpen1) {
      disableBodyScroll();
    } else {
      enableBodyScroll();
    }

    return () => {
      enableBodyScroll();
    };
  }, [isOpen, isOpen1]);

  // Функция для получения русского названия по значению
  const getFrequencyLabel = (value) => {
    const option = frequencyOptions.find((opt) => opt.value === value);
    return option ? option.label : value;
  };

  // Функция для получения значения по русскому названию
  const getFrequencyValue = (label) => {
    const option = frequencyOptions.find((opt) => opt.label === label);
    const result = option ? option.value : label;
    return result;
  };

  // Локальные состояния для календаря в модальном окне теперь передаются как пропсы

  // Временные состояния для каждого пикера
  const [isOpenTo1, setIsOpenTo1] = useState(false);

  // Синхронизируем tempDateFrom с expenseDate при изменении
  useEffect(() => {
    if (expenseDate && !tempDateFrom && setTempDateFrom) {
      setTempDateFrom(dayjs(expenseDate).toDate());
    }
  }, [expenseDate, tempDateFrom, setTempDateFrom]);

  // Обработчики выбора дат
  const handleSelectFrom = (selectedDate) => {
    if (selectedDate) {
      const formattedDate = dayjs(selectedDate).format("YYYY-MM-DD");
      setExpenseDate(formattedDate);
      if (setTempDateFrom) setTempDateFrom(selectedDate);
      // Обновляем локальное состояние модального окна
      if (setModalDateRange)
        setModalDateRange([selectedDate, modalDateRange[1]]);
    } else {
      // Если selectedDate null, сбрасываем дату
      setExpenseDate("");
      if (setTempDateFrom) setTempDateFrom(null);
      if (setModalDateRange) setModalDateRange([null, modalDateRange[1]]);
    }
    setIsOpenFrom1(false);
  };

  const handleSelectTo = (selectedDate) => {
    if (selectedDate) {
      if (setTempDateTo) setTempDateTo(selectedDate);
      // Обновляем локальное состояние модального окна
      if (setModalDateRange)
        setModalDateRange([modalDateRange[0], selectedDate]);
    } else {
      // Если selectedDate null, сбрасываем дату
      if (setTempDateTo) setTempDateTo(null);
      if (setModalDateRange) setModalDateRange([modalDateRange[0], null]);
    }
    setIsOpenTo1(false);
  };

  const token =
    localStorage.getItem("authToken") || localStorage.getItem("token");
  const url2 = `${
    import.meta.env.VITE_BASE_URL
  }/v1/expenses?user_id=${userId}&expense_category=string&limit=100&offset=0`;
  const url = `${import.meta.env.VITE_BASE_URL}/v1/expenses/user/${userId}`;
  const getUserIdFromStorage = () => {
    try {
      const userInfo = localStorage.getItem("userInfo");
      if (userInfo) {
        const userData = JSON.parse(userInfo);
        return userData.id;
      }
    } catch (error) {}
    return null;
  };

  const getShopsFromStorage = () => {
    try {
      const shops = localStorage.getItem("shops");
      if (shops) {
        const parsedShops = JSON.parse(shops);
        return parsedShops; // возвращаем весь массив
      }
    } catch (error) {}
    return null;
  };

  // Получаем userId из localStorage при монтировании компонента
  useEffect(() => {
    const storedUserId = getUserIdFromStorage();
    if (storedUserId) {
      setUserId(storedUserId);
    }
  }, []);

  useEffect(() => {
    const shops = getShopsFromStorage();
    if (shops) {
      setShops(shops);
    }
  }, []);

  const getShopNameById = (shopId) => {
    if (!shops || !Array.isArray(shops)) return "Не указан";

    const shop = shops.find((s) => s.id === shopId);
    return shop ? shop.name : "Не указан";
  };

  // const getBrandNameById = (brandId) => {
  //   if (!shops || !Array.isArray(shops)) return "Не указан";

  //   const shop = shops.find((s) => s.id === brandId);
  //   return shop ? shop.brand : "Не указан";
  // };
  const getBrandName = (brandValue) => {
    return brandValue || "Не указан";
  };
  const deleteExpense = async (id) => {
    if (!id) return;

    const delUrl = `${import.meta.env.VITE_BASE_URL}/v1/expenses/${id}`;

    try {
      const config = {
        headers: { Authorization: token },
      };

      if (selectedShop) {
        config.params = { shop_id: selectedShop };
      }

      const response = await axios.delete(delUrl, config);

      // Показываем уведомление об успешном удалении
      showMessage("success", "Расход удален", {
        duration: 3,
      });

      // После удаления обновляем таблицу
      getCardData();
    } catch (error) {
      // Показываем уведомление об ошибке
      showMessage("error", "Ошибка при удалении расхода", {
        duration: 3,
      });
    }
  };
  const openDeleteModal = (id) => {
    setExpenseIdToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setExpenseIdToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!expenseIdToDelete) return;

    await deleteExpense(expenseIdToDelete);
    closeDeleteModal();
  };
  const [newCategoryName, setNewCategoryName] = useState("");
  const addNewCategory = async () => {
    if (!newCategoryName.trim()) return; // проверка пустого имени
    try {
      const requestBody = {
        user_id: userId,
        name: newCategoryName,
      };

      if (selectedShop) {
        requestBody.shop_id = selectedShop;
      }

      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/v1/expense-categories`,
        requestBody,
        {
          headers: { Authorization: token, "Content-Type": "application/json" },
        }
      );

      // обновляем список категорий
      setAllCateg((prev) => [...prev, response.data]);

      // Обновляем availableFilters для отображения в селекте
      if (setAvailableFilters) {
        setAvailableFilters((prev) => ({
          ...prev,
          "expence-categories": [
            ...(prev["expence-categories"] || []),
            newCategoryName,
          ],
        }));
      }

      // Показываем уведомление об успешном добавлении
      showMessage("success", "Статья добавлена", {
        duration: 3,
      });

      // Автоматически заполняем поле "Статья" добавленной статьей
      setState(newCategoryName);

      setNewCategoryName("");
      setIsOpen1(false); // закрываем модалку
    } catch (err) {
      // Показываем уведомление об ошибке
      showMessage("error", "Ошибка при добавлении статьи", {
        duration: 3,
      });
    }
  };

  const getCardData = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      const params = new URLSearchParams();

      // Всегда добавляем user_id и shop_id
      params.append("user_id", userId);
      if (selectedShop) {
        params.append("shop_id", selectedShop);
      }

      // Добавляем brand если выбран
      if (filters?.brand && filters.brand !== "Все бренды") {
        params.append("brand", filters.brand);
      }

      // Добавляем expense_category если выбрана статья
      if (filters?.category && filters.category !== "Все статьи") {
        params.append("expense_category", filters.category);
      }

      // Добавляем start_date и end_date если выбраны даты
      if (filters?.start_date) {
        params.append("start_date", filters.start_date);
      }

      if (filters?.end_date) {
        params.append("end_date", filters.end_date);
      }

      // Добавляем product_id если выбран артикул из поиска
      // Преобразуем в строку или число, чтобы избежать передачи объекта
      if (filters?.product_id) {
        let productIdValue = "";

        if (
          typeof filters.product_id === "string" ||
          typeof filters.product_id === "number"
        ) {
          productIdValue = String(filters.product_id);
        } else if (
          typeof filters.product_id === "object" &&
          filters.product_id !== null
        ) {
          // Если это объект, пытаемся извлечь product_id или value
          productIdValue =
            filters.product_id.product_id || filters.product_id.value || "";
          // Если все еще объект или пусто, не добавляем параметр
          if (typeof productIdValue === "object" || !productIdValue) {
            productIdValue = "";
          } else {
            productIdValue = String(productIdValue);
          }
        } else {
          productIdValue = String(filters.product_id || "");
        }

        // Добавляем product_id только если это валидная непустая строка или число
        if (
          productIdValue &&
          typeof productIdValue === "string" &&
          productIdValue.trim() &&
          productIdValue !== "[object Object]"
        ) {
          params.append("product_id", productIdValue.trim());
        }
      }

      // Добавляем параметры распределения если нужно
      if (filters?.distribution_type) {
        params.append("distribution_type", filters.distribution_type);
      }

      if (filters?.distribution_method) {
        params.append("distribution_method", filters.distribution_method);
      }

      // Добавляем лимит и оффсет
      params.append("limit", "1000");
      params.append("offset", "0");

      // Используем единый endpoint /v1/expenses с параметрами
      const requestUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/expenses?${params.toString()}`;

      const response = await axios.get(requestUrl, {
        headers: { Authorization: token },
      });

      const {
        items: apiItems = [],
        distribution_method_placeholder,
        distributiont_type_placeholder,
      } = response.data || {};

      setDistributionMethodTooltip(distribution_method_placeholder || "");
      setDistributionTypeTooltip(distributiont_type_placeholder || "");

      const apiData = Array.isArray(apiItems) ? apiItems : [];

      // Обработка данных
      if (apiData.length > 0) {
        const formattedData = apiData.map((item, index) => ({
          id: item.id || index + 1,
          // Сохраняем оригинальные данные API для передачи в handleEditExpense
          originalData: item,
          date: (
            <div className="flex items-center gap-4">
              {(() => {
                const dateValue = item.date || item.start_date;
                if (!dateValue) return "Нет даты";

                // Форматируем дату в нормальный вид (ДД.ММ.ГГГГ)
                try {
                  return dayjs(dateValue).format("DD.MM.YYYY");
                } catch (error) {
                  return dateValue; // Возвращаем исходное значение если не удалось отформатировать
                }
              })()}
            </div>
          ),
          orders: item.expense_category || "Не указано",
          sales: `${item.amount || 0} ₽`,
          turnover: item.expense_category,
          stockEnds: formatVendorCodeValue(item.vendor_code),
          totalStock: getBrandName(item.brand),
          inTransitFrom: getShopNameById(item.shop_id),
          inTransitTo: (
            <div className="flex items-center me-[32px] gap-2">
              <img
                src={pen}
                alt="Редактировать"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  // Передаем только ID расхода для загрузки полных данных
                  handleEditExpense({ id: item.id });
                }}
              />
              <img
                src={trash}
                alt="Удалить"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  openDeleteModal(item.id);
                }}
              />
            </div>
          ),
        }));

        // Добавляем строку "Итого"
        const totalAmount = apiData.reduce(
          (sum, item) => sum + (item.amount || 0),
          0
        );
        const totalRow = {
          id: 0,
          originalData: null, // У строки "Итого" нет оригинальных данных API
          date: "Итого:",
          orders: "-",
          sales: `${totalAmount} ₽`,
          turnover: "-",
          stockEnds: "-",
          totalStock: "-",
          inTransitFrom: "-",
        };

        setTableData([...formattedData, totalRow]);
      } else {
        // Если данных нет
        setTableData([
          {
            id: 0,
            originalData: null, // У строки "Итого" нет оригинальных данных API
            date: "Итого:",
            orders: "-",
            sales: "0 ₽",
            turnover: "-",
            stockEnds: "-",
            totalStock: "-",
            inTransitFrom: "-",
          },
        ]);
      }
    } catch (error) {
      setTableData([
        {
          id: 0,
          originalData: null, // У строки "Итого" нет оригинальных данных API
          date: "Итого:",
          orders: "-",
          sales: "0 ₽",
          turnover: "-",
          stockEnds: "-",
          totalStock: "-",
          inTransitFrom: "-",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getCardData();
  }, [userId, filters]);

  const formatVendorCodeValue = (value) => {
    if (!value) {
      return "Не указан";
    }

    if (Array.isArray(value)) {
      const formatted = value
        .map((item) => {
          if (!item) {
            return "";
          }

          if (typeof item === "object") {
            const vendor = item.vendor_code || item.value || item.label || "";
            return vendor ? String(vendor) : "";
          }

          return String(item || "");
        })
        .filter((item) => item && item.trim && item.trim())
        .join(", ");

      return formatted || "Не указан";
    }

    if (typeof value === "object") {
      const vendor = value.vendor_code || value.value || value.label;
      if (vendor) {
        return String(vendor);
      }
      if (value.toString && value.toString() !== "[object Object]") {
        return value.toString();
      }
      try {
        return JSON.stringify(value);
      } catch (error) {
        return "Не указан";
      }
    }

    return String(value);
  };

  const addCardData = async () => {
    if (!userId) return;

    const shop_id = selectedShop ? Number(selectedShop) : null;

    let selectedBrand = null;
    let productsIds = [];

    if (selecte === "product") {
      const normalizedIds = Array.isArray(selectedProductsIds)
        ? selectedProductsIds
            .map((id) => Number(id))
            .filter((id) => !Number.isNaN(id))
        : [];

      if (!normalizedIds.length) {
        showMessage("error", "Выберите хотя бы один артикул", {
          duration: 3,
        });
        return;
      }

      productsIds = normalizedIds;
    }

    if (selecte === "brands" && brand && brand !== "all") {
      selectedBrand = brand;
    }

    // ПРАВИЛЬНЫЕ ЗНАЧЕНИЯ СОГЛАСНО ОШИБКЕ API
    const getDistributionType = () => {
      const normalized = (selecte || "").toLowerCase();
      switch (normalized) {
        case "product":
          return "product";
        case "brands":
        case "brand":
          return "brand";
        case "store":
        case "shop":
          return "shop";
        default:
          return "shop";
      }
    };

    // ПРАВИЛЬНЫЕ ЗНАЧЕНИЯ operation_mode
    const getOperationMode = () => {
      return operationType === "Разовая" ? "one_time" : "planned";
    };

    // ПРАВИЛЬНЫЕ ЗНАЧЕНИЯ distribution_method
    const getDistributionMethod = () => {
      return selected === "sales" ? "proportional" : "equal";
    };

    // ПРАВИЛЬНЫЕ ЗНАЧЕНИЯ frequency - всегда возвращаем английское value
    const getFrequency = () => {
      if (!frequency) {
        return "daily";
      }
      // Если frequency уже является английским value, возвращаем его
      const validValues = ["daily", "weekly", "monthly", "yearly"];
      if (validValues.includes(frequency)) {
        return frequency;
      }
      // Если это русский label, конвертируем в value
      const convertedValue = getFrequencyValue(frequency);
      // Если конвертация не удалась, возвращаем значение по умолчанию
      return validValues.includes(convertedValue) ? convertedValue : "daily";
    };

    const distributionType = getDistributionType();

    const payload = {
      user_id: Number(userId),
      expense_category: state || "Без категории",
      operation_mode: getOperationMode(),
      amount: parseFloat(amount) || 0,
      distribution_type: distributionType, // "article", "brand", "shop"
      distribution_method: getDistributionMethod(),
      shop_id: shop_id,
      brand: selectedBrand,
      description: "",
      frequency: getFrequency(),
      ...(selecte === "product" ? { products_ids: productsIds } : {}),
    };

    // Обработка дат
    if (tempDateFrom && dayjs(tempDateFrom).isValid()) {
      payload.date = dayjs(tempDateFrom).format("YYYY-MM-DD");
    } else {
      payload.date = dayjs().format("YYYY-MM-DD");
    }

    try {
      const response = editingExpense
        ? await axios.put(
            `${import.meta.env.VITE_BASE_URL}/v1/expenses/${editingExpense.id}`,
            payload,
            {
              headers: {
                Authorization: token,
                "Content-Type": "application/json",
              },
            }
          )
        : await axios.post(
            `${import.meta.env.VITE_BASE_URL}/v1/expenses`,
            payload,
            {
              headers: {
                Authorization: token,
                "Content-Type": "application/json",
              },
            }
          );

      const savedExpense = response.data;

      // Показываем уведомление об успешном добавлении расхода
      showMessage("success", "Данные о расходе добавлены", {
        duration: 3,
      });

      if (editingExpense) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === editingExpense.id ? savedExpense : item
          )
        );
      } else {
        setItems((prev) => [savedExpense, ...prev]);
      }

      getCardData();
      setIsOpen(false);
      setEditingExpense(null);
      setAmount("");
      setState("");
      setArticle("");
      setExpenseDate("");
      setShop("");
      setFrequency("");
      setBrand("");
      setOperationType("Разовая");
      setSelected("sales");
      setSelecte("store");
      setSelectedProductsIds([]);
      if (typeof setMultiSelectResetKey === "function") {
        setMultiSelectResetKey((prev) => prev + 1);
      }
      if (setTempDateFrom) setTempDateFrom(null);
      if (setTempDateTo) setTempDateTo(null);
    } catch (error) {
      // Показываем уведомление об ошибке
      showMessage("error", "Ошибка при сохранении расхода", {
        duration: 3,
      });
    }
  };

  const clearArticleSearch = () => {
    setArticle("");
    setSelectedProductsIds([]);
    if (typeof setMultiSelectResetKey === "function") {
      setMultiSelectResetKey((prev) => prev + 1);
    }
  };

  // Очищаем "Частота повтора" когда тип операции не "Плановая"
  useEffect(() => {
    if (operationType !== "Плановая") {
      setFrequency("");
    }
  }, [operationType, setFrequency]);

  // Очищаем "Артикул" когда выбор не "product"
  useEffect(() => {
    if (selecte !== "product") {
      clearArticleSearch();
    }
  }, [selecte]); // clearArticleSearch не нужно добавлять в зависимости, так как она стабильна

  // Очищаем "Бренд" когда выбор не "brands"
  useEffect(() => {
    if (selecte !== "brands") {
      setBrand("");
    }
  }, [selecte, setBrand]);

  // Конфигурация колонок для вертикального вида (по датам)
  const verticalColumns = [
    {
      key: "date",
      titleCentered: false,
      title: (
        <div className="text-[12px] text-[#6C7A99] font-[700] min-h-[37px] flex items-center justify-start max-w-[120px] relative">
          Дата
        </div>
      ),
      cellClassName: "!text-left !px-4 min-w-[98px] max-w-[98px]",
      render: (value, row, index) => (
        <div
          className={`text-[12px] min-h-[40px] flex items-center justify-start ${
            row && row.id === 0 ? "font-[700]" : ""
          }`}
        >
          {value}
        </div>
      ),
    },
    {
      key: "orders",
      titleCentered: false,
      title: (
        <div className="!p-0 !flex !items-start !justify-start text-[12px] text-[#6C7A99] font-[700] max-w-[110px]">
          Описание
        </div>
      ),
      cellClassName: "!text-left !px-4",
      render: (value, row, index) => (
        <span
          className={`text-[12px]  ${row && row.id === 0 ? "" : "ms-[0%]"}`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "sales",
      titleCentered: false,
      title: (
        <div className="text-[12px] text-[#6C7A99] font-[700] max-w-[90px] !p-0 !flex !items-start !justify-start">
          Сумма
        </div>
      ),
      cellClassName: "!text-left !px-4",
      render: (value, row, index) => (
        <span
          className={`text-[12px] ${
            row && row.id === 0 ? "font-[700]" : "ms-[0%]"
          }`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "turnover",
      titleCentered: false,
      title: (
        <div
          className={`text-[12px] text-[#6C7A99] font-[700] !p-0 !flex !items-start !justify-start ${
            tableData.length === 1 ? "ms-[0px]" : "ms-[0px]"
          }`}
        >
          Статья расходов
        </div>
      ),
      cellClassName: "!text-left !px-4",
      render: (value) => <span className="text-[12px] me-[0%]">{value}</span>,
    },
    {
      key: "stockEnds",
      titleCentered: false,
      title: (
        <div className="text-[12px] text-[#6C7A99] font-[700] max-w-[100px] !p-0 !flex !items-start !justify-start">
          Артикул
        </div>
      ),
      cellClassName: "!text-left !px-4",
      render: (value) => (
        <span className="text-[12px] flex justify-start">{value}</span>
      ),
    },
    {
      key: "totalStock",
      titleCentered: false,
      title: (
        <div className="text-[12px] text-[#6C7A99] font-[700] max-w-[80px] !p-0 !flex !items-start !justify-start">
          Бренд
        </div>
      ),
      cellClassName: "!text-left !px-4",
      render: (value, row, index) => (
        <span
          className={`text-[12px] flex justify-start me-[0%] ${
            row && row.id === 0 ? "" : "me-[0%]"
          }`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "inTransitFrom",
      titleCentered: false,
      title: (
        <div className="text-[12px] text-[#6C7A99] font-[700] max-w-[80px] !p-0 !flex !items-start !justify-start">
          Магазин
        </div>
      ),
      cellClassName: "!text-left !px-4",
      render: (value, row, index) => (
        <span
          className={`text-[12px] flex justify-start me-[0%] ${
            row && row.id === 0 ? "" : "me-[0%]"
          }`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "inTransitTo",
      titleCentered: false,
      title: (
        <div className="text-[12px] text-[#6C7A99] font-[700] !px-0 !flex !items-start !justify-start">
          Действия
        </div>
      ),
      cellClassName:
        "!text-left !px-4 !mt-1 !flex !items-center !justify-start",
      render: (value) => (
        <span className="text-[14px] flex justify-center">{value}</span>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-8 gap-2">
        <Lottie
          animationData={animationData}
          loop={true}
          style={{ width: 50, height: 50 }}
        />
        <div className="text-[#6C7A99]">Загрузка данных...</div>
      </div>
    );
  }

  return (
    <>
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title="Вы действительно хотите удалить расход?"
        className="xl:w-[457px] md:w-[457px] w-[350px]"
      >
        <div className="flex flex-col gap-[20px] mt-[20px]">
          <p className="text-[14px] text-[#1F2A44]">
            После удаления запись исчезнет из списка расходов. Это действие
            нельзя отменить
          </p>
          <div className="flex gap-[12px]">
            <Button
              name="Да"
              height={36}
              isHover={true}
              isActive={true}
              onClick={handleConfirmDelete}
              className="text-[12px] w-full"
            />
            <Button
              name="Нет"
              height={36}
              isHover={true}
              isActive={false}
              onClick={closeDeleteModal}
              className="text-[12px] w-full"
            />
          </div>
        </div>
      </Modal>
      <Modal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          resetFormFields();
        }}
        title="Управление расходом"
        className="xl:h-[438px] xl:min-w-[837px] md:min-w-[672px] max-w-[350px]"
      >
        <div className="flex xl:flex-row md:flex-col flex-col mt-[20px] xl:gap-[24px] md:gap-[24px] gap-[20px]">
          <div className="border border-[#E3E8F5] rounded-[16px] pt-4 xl:pb-5 md:pb-5 pb-4 px-5 xl:min-w-[386px] md:min-w-[386px]">
            <div className="flex items-center gap-2">
              <h3 className="text-[12px]">Тип операции</h3>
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
                    {distributionTypeTooltip}
                  </div>
                }
              >
                <img
                  src="/info.svg"
                  alt=""
                  className="w-[12px] h-[12px]  max-lg:mr-[2px] mt-[1px]"
                />
              </Tooltip>
            </div>
            <div className="flex items-center border border-[#DDE4F3] rounded-[4px] px-[4px] py-1 w-[176px] mt-1.5 gap-1">
              <div
                className={` flex items-center justify-center rounded-[2px] text-center h-[30px] w-[81px] cursor-pointer transition-colors ${
                  operationType === "Разовая"
                    ? "bg-[#3F6BE8] text-white"
                    : "text-[#6C7A99]"
                }`}
                onClick={() => handleOperationTypeChange("Разовая")}
              >
                <h3 className="text-[12px] font-medium">Разовая</h3>
              </div>
              <div
                className={` flex items-center justify-center rounded-[2px] text-center h-[30px] w-[81px] cursor-pointer transition-colors ${
                  operationType === "Плановая"
                    ? "bg-[#3F6BE8] text-white"
                    : "text-[#6C7A99]"
                }`}
                onClick={() => handleOperationTypeChange("Плановая")}
              >
                <h3 className="text-[12px] font-medium">Плановая</h3>
              </div>
            </div>
            <div>
              <label className="block text-[12px] text-[#1F2A44] mt-3 mb-1.5">
                Сумма
              </label>
              <Input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Введите сумму"
                className="text-[12px] text-[#6C7A99]"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#1F2A44] mt-2.5 mb-1.5">
                Статья
              </label>
              <Selected
                smallPaddingsRight
                isSelectForFilter={false}
                width="100%"
                placeholder="Выберите статью"
                options={[
                  "+ Добавить статью",
                  ...(availableFilters["expence-categories"] || []),
                ]}
                value={state}
                onChange={(val) => {
                  if (val === "+ Добавить статью") {
                    setIsOpen1(true);
                  } else {
                    setState(val);
                  }
                }}
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#1F2A44] mt-2.5 mb-1.5">
                Дата
              </label>
              <CustomDateRangePicker
                isDatePickerForFilter={false}
                date={{
                  from: tempDateFrom,
                  to: tempDateTo ? tempDateTo : undefined,
                }}
                tempDateRange={{
                  from: tempDateFrom,
                  to: tempDateTo ? tempDateTo : undefined,
                }}
                setTempDateRange={(range) => {
                  setTempDateFrom(range?.from);
                  setTempDateTo(range?.to);
                }}
                fromTime={fromTime}
                setFromTime={setFromTime}
                toTime={toTime}
                setToTime={setToTime}
                isOpen={isOpenFrom1}
                setIsOpen={setIsOpenFrom1}
                defaultStartDate={null}
                onSingleDateSelect={handleSelectFrom}
                setDate={(range) => {
                  setTempDateFrom(range?.from);
                  setTempDateTo(range?.to);
                  setModalDateRange([range?.from, range?.to]);
                }}
                singleMode={false}
                singleModeForOperatingExpenses={
                  operationType === "Разовая" || operationType === "Плановая"
                }
                singleRange={false}
                handleDateRangeReset={handleDateReset}
              />
            </div>
          </div>
          <div className="border border-[#E3E8F5] rounded-[16px] xl:pt-4 md:pt-4 pt-4 pb-5 px-5 xl:w-[386px]">
            <div className="flex items-center gap-2">
              <h3 className="text-[12px]">Как распределяем расход</h3>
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
                    {distributionMethodTooltip}
                  </div>
                }
              >
                <img
                  src="/info.svg"
                  alt=""
                  className="w-[12px] h-[12px]  max-lg:mr-[2px] mt-[1px]"
                />
              </Tooltip>
            </div>
            <div className="flex items-center border border-[#DDE4F3] rounded-[4px] px-[4px] py-1 xl:w-[346px] md:w-[346px] w-[270px] xl:h-[38px] md:h-[38px] mt-1.5">
              {/* Пропорционально продажам */}
              <div
                onClick={() => setSelected("sales")}
                className={`flex items-center justify-center rounded-[2px] xl:text-center md:text-center xl:h-[30px] md:h-[30px] xl:w-[206px] md:w-[206px] w-[138px] cursor-pointer transition-colors
                    ${
                      selected === "sales"
                        ? "bg-[#3F6BE8] text-white"
                        : "bg-transparent text-[#6C7A99]"
                    }`}
              >
                <h3 className="text-[12px] font-medium xl:ps-0 xl:py-0 md:ps-0 md:py-0 ps-3 py-1.5">
                  Пропорционально продажам
                </h3>
              </div>
              {/* Равными долями */}
              <div
                onClick={() => setSelected("equal")}
                className={`flex items-center justify-center rounded-[2px] text-center xl:h-[30px] md:h-[30px] h-[47px] w-[130px] cursor-pointer transition-colors
                    ${
                      selected === "equal"
                        ? "bg-[#3F6BE8] text-white"
                        : "bg-transparent text-[#6C7A99]"
                    }`}
              >
                <h3 className="text-[12px] font-medium">Равными долями</h3>
              </div>
            </div>
            <label className="block text-[12px] text-[#1F2A44] mt-2.5 mb-1.5 xl:ms-1 md:ms-1">
              Распределять на:
            </label>
            <div className="flex items-center border border-[#DDE4F3] rounded-[4px] px-[4px] py-1 w-[240px] h-[38px] mt-1.5 xl:ms-1 md:ms-1">
              {/* Магазин */}
              <div
                onClick={() => {
                  setSelecte("store");
                  clearArticleSearch();
                }}
                className={`flex items-center justify-center rounded-[2px] text-center h-[30px] min-w-[83px] cursor-pointer transition-colors
                  ${
                    selecte === "store"
                      ? "bg-[#3F6BE8] text-white"
                      : "bg-transparent text-[#6C7A99]"
                  }`}
              >
                <h3 className="text-[12px] font-medium">Магазин</h3>
              </div>
              {/* Артикулы */}
              <div
                onClick={() => setSelecte("product")}
                className={`flex items-center justify-center rounded-[2px] text-center h-[30px] min-w-[83px] cursor-pointer transition-colors
                  ${
                    selecte === "product"
                      ? "bg-[#3F6BE8] text-white"
                      : "bg-transparent text-[#6C7A99]"
                  }`}
              >
                <h3 className="text-[12px] font-medium">Артикулы</h3>
              </div>
              {/* Бренды */}
              <div
                onClick={() => {
                  setSelecte("brands");
                  clearArticleSearch();
                }}
                className={`flex items-center justify-center rounded-[2px] text-center h-[30px] min-w-[67px] cursor-pointer transition-colors
                  ${
                    selecte === "brands"
                      ? "bg-[#3F6BE8] text-white"
                      : "bg-transparent text-[#6C7A99]"
                  }`}
              >
                <h3 className="text-[12px] font-medium">Бренды</h3>
              </div>
            </div>
            <div className="ms-1">
              <label className="block text-[12px] text-[#1F2A44] mt-2.5 mb-1.5">
                {selecte === "brands"
                  ? "Бренд"
                  : selecte === "product"
                  ? "Артикул"
                  : ""}
              </label>
              {selecte === "product" ? (
                <MultiSelectArticle
                  key={multiSelectResetKey}
                  value={selectedProductsIds}
                  allowGroups={false}
                  useOperatingStyles
                  onChange={(values) =>
                    setSelectedProductsIds(
                      Array.isArray(values) ? values : values ? [values] : []
                    )
                  }
                  placeholder="Поиск..."
                  width="100%"
                  pageId="operating_expenses_modal"
                />
              ) : selecte === "brands" ? (
                <Selected
                  smallPaddingsRight
                  isSelectForFilter={false}
                  width="100%"
                  placeholder="Все бренды"
                  value={brand}
                  options={availableFilters.brands || []}
                  onChange={(val) => setBrand(val)}
                />
              ) : (
                ""
              )}
            </div>
            {operationType === "Плановая" && (
              <div className="ms-1">
                <label className="block text-[12px] text-[#1F2A44] mt-2.5 mb-1.5">
                  Частота повтора
                </label>
                <Selected
                  isSelectForFilter={false}
                  width="100%"
                  placeholder="Выберите частоту повтора"
                  value={getFrequencyLabel(frequency)} // Показываем русское название
                  options={frequencyOptions.map((opt) => opt.label)} // Передаем только русские названия
                  onChange={(selectedLabel) => {
                    const selectedValue = getFrequencyValue(selectedLabel);
                    setFrequency(selectedValue);
                  }}
                />
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-[12px] pt-[20px]">
          <div>
            <Button
              key={"save"}
              name={"Применить"}
              // width={124}
              height={36}
              isHover={true}
              isActive={true}
              onClick={() => addCardData()}
              className="xl:w-[124px] md:w-[124px] w-[147px]"
            />
          </div>
          <div>
            <Button
              key={"cancellation"}
              name={"Отмена"}
              onClick={() => {
                setIsOpen(false);
                resetFormFields();
              }}
              // width={124}
              height={36}
              isHover={true}
              isActive={false}
              className="xl:w-[124px] md:w-[124px] w-[147px]"
            />
          </div>
        </div>
      </Modal>
      <Modal
        isOpen={isOpen1}
        onClose={() => setIsOpen1(false)}
        title="Добавление статьи расходов"
        className="h-[190px] xl:w-[457px] md:w-[457px] w-[350px]"
      >
        {/* Название статьи */}
        <Input
          className="w-[99%] h-[30px] text-[#6C7A99] text-[12px] leading-[15px] ps-2 pe-0 mt-5"
          placeholder="Бухгалтер..."
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
        />
        {/* Кнопки */}
        <div className="flex gap-[12px] mt-[40px]">
          <div>
            <Button
              key={"addExpenses"}
              name={ButtonName}
              height={36}
              isHover={true}
              isActive={true}
              onClick={addNewCategory} // наша функция добавления
              className="text-[12px] xl:w-[124px] md:w-[124px] w-[145px]"
            />
          </div>
          <div>
            <Button
              key={"cancellation"}
              name={"Отмена"}
              height={36}
              isHover={true}
              isActive={false}
              className="text-[12px] xl:w-[124px] md:w-[124px] w-[145px]"
              onClick={() => setIsOpen1(false)}
            />
          </div>
        </div>
      </Modal>
      <DataTable
        data={tableData}
        columns={verticalColumns}
        header={<div>Общий итог</div>}
        footer={<div>Всего показателей: {tableData.length}</div>}
        onSort={onSort}
        onCellClick={onCellClick}
        onRowClick={onRowClick}
        onSelectionChange={onSelectionChange}
        className=""
        height="fill"
        titleCentered={false}
      />
    </>
  );
};
