import React from "react";
import Selected from "../../Selected";
import { useState, useEffect, useCallback, useRef } from "react";
import dayjs from "dayjs";
import Button from "../../Button";
import plus from "../../../assets/ic_baseline-plus.svg";
import { OperatingTable } from "./OperatingTable";
import Modal from "../../Modal";
import Input from "../../Input";
import axios from "axios";
import { useContext } from "react";
import { ShopContext } from "../../../providers/ShopContext";
import MultiSelectArticle from "../../MultiSelectArticle/MultiSelectArticle";
import { showMessage } from "../../../utils/notify";
import { useMediaQuery } from "react-responsive";
import { ExtendedDateRangePicker } from "../../CustomRange/ExtendedDateRangePicker";
import InstructionButton from "../../InstructionButton/InstructionButton";

export const OperatingExpenses = () => {
  const [userId, setUserId] = useState(null);
  const token =
    localStorage.getItem("authToken") || localStorage.getItem("token");
  const [isOpenFrom1, setIsOpenFrom1] = useState(false);
  const ButtonName2 = (
    <h3 className="flex items-center px-[21px] gap-1">
      Добавить расход <img src={plus} alt="+" />
    </h3>
  );
  const ButtonName = (
    <h3 className="flex items-center px-[21px] gap-2">
      Добавить <img src={plus} alt="+" />
    </h3>
  );
  const { selectedShop } = useContext(ShopContext);
  const [selectedArticle, setSelectedArticle] = useState(""); // выбранная статья
  const options = ["+ Добавить статью", "Статья 1", "Статья 2"];
  const [isOpen, setIsOpen] = useState(false); // для модального окна "Добавить расход"
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false); // для календаря выбора дат
  const [isOpen1, setIsOpen1] = useState(false);
  const [operationType, setOperationType] = useState("Разовая");
  const [selected, setSelected] = useState("sales");
  const [selecte, setSelecte] = useState("articles");
  const [amount, setAmount] = useState(""); // сумма
  const [state, setState] = useState(""); // статья расходов
  const [article, setArticle] = useState(""); // статья расходов
  const [expenseDate, setExpenseDate] = useState(""); // дата
  const [shop, setShop] = useState(""); // выбранный магазин
  const [brand, setBrand] = useState(""); // выбранный магазин
  const [frequency, setFrequency] = useState(""); // частота повтора
  const [editingExpense, setEditingExpense] = useState(null); // новое
  const [selectedProduct, setSelectedProduct] = useState([]);
  const [selectedExpenseProducts, setSelectedExpenseProducts] = useState([]);
  const [expenseProductsKey, setExpenseProductsKey] = useState(0);
  const [category, setCategory] = useState("");
  const [fromTime, setFromTime] = useState("00:00");
  const [toTime, setToTime] = useState("00:00");
  const smScreen = useMediaQuery({ query: "(max-width: 768px)" });

  // Локальные состояния для календаря в модальном окне
  const [modalDateRange, setModalDateRange] = useState([null, null]);
  const [tempDateFrom, setTempDateFrom] = useState(null);
  const [tempDateTo, setTempDateTo] = useState(null);
  // Локальное состояние диапазона для этой таблицы (последние 90 дней)
  const [localDateRange, setLocalDateRange] = useState(() => {
    const from = dayjs().subtract(89, "day"); // 89 дней назад + сегодня = 90 дней
    const to = dayjs();
    return [from, to];
  });
  // Состояние для ExtendedDateRangePicker (последние 90 дней)
  const [dateRange, setDateRange] = useState(() => {
    const from = dayjs().subtract(89, "day").toDate(); // 89 дней назад + сегодня = 90 дней
    const to = dayjs().toDate();
    return { from, to };
  });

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

  // Получаем userId из localStorage при монтировании компонента
  useEffect(() => {
    const storedUserId = getUserIdFromStorage();
    if (storedUserId) {
      setUserId(storedUserId);
    }
  }, []);

  // Состояние для доступных опций (не изменяется при выборе)
  const [availableFilters, setAvailableFilters] = useState({
    brands: [],
    "expence-categories": [],
  });

  // Состояние для активных фильтров (изменяется при выборе)
  const [activeFilters, setActiveFilters] = useState({
    brand: "",
    category: "",
    shop_id: selectedShop,
    start_date: "",
    end_date: "",
    product_id: "",
  });

  // Отслеживаем изменения в localDateRange и обновляем фильтры
  useEffect(() => {
    if (localDateRange[0] && localDateRange[1]) {
      setActiveFilters((prev) => ({
        ...prev,
        start_date: localDateRange[0].format("YYYY-MM-DD"),
        end_date: localDateRange[1].format("YYYY-MM-DD"),
      }));
    } else {
      setActiveFilters((prev) => ({
        ...prev,
        start_date: "",
        end_date: "",
      }));
    }
  }, [localDateRange]);

  // Сброс фильтров при смене магазина
  useEffect(() => {
    setActiveFilters((prev) => ({
      ...prev,
      shop_id: selectedShop,
      brand: "",
      category: "",
      product_id: "",
    }));
    setSelectedProduct([]); // Очищаем выбранный продукт
    setProducts([]); // Очищаем продукты
    prevProductIdRef.current = ""; // Сбрасываем ref при смене магазина
  }, [selectedShop]);

  useEffect(() => {
    const storedUserId = JSON.parse(
      localStorage.getItem("userInfo") || "{}"
    )?.id;
    if (storedUserId) setUserId(storedUserId);
  }, []);

  // Получаем фильтры с API
  useEffect(() => {
    if (!userId) return;
    const getFilters = async () => {
      try {
        const params = {
          user_id: userId,
          ...(selectedShop ? { shop_id: Number(selectedShop) } : {}),
        };
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/v1/expenses/get_all_filters`,
          {
            headers: { Authorization: token },
            params,
          }
        );
        setAvailableFilters(response.data); // сохраняем доступные опции
      } catch (err) {}
    };
    getFilters();
  }, [userId, selectedShop]);

  // Обработчики для ExtendedDateRangePicker
  const handleDateRangeApply = (tempRange) => {
    if (tempRange?.from && tempRange?.to) {
      const from = dayjs(tempRange.from);
      const to = dayjs(tempRange.to);
      setLocalDateRange([from, to]);
    }
    setIsDatePickerOpen(false); // закрываем календарь после применения
  };

  const handleExtendedDateRangeReset = () => {
    const from = dayjs().subtract(89, "day").toDate(); // Последние 90 дней включая сегодня
    const to = dayjs().toDate();
    setDateRange({ from, to });
    setLocalDateRange([dayjs(from), dayjs(to)]);
    setIsDatePickerOpen(false); // закрываем календарь после сброса
  };
  const data = ["option1", "option2", "option3"];
  function AdaptiveSelect({ placeholder, width = "100%" }) {
    const [height, setHeight] = useState("auto");

    // динамически подстраиваем высоту
    useEffect(() => {
      const datePickerEl = document.querySelector(".date-range-picker-ref");
      if (!datePickerEl) return;

      const updateHeight = () => setHeight(datePickerEl.offsetHeight + "px");
      updateHeight();

      const observer = new ResizeObserver(updateHeight);
      observer.observe(datePickerEl);

      return () => observer.disconnect();
    }, []);

    return (
      <div
        className="border border-[#DDE4F3] rounded-[4px] flex items-center justify-center text-center text-[12px] text-[#1E1E1E] bg-[#F7F9FD] transition-all duration-200"
        style={{ width, height }}
      >
        {placeholder}
      </div>
    );
  }

  const [shops, setShops] = useState([]);
  const [allBrands, setAllBrands] = useState([]);
  const [allCateg, setAllCateg] = useState([]);
  const requestParams = {
    user_id: Number(userId),
    ...(selectedShop ? { shop_id: Number(selectedShop) } : {}),
  };
  const fetchExpenseCat = async (shopId) => {
    if (!shopId) return [];
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/expense-categories/user/${userId}`,
        {
          headers: { Authorization: token, "Content-Type": "application/json" },
          params: { shop_id: Number(shopId) },
        }
      );
      // API может вернуть массив объектов или массив строк
      const cat = Array.isArray(response.data)
        ? response.data
        : response.data.cat || [];
      setAllCateg(cat); // сохраняем в состояние
      return cat;
    } catch (error) {
      return [];
    }
  };
  useEffect(() => {
    const loadCategories = async () => {
      if (!selectedShop || !userId) return;
      await fetchExpenseCat(selectedShop); // allCateg обновится внутри
    };
    loadCategories();
  }, [selectedShop, userId]);

  const fetchProductBrands = async (shopId) => {
    if (!shopId) return [];
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/users/${userId}/products/brands`,
        {
          headers: { Authorization: token, "Content-Type": "application/json" },
          params: { shop_id: Number(shopId) },
        }
      );
      // API может вернуть массив объектов или массив строк
      const brands = Array.isArray(response.data)
        ? response.data
        : response.data.brands || [];
      setAllBrands(brands); // сохраняем в состояние
      return brands;
    } catch (error) {
      return [];
    }
  };
  useEffect(() => {
    const loadBrands = async () => {
      // Проверяем что оба значения установлены
      if (!selectedShop || !userId) return;
      await fetchProductBrands(selectedShop);
    };
    loadBrands();
  }, [selectedShop, userId]);

  // Объединенная функция получения данных пользователя (убираем дублирование)
  const fetchUserData = useCallback(async () => {
    if (!userId) return;

    const userUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/monitoring/users/${userId}`;
    try {
      const response = await axios.get(userUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
      });
      setItems(response.data.items || []);
    } catch (error) {}
  }, [userId, token]);

  useEffect(() => {
    if (userId) {
      fetchUserData();
    }
  }, [userId, fetchUserData]);

  // Добавляем состояние для данных пользователя
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]); // Добавляем состояние для продуктов

  // Функция загрузки продуктов для поиска с дебаунсингом (как в CardList)
  const fetchProducts = useCallback(async () => {
    if (!userId || !selectedShop) return;

    // Создаем ключ для сравнения параметров
    const paramsKey = JSON.stringify({
      userId,
      selectedShop,
    });

    // Пропускаем если параметры не изменились
    if (prevParamsRef.current === paramsKey) {
      return;
    }

    prevParamsRef.current = paramsKey;

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/users/${userId}/products`,
        {
          headers: { Authorization: token },
          params: { user_id: userId, shop_id: selectedShop },
        }
      );
      setProducts(response.data || []);
    } catch (error) {}
  }, [userId, selectedShop, token]);

  const [selectedArticleId, setSelectedArticleId] = useState(null);

  // Загружаем продукты при смене магазина с дебаунсингом (как в BigChart)
  useEffect(() => {
    if (!userId || !selectedShop) return;

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Добавляем дебаунсинг
    debounceTimerRef.current = setTimeout(() => {
      fetchProducts();
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [userId, selectedShop, fetchProducts]);
  const [selectedVendorCode, setSelectedVendorCode] = useState(""); // для артикулов
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");

  // Рефы для предотвращения дублирования запросов (как в CardList/BigChart)
  const prevParamsRef = useRef("");
  const debounceTimerRef = useRef(null);
  const prevProductIdRef = useRef(""); // Для отслеживания предыдущего product_id

  // Функция добавления статьи
  //   const addNewCategory = async () => {
  //   if (!newCategoryName.trim()) return;

  //   try {
  //     const response = await axios.post(
  //       "https://dir0o.ru/api/v1/expense-categories",
  //       {
  //         user_id: userId,
  //         name: newCategoryName,
  //       },
  //       { headers: { Authorization: token, "Content-Type": "application/json" } }
  //     );

  //     const newCategory = response.data;

  //     // 1. Обновляем список категорий
  //     setAllCateg((prev) => [...prev, newCategory]);

  //     // 2. Автоматически выбираем новую статью
  //     setState(newCategory.name);

  //     // 3. Обновляем availableFilters если они используются
  //     if (availableFilters["expence-categories"]) {
  //       availableFilters["expence-categories"] = [
  //         ...availableFilters["expence-categories"],
  //         newCategory.name
  //       ];
  //     }

  //     setNewCategoryName("");
  //     setIsOpen1(false); // закрываем модалку

  //   } catch (err) {
  //   }
  // };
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
    setNewCategoryName("");
    setSelectedExpenseProducts([]);
    setExpenseProductsKey((prev) => prev + 1);
  };

  // Функция для загрузки данных расхода по ID
  const fetchExpenseById = async (expenseId) => {
    if (!expenseId) {
      return null;
    }

    try {
      const config = {
        headers: { Authorization: token, "Content-Type": "application/json" },
      };

      if (selectedShop) {
        config.params = { shop_id: selectedShop };
      }

      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/expenses/${expenseId}`,
        config
      );

      return response.data;
    } catch (error) {
      showMessage("error", "Ошибка при загрузке данных расхода", {
        duration: 3,
      });
      return null;
    }
  };

  const handleEditExpense = async (expense) => {
    if (!expense) {
      return;
    }

    // Если передан объект с id, загружаем полные данные
    let expenseData = expense;
    if (expense.id && typeof expense === "object") {
      expenseData = await fetchExpenseById(expense.id);
      if (!expenseData) {
        return; // Если не удалось загрузить данные, выходим
      }
    }

    setEditingExpense(expenseData);

    // Сумма
    setAmount(expenseData.amount?.toString() || "");

    // Статья расхода
    setState(expenseData.expense_category || "");

    // Тип операции
    if (
      expenseData.operation_mode === "plan" ||
      expenseData.operation_mode === "planned"
    ) {
      setOperationType("Плановая");
    } else {
      setOperationType("Разовая");
    }

    // Метод распределения
    if (expenseData.distribution_method === "proportional") {
      setSelected("sales");
    } else {
      setSelected("equal");
    }

    // Тип распределения (уровень)
    if (expenseData.distribution_type === "shop") {
      setSelecte("store");
    } else if (expenseData.distribution_type === "brand") {
      setSelecte("brands");
    } else if (expenseData.distribution_type === "product") {
      setSelecte("product"); // Для "product" в API соответствует "product" в UI
    } else if (expenseData.distribution_type === "article") {
      setSelecte("product"); // Для обратной совместимости с "article"
    } else {
      setSelecte("store"); // По умолчанию магазин
    }

    // Артикул (vendor_code)
    const vendorCodeValue = expenseData.vendor_code;
    if (Array.isArray(vendorCodeValue)) {
      const formattedVendorCode = vendorCodeValue
        .map((item) => {
          if (!item) return "";
          if (typeof item === "object") {
            return item.vendor_code || item.value || "";
          }
          return String(item || "");
        })
        .filter((value) => Boolean(value && value.trim && value.trim()))
        .join(", ");
      setArticle(formattedVendorCode);
    } else if (
      vendorCodeValue &&
      typeof vendorCodeValue === "object" &&
      vendorCodeValue !== null
    ) {
      const formattedVendorCode =
        vendorCodeValue.vendor_code ||
        vendorCodeValue.value ||
        (vendorCodeValue.toString &&
        vendorCodeValue.toString() !== "[object Object]"
          ? vendorCodeValue.toString()
          : "");
      setArticle(formattedVendorCode || "");
    } else if (vendorCodeValue) {
      setArticle(String(vendorCodeValue));
    } else {
      setArticle("");
    }

    const productsIdsFromExpense =
      Array.isArray(expenseData.products_ids) && expenseData.products_ids.length
        ? expenseData.products_ids
        : expenseData.product_id
        ? [expenseData.product_id]
        : [];
    setSelectedExpenseProducts(
      expenseData.distribution_type === "product" ||
        expenseData.distribution_type === "article"
        ? productsIdsFromExpense
        : []
    );
    setExpenseProductsKey((prev) => prev + 1);

    // Бренд
    setBrand(expenseData.brand || "");

    // Магазин
    setShop(
      expenseData.shop_id
        ? shops.find((s) => s.id === expenseData.shop_id)?.name ||
            expenseData.shop_id
        : ""
    );

    // Частота повторения - конвертируем из API формата в английское value
    const apiFrequency = expenseData.frequency || "";

    // Маппинг русских значений на английские
    const frequencyMapping = {
      Ежедневно: "daily",
      Еженедельно: "weekly",
      Ежемесячно: "monthly",
      Ежегодно: "yearly",
    };

    // Список валидных английских значений
    const validEnglishValues = ["daily", "weekly", "monthly", "yearly"];

    let frequencyValue = "";

    // Если это уже английское значение, используем его
    if (validEnglishValues.includes(apiFrequency)) {
      frequencyValue = apiFrequency;
    }
    // Если это русское значение, конвертируем
    else if (frequencyMapping[apiFrequency]) {
      frequencyValue = frequencyMapping[apiFrequency];
    }
    // Если значение не распознано, используем значение по умолчанию
    else {
      frequencyValue = "daily";
    }

    setFrequency(frequencyValue);

    // Дата операции - устанавливаем только локальные состояния для модального окна
    if (expenseData.date) {
      setExpenseDate(dayjs(expenseData.date).format("YYYY-MM-DD"));
      // Для разовых операций устанавливаем tempDateFrom
      setTempDateFrom(dayjs(expenseData.date).toDate());
      setModalDateRange([dayjs(expenseData.date).toDate(), null]);
    } else if (expenseData.start_date || expenseData.end_date) {
      const from = expenseData.start_date
        ? dayjs(expenseData.start_date)
        : dayjs().subtract(89, "day"); // Последние 90 дней включая сегодня
      const to = expenseData.end_date ? dayjs(expenseData.end_date) : dayjs();

      // Для плановых операций устанавливаем tempDateFrom и tempDateTo
      setTempDateFrom(from.toDate());
      setTempDateTo(to.toDate());
      setModalDateRange([from.toDate(), to.toDate()]);

      // Также устанавливаем expenseDate для совместимости
      setExpenseDate(from.format("YYYY-MM-DD"));
    }

    // Открываем модалку
    setIsOpen(true);
  };

  // Функция для открытия модалки добавления нового расхода
  const handleAddExpense = () => {
    resetFormFields();
    setIsOpen(true);
  };

  const handleProductChange = useCallback((selectedProducts) => {
    // Защита от undefined/null
    if (selectedProducts === undefined || selectedProducts === null) {
      return;
    }

    // Нормализуем входные данные
    const normalizedProducts = Array.isArray(selectedProducts)
      ? selectedProducts
      : [];

    // Обновляем состояние выбранных продуктов
    setSelectedProduct(normalizedProducts);

    // Извлекаем product_id из выбранного продукта
    let productId = "";
    if (normalizedProducts.length > 0) {
      const product = normalizedProducts[0]; // Берем первый (и единственный) выбранный продукт

      // Если это объект, извлекаем product_id
      if (typeof product === "object" && product !== null) {
        // Извлекаем product_id из объекта, приоритет product_id над value
        const extractedId = product.product_id || product.value || "";

        // Если extractedId все еще объект (что не должно происходить, но на всякий случай)
        if (typeof extractedId === "object" && extractedId !== null) {
          productId = extractedId.product_id || extractedId.value || "";
        } else {
          productId = String(extractedId || "");
        }

        // Гарантируем, что это строка или число (ID может быть числом)
        productId = productId ? String(productId).trim() : "";
      } else {
        // Если это строка/число, используем как есть
        productId = String(product || "").trim();
      }
    }

    // Убеждаемся, что productId всегда строка и не пустая (если нет выбора)
    productId = productId ? String(productId).trim() : "";

    // Предотвращаем двойные обновления - проверяем, изменился ли product_id
    if (prevProductIdRef.current === productId) {
      return; // Не обновляем, если значение не изменилось
    }

    // Сохраняем новое значение в ref
    prevProductIdRef.current = productId;

    // Обновляем фильтры только если значение действительно изменилось
    setActiveFilters((prev) => {
      // Дополнительная проверка для избежания лишних обновлений
      if (prev.product_id === productId) {
        return prev; // Возвращаем тот же объект, если ничего не изменилось
      }

      return {
        ...prev,
        product_id: productId, // Передаем product_id (строка или число)
      };
    });
  }, []); // Убираем selectedProduct из зависимостей

  // Обработчики для обновления активных фильтров
  const handleBrandChange = (selectedBrand) => {
    // Если выбрано "Все бренды" или пустое значение, не передаем параметр
    const brandValue =
      selectedBrand === "Все бренды" || selectedBrand === ""
        ? ""
        : selectedBrand;
    setActiveFilters((prev) => ({
      ...prev,
      brand: brandValue,
    }));
  };

  const handleCategoryChange = (selectedCategory) => {
    // Если выбрано "Все статьи" или пустое значение, не передаем параметр
    const categoryValue =
      selectedCategory === "Все статьи" ||
      selectedCategory === "" ||
      selectedCategory === "+ Добавить статью"
        ? ""
        : selectedCategory;
    setActiveFilters((prev) => ({
      ...prev,
      category: categoryValue,
    }));
  };

  const handleDownloadExcel = async () => {
    if (smScreen) {
      showMessage("warning", "Недоступно на мобильных устройствах");
      return;
    }
    const loadingKey = "excel-loading";
    showMessage("loading", "Загрузка...", { key: loadingKey, duration: 0 });
    try {
      const requestParams = {
        user_id: userId,
        shop_id: selectedShop || 0,
        ...(activeFilters.start_date && {
          start_date: activeFilters.start_date,
        }),
        ...(activeFilters.end_date && { end_date: activeFilters.end_date }),
        ...(activeFilters.brand && { brand: activeFilters.brand }),
        ...(activeFilters.category && {
          expense_category: activeFilters.category,
        }),
        ...(activeFilters.product_id && {
          product_id: activeFilters.product_id,
        }),
        limit: 1000,
        offset: 0,
      };

      const expensesResponse = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/expenses`,
        {
          headers: { Authorization: token },
          params: requestParams,
        }
      );

      const expenses = expensesResponse.data?.items || [];

      if (!expenses || !expenses.length) {
        showMessage("warning", "Нет данных для экспорта", { key: loadingKey });
        return;
      }

      // 2️⃣ Отправляем эти данные на генерацию Excel
      const excelResponse = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/excel/generate`,
        {
          type: "op_expenses",
          user_id: userId,
          shop_id: selectedShop,
          payload: expenses,
        },
        {
          responseType: "blob",
        }
      );

      const blob = new Blob([excelResponse.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "operating_expenses.xlsx";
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
    <>
      <div className="mb-10 w-full bg-white rounded-[16px] mt-4.5 p-5">
        <div className="flex max-[918px]:flex-col gap-[12px] max-[918px]:items-start items-start max-[918px]:justify-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex items-center gap-[6px] max-[768px]:gap-3 max-[768px]:w-full">
                <ExtendedDateRangePicker
                  className={"w-full"}
                  date={{
                    from: dateRange.from,
                    to: dateRange.to,
                  }}
                  setDate={(newRange) => {
                    if (newRange?.from && newRange?.to) {
                      setDateRange({ from: newRange.from, to: newRange.to });
                      // Также обновляем localDateRange для немедленного применения
                      const from = dayjs(newRange.from);
                      const to = dayjs(newRange.to);
                      setLocalDateRange([from, to]);
                    } else {
                      setDateRange({ from: null, to: null });
                    }
                  }}
                  isOpen={isDatePickerOpen}
                  setIsOpen={setIsDatePickerOpen}
                  handleDateRangeApply={handleDateRangeApply}
                  handleDateRangeReset={handleExtendedDateRangeReset}
                />
              </div>

              <div className="flex gap-3 w-full xl:hidden md:hidden">
                <div className="md:min-w-[110px] md:max-w-[114px] min-w-[124px] w-full  xl:hidden md:hidden">
                  <Selected
                    isGroupCreateSelect
                    width="100%"
                    options={[
                      "Все статьи",
                      ...(availableFilters["expence-categories"] || []),
                    ]}
                    value={activeFilters.category || "Все статьи"}
                    onChange={handleCategoryChange}
                    isMainSelectNotSecondary={true}
                    placeholder=""
                  />
                </div>
                <div className="md:min-w-[1204px] md:max-w-[1204px] min-w-[146px] w-full  xl:hidden md:hidden">
                  <Selected
                    isGroupCreateSelect
                    width="100%"
                    options={["Все бренды", ...(availableFilters.brands || [])]}
                    value={activeFilters.brand || "Все бренды"}
                    onChange={handleBrandChange}
                    isMainSelectNotSecondary={true}
                    placeholder=""
                  />
                </div>
              </div>

              <div className="w-[122px] xl:block md:block hidden">
                <Selected
                  isGroupCreateSelect
                  width="100%"
                  options={[
                    "Все статьи",
                    ...(availableFilters["expence-categories"] || []),
                  ]}
                  value={activeFilters.category || "Все статьи"}
                  onChange={handleCategoryChange}
                  isMainSelectNotSecondary={true}
                  placeholder=""
                />
              </div>

              <div className="xl:min-w-[120px] md:min-w-[120px] md:max-w-[120px] min-w-[103px] xl:flex-1 md:flex-1 max-w-[122px] xl:block md:block hidden">
                <Selected
                  isGroupCreateSelect
                  width="100%"
                  options={["Все бренды", ...(availableFilters.brands || [])]}
                  value={activeFilters.brand || "Все бренды"}
                  onChange={handleBrandChange}
                  isMainSelectNotSecondary={true}
                  placeholder=""
                />
              </div>
              <div className="xl:min-w-[120px] md:min-w-[130px] md:max-w-[330px] min-w-[130px] w-[100%] xl:hidden md:hidden flex items-center gap-3">
                <div className="flex-1 h-[36px]">
                  <MultiSelectArticle
                    allowGroups={false}
                    value={selectedProduct}
                    onChange={handleProductChange}
                    placeholder="Поиск..."
                    singleSelect={true}
                    returnObjects={true}
                    width="100%"
                  />
                </div>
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
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      d="M17.5 15V21M17.5 21L15 18.5M17.5 21L20 18.5"
                      stroke="#3F6BE8"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
              <div className="xl:flex md:flex hidden items-center gap-3">
                <div className="w-full min-[500px]:w-[300px] h-[36px]">
                  <MultiSelectArticle
                    allowGroups={false}
                    value={selectedProduct}
                    onChange={handleProductChange}
                    placeholder="Поиск..."
                    singleSelect={true}
                    returnObjects={true}
                    width="100%"
                  />
                </div>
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
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      d="M17.5 15V21M17.5 21L15 18.5M17.5 21L20 18.5"
                      stroke="#3F6BE8"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 justify-end max-[410px]:w-full">
            <InstructionButton
              className="max-[410px]:w-full block max-[1300px]:!hidden"
              style={{ height: "36px" }}
            />
            <Button
              key={"add"}
              name={ButtonName2}
              // width={184}
              className="max-[410px]:w-full w-[184px] flex items-center justify-center"
              height={36}
              isHover={true}
              isActive={true}
              onClick={handleAddExpense}
            />
          </div>
        </div>
        <div className="mt-[20px]">
          <OperatingTable
            handleEditExpense={handleEditExpense}
            items={items}
            setItems={setItems}
            isOpen={isOpen}
            isOpen1={isOpen1}
            isOpenFrom1={isOpenFrom1}
            setIsOpenFrom1={setIsOpenFrom1}
            setIsOpen1={setIsOpen1}
            setIsOpen={setIsOpen}
            filters={activeFilters}
            availableFilters={availableFilters}
            setAvailableFilters={setAvailableFilters}
            // Передаем состояния для модалки
            amount={amount}
            setAmount={setAmount}
            state={state}
            setState={setState}
            operationType={operationType}
            setOperationType={setOperationType}
            selected={selected}
            setSelected={setSelected}
            selecte={selecte}
            setSelecte={setSelecte}
            brand={brand}
            setBrand={setBrand}
            shop={shop}
            setShop={setShop}
            frequency={frequency}
            setFrequency={setFrequency}
            expenseDate={expenseDate}
            setExpenseDate={setExpenseDate}
            fromTime={fromTime}
            setFromTime={setFromTime}
            toTime={toTime}
            setToTime={setToTime}
            localDateRange={localDateRange}
            setLocalDateRange={setLocalDateRange}
            article={article}
            setArticle={setArticle}
            editingExpense={editingExpense}
            setEditingExpense={setEditingExpense}
            // Локальные состояния для календаря в модальном окне
            modalDateRange={modalDateRange}
            setModalDateRange={setModalDateRange}
            tempDateFrom={tempDateFrom}
            setTempDateFrom={setTempDateFrom}
            tempDateTo={tempDateTo}
            setTempDateTo={setTempDateTo}
            selectedProductsIds={selectedExpenseProducts}
            setSelectedProductsIds={setSelectedExpenseProducts}
            multiSelectResetKey={expenseProductsKey}
            setMultiSelectResetKey={setExpenseProductsKey}
          />
        </div>
      </div>
    </>
  );
};
