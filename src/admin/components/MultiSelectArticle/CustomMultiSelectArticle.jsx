import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import axios from "axios";
import { useShop } from "../../providers/ShopContext";

const CustomMultiSelectArticle = ({
  value = [],
  onChange,
  width = "100%",
  placeholder = "Выберите артикулы",
  style,
  pageId = "default",
  singleSelect = false,
  returnObjects = false,
  allowGroups = true,
  useOperatingStyles = false,
  showPhotos = false,
}) => {
  const [productOptions, setProductOptions] = useState([]);
  const [groupOptions, setGroupOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [selectedValues, setSelectedValues] = useState([]);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { selectedShop } = useShop();

  const dropdownRef = useRef(null);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  // Определяем, нужно ли сохранять состояние для данной страницы
  const shouldSaveState = ["dashboard", "rnp", "advertising"].includes(pageId);

  // Ключ для localStorage на основе выбранного магазина и страницы (только для основных страниц)
  const storageKey = shouldSaveState
    ? `selectedArticles_${selectedShop || "default"}_${pageId}`
    : null;

  // Функции для работы с localStorage
  const saveToLocalStorage = useCallback(
    (values, options) => {
      if (!shouldSaveState || !storageKey) return;

      try {
        const dataToSave = {
          values: values,
          options: options,
        };
        localStorage.setItem(storageKey, JSON.stringify(dataToSave));
      } catch (error) {}
    },
    [storageKey, shouldSaveState]
  );

  const loadFromLocalStorage = useCallback(() => {
    if (!shouldSaveState || !storageKey) {
      return { values: [], options: [] };
    }

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data)) {
          return { values: data, options: [] };
        }
        return { values: data.values || [], options: data.options || [] };
      }
      return { values: [], options: [] };
    } catch (error) {
      return { values: [], options: [] };
    }
  }, [storageKey, shouldSaveState]);

  // Загрузка сохраненных значений при инициализации и смене магазина/страницы
  useEffect(() => {
    const savedData = loadFromLocalStorage();
    const initialValues = allowGroups
      ? savedData.values
      : (savedData.values || []).filter(
          (item) => !String(item).startsWith("group:")
        );
    const initialOptions = allowGroups
      ? savedData.options
      : (savedData.options || []).filter(
          (item) => !item?.isGroup && !String(item?.value).startsWith("group:")
        );

    setSelectedValues(initialValues);
    setSelectedOptions(initialOptions);
    setIsInitialized(true);
  }, [selectedShop, pageId, allowGroups]);

  // Синхронизация с внешним value prop только при инициализации
  useEffect(() => {
    if (
      value &&
      value.length > 0 &&
      selectedValues.length === 0 &&
      isInitialized
    ) {
      setSelectedValues(value);
    }
  }, [value, isInitialized]);

  // Реф для хранения последних переданных значений
  const lastOnChangeValuesRef = useRef(null);
  const selectedOptionsRef = useRef([]);
  const productOptionsMapRef = useRef(new Map());
  const groupOptionsMapRef = useRef(new Map());

  const normalizeGroupOption = (option, value) => {
    const baseLabel = String(value).replace(/^group:/, "");

    if (option) {
      const productIds = Array.isArray(option.productIds)
        ? option.productIds
        : [];
      const products = Array.isArray(option.products) ? option.products : [];

      return {
        ...option,
        value,
        key: option.key ?? value,
        label: option.label ?? baseLabel,
        isGroup: true,
        productIds,
        products,
      };
    }

    return {
      value,
      key: value,
      label: baseLabel,
      isGroup: true,
      productIds: [],
      products: [],
    };
  };

  const normalizeProductOption = (option, value) => {
    if (option) {
      const productId =
        option.product_id ??
        (typeof option.value === "number" ? option.value : value);

      return {
        ...option,
        value,
        key: option.key ?? value,
        product_id: productId,
        label: option.label ?? String(value),
        photo: option.photo || null,
      };
    }

    return {
      value,
      key: value,
      product_id: value,
      label: String(value),
      photo: null,
    };
  };

  const getOptionForValue = useCallback((value) => {
    if (value === undefined || value === null) {
      return null;
    }

    const stringValue = String(value);

    if (stringValue.startsWith("group:")) {
      const groupOption =
        groupOptionsMapRef.current.get(stringValue) ||
        selectedOptionsRef.current.find((opt) => opt.value === stringValue);
      return normalizeGroupOption(groupOption, stringValue);
    }

    const numericValue =
      typeof value === "string" && value !== "" ? Number(value) : null;

    const productOption =
      productOptionsMapRef.current.get(value) ??
      (numericValue !== null && !Number.isNaN(numericValue)
        ? productOptionsMapRef.current.get(numericValue)
        : undefined) ??
      selectedOptionsRef.current.find((opt) => opt.value === value) ??
      (numericValue !== null && !Number.isNaN(numericValue)
        ? selectedOptionsRef.current.find((opt) => opt.value === numericValue)
        : undefined);

    return normalizeProductOption(productOption, value);
  }, []);

  // Синхронизируем ref с состоянием
  useEffect(() => {
    selectedOptionsRef.current = selectedOptions;
  }, [selectedOptions]);

  // Уведомляем родительский компонент при изменении selectedValues
  useEffect(() => {
    if (isInitialized && onChange) {
      const timeoutId = setTimeout(() => {
        const computedOptions = selectedValues
          .map((value) => getOptionForValue(value))
          .map((option, index) => {
            if (option) {
              return option;
            }

            const rawValue = selectedValues[index];
            const stringValue = String(rawValue);

            if (stringValue.startsWith("group:")) {
              return normalizeGroupOption(null, stringValue);
            }

            return normalizeProductOption(null, rawValue);
          });

        const productIdSet = new Set();
        computedOptions.forEach((option) => {
          if (!option) {
            return;
          }

          if (option.isGroup) {
            (option.productIds || []).forEach((productId) => {
              if (productId !== undefined && productId !== null) {
                productIdSet.add(productId);
              }
            });
            return;
          }

          const productId =
            option.product_id !== undefined && option.product_id !== null
              ? option.product_id
              : option.value;

          if (
            productId !== undefined &&
            productId !== null &&
            !String(productId).startsWith("group:")
          ) {
            productIdSet.add(productId);
          }
        });

        const productIdsToReturn = Array.from(productIdSet);

        const dataToReturn = returnObjects
          ? computedOptions.map((option) => {
              if (!option) return option;
              const { photo, ...optionWithoutPhoto } = option;
              return optionWithoutPhoto;
            })
          : productIdsToReturn;

        const dataKey = JSON.stringify(dataToReturn);
        if (lastOnChangeValuesRef.current === dataKey) {
          return;
        }

        lastOnChangeValuesRef.current = dataKey;
        onChange(dataToReturn);
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [
    selectedValues,
    isInitialized,
    onChange,
    returnObjects,
    getOptionForValue,
  ]);

  // Функция для поиска артикулов
  const searchArticles = useCallback(
    async (query = "") => {
      setLoading(true);
      try {
        let userId = null;
        const userInfo = localStorage.getItem("userInfo");
        if (userInfo) {
          userId = JSON.parse(userInfo).id;
        }
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/v1/search`,
          {
            params: {
              user_id: userId,
              shop_id: selectedShop || 1,
              query: query,
            },
            headers: {
              Authorization: `${localStorage.getItem("authToken")}`,
            },
          }
        );

        const data = response.data;
        const rawItems = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.data)
          ? data.data
          : [];

        const nextGroupOptions = [];
        const productMap = new Map();

        const normalizeProduct = (product) => ({
          value: product.product_id,
          product_id: product.product_id,
          vendor_code: product.vendor_code,
          label: `${product.vendor_code || "N/A"} (WB: ${
            product.sku || "N/A"
          }, ${product.title || "N/A"})`,
          key: product.product_id,
          photo: product.photo || null,
        });

        rawItems.forEach((item) => {
          if (!item) {
            return;
          }

          if (item.group_name) {
            const normalizedProducts = (item.products || [])
              .filter((product) => product && product.product_id)
              .map((product) => {
                const option = normalizeProduct(product);
                productMap.set(option.value, option);
                return option;
              });

            const productIdsFromGroup =
              item.product_ids && Array.isArray(item.product_ids)
                ? item.product_ids.filter(
                    (id) => id !== null && id !== undefined
                  )
                : normalizedProducts.map((product) => product.value);

            nextGroupOptions.push({
              value: `group:${item.group_name}`,
              label: item.group_name,
              key: `group:${item.group_name}`,
              isGroup: true,
              productIds: Array.from(new Set(productIdsFromGroup)),
              products: normalizedProducts,
            });

            return;
          }

          if (item.product_id) {
            const option = normalizeProduct(item);
            if (!productMap.has(option.value)) {
              productMap.set(option.value, option);
            }
          }
        });

        const productOptionsArray = Array.from(productMap.values());

        if (allowGroups) {
          setGroupOptions(nextGroupOptions);
          groupOptionsMapRef.current = new Map(
            nextGroupOptions.map((option) => [option.value, option])
          );
        } else {
          setGroupOptions([]);
          groupOptionsMapRef.current = new Map();
        }
        setProductOptions(productOptionsArray);
        productOptionsMapRef.current = productMap;
      } catch (error) {
        setGroupOptions([]);
        setProductOptions([]);
        productOptionsMapRef.current = new Map();
        groupOptionsMapRef.current = new Map();
      } finally {
        setLoading(false);
      }
    },
    [selectedShop, allowGroups]
  );

  // Debounced поиск
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchArticles(searchValue);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchValue, searchArticles]);

  // Загрузка данных при фокусе на компоненте
  const handleFocus = () => {
    searchArticles("");
    setIsOpen(true);
  };

  const handleSearch = (value) => {
    setSearchValue(value);
  };

  const handleChange = (newSelectedValues, optionList) => {
    const rawValues = Array.isArray(newSelectedValues)
      ? newSelectedValues
      : newSelectedValues !== undefined && newSelectedValues !== null
      ? [newSelectedValues]
      : [];

    const rawOptions = Array.isArray(optionList)
      ? optionList
      : optionList
      ? [optionList]
      : [];

    const seenValues = new Set();
    const orderedValues = [];

    rawValues.forEach((value) => {
      if (value === undefined || value === null) {
        return;
      }

      const stringValue = String(value);
      if (stringValue === "__divider__") {
        return;
      }

      if (!seenValues.has(value)) {
        seenValues.add(value);
        orderedValues.push(value);
      }
    });

    const normalizedValues = singleSelect
      ? orderedValues.slice(-1)
      : orderedValues;

    const filteredValues = allowGroups
      ? normalizedValues
      : normalizedValues.filter((value) => !String(value).startsWith("group:"));

    const optionsLookup = new Map();
    rawOptions.forEach((option) => {
      if (!option) {
        return;
      }

      const optionValue = option.value;
      if (optionValue !== undefined && optionValue !== null) {
        optionsLookup.set(optionValue, option);
      }

      if (option.isGroup && Array.isArray(option.products)) {
        option.products.forEach((product) => {
          if (!product) {
            return;
          }
          const productValue = product.value;
          if (productValue === undefined || productValue === null) {
            return;
          }
          if (!optionsLookup.has(productValue)) {
            optionsLookup.set(productValue, product);
          }
        });
      }
    });

    const getOptionFromLookup = (value) => {
      if (optionsLookup.has(value)) {
        return optionsLookup.get(value);
      }

      if (typeof value === "string") {
        const numericValue = Number(value);
        if (!Number.isNaN(numericValue) && optionsLookup.has(numericValue)) {
          return optionsLookup.get(numericValue);
        }
      }

      return undefined;
    };

    const resolvedOptions = filteredValues.map((value) => {
      const option = getOptionFromLookup(value);
      if (option) {
        const stringValue = String(value);

        if (stringValue.startsWith("group:") || option?.isGroup) {
          const baseGroup =
            groupOptionsMapRef.current.get(stringValue) ||
            selectedOptionsRef.current.find(
              (selected) => selected.value === stringValue
            );

          const normalizedBase = normalizeGroupOption(baseGroup, stringValue);

          const mergedOption = {
            ...normalizedBase,
            ...option,
          };

          if (!Array.isArray(mergedOption.productIds)) {
            mergedOption.productIds = normalizedBase.productIds;
          }

          if (!Array.isArray(mergedOption.products)) {
            mergedOption.products = normalizedBase.products;
          }

          return normalizeGroupOption(mergedOption, stringValue);
        }

        return normalizeProductOption(option, value);
      }

      const fallbackOption = getOptionForValue(value);
      if (fallbackOption) {
        return fallbackOption;
      }

      const stringValue = String(value);
      if (stringValue.startsWith("group:")) {
        return normalizeGroupOption(null, stringValue);
      }

      return normalizeProductOption(null, value);
    });

    setSelectedValues(filteredValues);
    setSelectedOptions(resolvedOptions);
    saveToLocalStorage(filteredValues, resolvedOptions);
  };

  const handleClear = () => {
    setSelectedValues([]);
    setSelectedOptions([]);
    saveToLocalStorage([], []);
    setSearchValue("");
  };

  const handleRemoveItem = (valueToRemove) => {
    const newValues = selectedValues.filter((v) => v !== valueToRemove);
    const newOptions = selectedOptions.filter(
      (opt) => opt.value !== valueToRemove
    );
    setSelectedValues(newValues);
    setSelectedOptions(newOptions);
    saveToLocalStorage(newValues, newOptions);
  };

  // Функция для создания label с фото (если нужно)
  const createOptionLabel = (option) => {
    if (!option || option.isDivider) {
      return option?.label;
    }

    const originalLabel = option.label || String(option.value || "");

    if (!showPhotos || !option.photo) {
      return originalLabel;
    }

    let displayText = originalLabel;
    if (typeof originalLabel === "string" && originalLabel.includes(" (WB:")) {
      displayText = originalLabel.split(" (WB:")[0];
    }

    return (
      <span className="flex items-center gap-3" title={originalLabel}>
        <img
          src={option.photo}
          alt={displayText}
          className="w-[46px] h-[60px] object-cover rounded-[4px] shrink-0"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
        <span>{originalLabel}</span>
      </span>
    );
  };

  const dropdownOptions = useMemo(() => {
    const productValueSet = new Set(
      productOptions.map((option) => option.value)
    );
    const groupValueSet = new Set(groupOptions.map((option) => option.value));

    const fallbackOptions = [];
    const fallbackSeen = new Set();

    selectedOptions.forEach((option) => {
      if (!option) {
        return;
      }

      const value = option.value;
      if (value === undefined || value === null) {
        return;
      }

      const stringValue = String(value);
      if (stringValue === "__divider__") {
        return;
      }

      if (allowGroups && option.isGroup) {
        if (groupValueSet.has(stringValue)) {
          return;
        }
      } else if (productValueSet.has(value)) {
        return;
      }

      if (fallbackSeen.has(stringValue)) {
        return;
      }

      fallbackSeen.add(stringValue);

      if (allowGroups && option.isGroup) {
        fallbackOptions.push(normalizeGroupOption(option, stringValue));
      } else {
        fallbackOptions.push(normalizeProductOption(option, value));
      }
    });

    const result = [];

    if (allowGroups && groupOptions.length) {
      result.push(
        ...groupOptions.map((option) => {
          const normalized = normalizeGroupOption(option, option.value);
          return {
            ...normalized,
            label: createOptionLabel(normalized),
          };
        })
      );

      if (productOptions.length || fallbackOptions.length) {
        result.push({
          value: "__divider__",
          key: "__divider__",
          disabled: true,
          isDivider: true,
          label: <div className="border-t border-gray-200 m-0" />,
        });
      }
    }

    result.push(
      ...productOptions.map((option) => {
        const normalized = normalizeProductOption(option, option.value);
        return {
          ...normalized,
          label: createOptionLabel(normalized),
        };
      })
    );
    result.push(
      ...fallbackOptions.map((option) => ({
        ...option,
        label: createOptionLabel(option),
      }))
    );

    return result;
  }, [groupOptions, productOptions, selectedOptions, allowGroups, showPhotos]);

  // Обработка клика вне компонента
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Предотвращение скролла страницы при скролле выпадающего списка
  useEffect(() => {
    if (!isOpen || !dropdownRef.current) return;

    const dropdown = dropdownRef.current;
    const scrollableElement = dropdown;

    const handleWheel = (e) => {
      if (scrollableElement) {
        const { scrollTop, scrollHeight, clientHeight } = scrollableElement;
        const isScrollable = scrollHeight > clientHeight;

        if (isScrollable) {
          const isAtTop = scrollTop <= 0;
          const isAtBottom = scrollTop + clientHeight >= scrollHeight - 1;

          if ((isAtTop && e.deltaY < 0) || (isAtBottom && e.deltaY > 0)) {
            e.preventDefault();
            e.stopPropagation();
          }
        } else {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    let touchStartY = 0;
    let initialScrollTop = 0;

    const handleTouchStart = (e) => {
      if (scrollableElement) {
        touchStartY = e.touches[0].clientY;
        initialScrollTop = scrollableElement.scrollTop;
      }
    };

    const handleTouchMove = (e) => {
      if (!scrollableElement) return;

      const touchY = e.touches[0].clientY;
      const deltaY = touchStartY - touchY;
      const { scrollTop, scrollHeight, clientHeight } = scrollableElement;
      const isScrollable = scrollHeight > clientHeight;

      if (isScrollable) {
        const isAtTop = scrollTop <= 0;
        const isAtBottom = scrollTop + clientHeight >= scrollHeight - 1;
        const willScrollUp = deltaY < 0;
        const willScrollDown = deltaY > 0;

        if ((isAtTop && willScrollUp) || (isAtBottom && willScrollDown)) {
          e.preventDefault();
          e.stopPropagation();
        } else {
          e.stopPropagation();
        }
      } else {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    dropdown.addEventListener("wheel", handleWheel, { passive: false });
    dropdown.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    dropdown.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });

    return () => {
      dropdown.removeEventListener("wheel", handleWheel);
      dropdown.removeEventListener("touchstart", handleTouchStart);
      dropdown.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isOpen]);

  // Получение vendor_code из label
  const getVendorCode = (option) => {
    if (!option) return String(option?.value || "");

    const originalLabel =
      typeof option.label === "string"
        ? option.label
        : selectedOptions.find((opt) => opt.value === option.value)?.label ||
          String(option.value || "");

    if (typeof originalLabel === "string") {
      if (originalLabel.includes(" (WB:")) {
        return originalLabel.split(" (WB:")[0];
      }
      return originalLabel;
    }

    return String(option.value || "");
  };

  // Отображение выбранных элементов (максимум 4 видимых)
  const visibleSelectedItems = selectedOptions.slice(0, 4);
  const hiddenCount = selectedOptions.length - 4;

  return (
    <div
      ref={containerRef}
      style={{
        width,
        maxWidth: "100%",
        ...style,
      }}
      className="relative"
    >
      {/* Поле ввода */}
      <div className="relative">
        <div
          className={`flex items-center w-full rounded-lg border bg-white ${
            isOpen
              ? "border-blue-400 shadow-sm"
              : "border-blue-200 hover:border-blue-300"
          } transition-colors min-h-[40px] px-2 py-1.5 gap-2 flex-wrap`}
        >
          {/* Иконка слева - два перекрывающихся документа */}
          <div className="shrink-0">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-slate-600"
            >
              {/* Задний документ */}
              <path
                d="M3 4C3 2.89543 3.89543 2 5 2H13C14.1046 2 15 2.89543 15 4V14C15 15.1046 14.1046 16 13 16H5C3.89543 16 3 15.1046 3 14V4Z"
                fill="currentColor"
                opacity="0.15"
              />
              <path
                d="M3 4C3 2.89543 3.89543 2 5 2H13C14.1046 2 15 2.89543 15 4V14C15 15.1046 14.1046 16 13 16H5C3.89543 16 3 15.1046 3 14V4Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Передний документ с загнутым углом */}
              <path
                d="M5 3C4.44772 3 4 3.44772 4 4V15C4 15.5523 4.44772 16 5 16H15C15.5523 16 16 15.5523 16 15V5C16 4.44772 15.5523 4 15 4H5Z"
                fill="white"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M12 4H15L12 7V4Z" fill="currentColor" opacity="0.3" />
              <path
                d="M12 4H15L12 7"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Выбранные элементы внутри поля ввода */}
          {visibleSelectedItems.map((option) => {
            const vendorCode = getVendorCode(option);
            return (
              <div
                key={option.value}
                className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded px-2 py-1 shrink-0"
                style={{ maxWidth: "200px" }}
              >
                {option.photo && (
                  <img
                    src={option.photo}
                    alt=""
                    className="w-6 h-8 object-cover rounded shrink-0"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                )}
                <span className="text-xs text-gray-700 truncate flex-1 min-w-0">
                  {vendorCode}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveItem(option.value);
                  }}
                  className="shrink-0 p-0.5 hover:bg-gray-200 rounded transition-colors ml-0.5"
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    className="text-gray-500"
                  >
                    <path
                      d="M9 3L3 9M3 3L9 9"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            );
          })}

          {/* Индикатор скрытых элементов */}
          {hiddenCount > 0 && (
            <div className="flex items-center bg-gray-50 border border-gray-200 rounded px-2 py-1 shrink-0">
              <span className="text-xs text-gray-600">+{hiddenCount}</span>
            </div>
          )}

          {/* Поле ввода */}
          <input
            ref={inputRef}
            type="text"
            value={searchValue}
            onChange={(e) => {
              handleSearch(e.target.value);
              setIsOpen(true);
            }}
            onFocus={handleFocus}
            placeholder={selectedValues.length === 0 ? placeholder : ""}
            className="flex-1 min-w-[120px] py-1 outline-none text-sm text-gray-700 placeholder:text-gray-400 bg-transparent"
            style={{ minWidth: "120px" }}
          />

          {/* Кнопка "Удалить все" */}
          {selectedOptions.length > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
                inputRef.current?.focus();
              }}
              className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded text-xs text-gray-700 hover:bg-gray-50 transition-colors shrink-0"
            >
              Удалить все
            </button>
          )}

          {/* Кнопка очистки (только для поиска, если нет выбранных) */}
          {selectedValues.length === 0 && searchValue && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSearchValue("");
                inputRef.current?.focus();
              }}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors shrink-0"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="text-gray-400"
              >
                <path
                  d="M12 4L4 12M4 4L12 12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}

          {/* Стрелка вниз */}
          <div className="shrink-0">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className={`text-gray-400 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            >
              <path
                d="M4 6L8 10L12 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Выпадающий список */}
        {isOpen && (
          <div
            ref={dropdownRef}
            className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-[400px] overflow-y-auto overscroll-contain"
          >
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              </div>
            ) : dropdownOptions.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                Нет данных
              </div>
            ) : (
              <div className="py-1">
                {dropdownOptions.map((option) => {
                  if (option.isDivider) {
                    return (
                      <div key={option.key} className="my-1">
                        {option.label}
                      </div>
                    );
                  }

                  const isSelected = selectedValues.includes(option.value);
                  const isGroup = option.isGroup;

                  return (
                    <div
                      key={option.key}
                      onClick={() => {
                        if (option.disabled) return;

                        let newValues;
                        if (singleSelect) {
                          newValues = isSelected ? [] : [option.value];
                        } else {
                          if (isSelected) {
                            newValues = selectedValues.filter(
                              (v) => v !== option.value
                            );
                          } else {
                            newValues = [...selectedValues, option.value];
                          }
                        }

                        handleChange(newValues, [option]);
                        if (singleSelect) {
                          setIsOpen(false);
                        }
                      }}
                      className={`px-3 py-2 cursor-pointer hover:bg-blue-50 transition-colors ${
                        isSelected ? "bg-blue-50" : ""
                      } ${
                        option.disabled ? "cursor-not-allowed opacity-50" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {showPhotos && option.photo && (
                          <img
                            src={option.photo}
                            alt=""
                            className="w-[46px] h-[60px] object-cover rounded shrink-0"
                            onError={(e) => {
                              e.target.style.display = "none";
                            }}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-gray-700 truncate">
                            {typeof option.label === "string"
                              ? option.label
                              : option.label}
                          </div>
                          {isGroup && (
                            <div className="text-xs text-gray-500 mt-0.5">
                              Группа
                            </div>
                          )}
                        </div>
                        {isSelected && (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            className="text-blue-500 shrink-0"
                          >
                            <path
                              d="M13 4L6 11L3 8"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomMultiSelectArticle;
