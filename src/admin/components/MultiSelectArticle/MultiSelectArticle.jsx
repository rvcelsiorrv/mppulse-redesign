import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { Select, Spin } from "antd";
import axios from "axios";
import { useShop } from "../../providers/ShopContext";
import "./MultiSelectArticle.css";

const { Option } = Select;

const MultiSelectArticle = ({
  value = [],
  onChange,
  width = "100%",
  placeholder = "Выберите артикулы",
  style,
  pageId = "default", // Идентификатор страницы для разделения состояний
  singleSelect = false, // Режим одиночного выбора
  returnObjects = false, // Возвращать объекты или строки
  allowGroups = true, // Управление отображением групп
  useOperatingStyles = false, // Специальная стилизация для операционных расходов
  showPhotos = false, // Опциональное отображение фото рядом с текстом
}) => {
  const [productOptions, setProductOptions] = useState([]);
  const [groupOptions, setGroupOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [selectedValues, setSelectedValues] = useState([]);
  const [selectedOptions, setSelectedOptions] = useState([]); // Полная информация о выбранных опциях
  const [isInitialized, setIsInitialized] = useState(false);
  const { selectedShop } = useShop();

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
        // Сохраняем полную информацию об опциях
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
        // Поддерживаем старый формат (только массив значений)
        if (Array.isArray(data)) {
          return { values: data, options: [] };
        }
        // Новый формат (объект с values и options)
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

  // Реф для хранения последних переданных значений, чтобы избежать двойных вызовов
  const lastOnChangeValuesRef = useRef(null);
  // Реф для хранения актуальных selectedOptions, чтобы избежать проблем с зависимостями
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

  // Уведомляем родительский компонент при изменении selectedValues (только один useEffect)
  useEffect(() => {
    if (isInitialized && onChange) {
      // Добавляем небольшую задержку для дебаунса
      const timeoutId = setTimeout(() => {
        // Вычисляем selectedOptions на основе текущих selectedValues и options
        // используем ref для selectedOptions, чтобы избежать зависимости от его изменений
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

        // Передаем объекты или строки в зависимости от настройки
        // Исключаем photo из передаваемых данных, так как оно нужно только для отображения
        const dataToReturn = returnObjects
          ? computedOptions.map((option) => {
              if (!option) return option;
              const { photo, ...optionWithoutPhoto } = option;
              return optionWithoutPhoto;
            })
          : productIdsToReturn;

        // Проверяем, изменились ли данные перед вызовом onChange
        // Это предотвращает двойные вызовы даже если useEffect срабатывает несколько раз
        const dataKey = JSON.stringify(dataToReturn);
        if (lastOnChangeValuesRef.current === dataKey) {
          return; // Не вызываем onChange, если данные не изменились
        }

        lastOnChangeValuesRef.current = dataKey;
        onChange(dataToReturn);
      }, 100);

      return () => clearTimeout(timeoutId);
    }
    // Убираем selectedOptions из зависимостей, используем ref вместо этого
    // Это предотвращает двойные вызовы onChange при обновлении selectedOptions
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
              shop_id: selectedShop || 1, // selectedShop уже является ID
              query: query,
            },
            headers: {
              Authorization: `${localStorage.getItem("authToken")}`,
            },
          }
        );

        // Проверяем структуру ответа от API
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
    // Загружаем данные при каждом фокусе
    searchArticles("");
  };

  // Управление видимостью выпадающего списка через DOM (удалено ограничение на 4 символа)
  useEffect(() => {
    const showDropdown = () => {
      const dropdowns = document.querySelectorAll(".ant-select-dropdown");
      dropdowns.forEach((dropdown) => {
        dropdown.style.display = "";
      });
    };

    // Запускаем сразу
    showDropdown();

    // И через небольшую задержку для надежности
    const timeoutId = setTimeout(showDropdown, 100);

    // Наблюдатель за изменениями в DOM
    const observer = new MutationObserver(() => {
      showDropdown();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [searchValue]);

  // Предотвращение скролла страницы при скролле выпадающего списка
  useEffect(() => {
    const handlers = new Map();

    const attachHandlers = (dropdown) => {
      if (handlers.has(dropdown)) return;

      const scrollableElement =
        dropdown.querySelector(".rc-virtual-list-holder-inner") ||
        dropdown.querySelector(".ant-select-dropdown-menu") ||
        dropdown;

      // Обработчик для десктопа (wheel)
      const handleWheel = (e) => {
        if (scrollableElement) {
          const { scrollTop, scrollHeight, clientHeight } = scrollableElement;
          const isScrollable = scrollHeight > clientHeight;

          if (isScrollable) {
            const isAtTop = scrollTop <= 0;
            const isAtBottom = scrollTop + clientHeight >= scrollHeight - 1;

            // Предотвращаем скролл страницы на границах списка
            if ((isAtTop && e.deltaY < 0) || (isAtBottom && e.deltaY > 0)) {
              e.preventDefault();
              e.stopPropagation();
            }
          } else {
            // Если список не скроллится, всегда предотвращаем скролл страницы
            e.preventDefault();
            e.stopPropagation();
          }
        }
      };

      // Обработчики для мобильных устройств (touch)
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

          // Предотвращаем скролл страницы на границах списка
          if ((isAtTop && willScrollUp) || (isAtBottom && willScrollDown)) {
            e.preventDefault();
            e.stopPropagation();
          } else {
            // Если скроллим внутри списка, предотвращаем скролл страницы
            e.stopPropagation();
          }
        } else {
          // Если список не скроллится, всегда предотвращаем скролл страницы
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

      handlers.set(dropdown, {
        wheel: handleWheel,
        touchstart: handleTouchStart,
        touchmove: handleTouchMove,
      });
    };

    const setupDropdowns = () => {
      const dropdowns = document.querySelectorAll(".ant-select-dropdown");
      dropdowns.forEach(attachHandlers);
    };

    setupDropdowns();

    const observer = new MutationObserver(setupDropdowns);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      handlers.forEach((handlerObj, dropdown) => {
        if (dropdown && dropdown.parentNode) {
          dropdown.removeEventListener("wheel", handlerObj.wheel);
          dropdown.removeEventListener("touchstart", handlerObj.touchstart);
          dropdown.removeEventListener("touchmove", handlerObj.touchmove);
        }
      });
      handlers.clear();
    };
  }, []);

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
    // onChange будет вызван автоматически через useEffect при изменении selectedValues
  };

  const handleClear = () => {
    setSelectedValues([]);
    setSelectedOptions([]);
    saveToLocalStorage([], []);
    setSearchValue("");
    // onChange будет вызван автоматически через useEffect при изменении selectedValues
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

    // Извлекаем vendor_code из label для отображения
    let displayText = originalLabel;
    if (typeof originalLabel === "string" && originalLabel.includes(" (WB:")) {
      displayText = originalLabel.split(" (WB:")[0];
    }

    return (
      <span
        style={{ display: "flex", alignItems: "center", gap: "12px" }}
        title={originalLabel}
      >
        <img
          src={option.photo}
          alt={displayText}
          style={{
            width: "46px",
            height: "60px",
            aspectRatio: "9 / 16",
            objectFit: "cover",
            borderRadius: "4px",
            flexShrink: 0,
          }}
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
          label: (
            <div
              style={{
                borderTop: "1px solid #E9EEF5",
                margin: "0",
              }}
            />
          ),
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

  const containerClassName = [
    "multi-select-article-container",
    useOperatingStyles ? "multi-select-article--operating" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      style={{
        width,
        maxWidth: "100%",
        ...style,
      }}
      className={containerClassName}
    >
      <Select
        mode={singleSelect ? undefined : "multiple"}
        showSearch
        value={singleSelect ? selectedValues[0] || undefined : selectedValues}
        placeholder={placeholder}
        defaultActiveFirstOption={false}
        showArrow={true}
        filterOption={false}
        notFoundContent={loading ? <Spin size="small" /> : "Нет данных"}
        onSearch={handleSearch}
        onChange={handleChange}
        onFocus={handleFocus}
        style={{
          width: "100%",
          maxWidth: "100%",
        }}
        tokenSeparators={singleSelect ? undefined : [","]}
        maxTagCount={singleSelect ? undefined : "responsive"}
        maxTagTextLength={50}
        listHeight={400}
        // Объединяем текущие опции поиска с сохраненными выбранными опциями
        options={dropdownOptions}
        tagRender={(props) => {
          const { label, value, closable, onClose } = props;
          // Безопасно извлекаем vendor_code из label
          let vendorCode = String(value || ""); // fallback к value если label не строка

          // Всегда ищем оригинальную опцию с строковым label
          // Это важно, когда showPhotos=true, т.к. label может быть JSX элементом
          let originalLabel = null;

          // Сначала ищем в selectedOptions (они содержат оригинальные строковые label)
          const selectedOption = selectedOptions.find((opt) => {
            return (
              opt.value === value ||
              String(opt.value) === String(value) ||
              (typeof opt.value === "number" &&
                typeof value === "string" &&
                opt.value === Number(value)) ||
              (typeof opt.value === "string" &&
                typeof value === "number" &&
                Number(opt.value) === value)
            );
          });

          if (
            selectedOption &&
            selectedOption.label &&
            typeof selectedOption.label === "string"
          ) {
            originalLabel = selectedOption.label;
          } else {
            // Или в productOptionsMapRef/groupOptionsMapRef
            const mapOption =
              productOptionsMapRef.current.get(value) ||
              groupOptionsMapRef.current.get(value) ||
              (typeof value === "string"
                ? productOptionsMapRef.current.get(Number(value))
                : null) ||
              (typeof value === "number"
                ? productOptionsMapRef.current.get(String(value))
                : null);

            if (
              mapOption &&
              mapOption.label &&
              typeof mapOption.label === "string"
            ) {
              originalLabel = mapOption.label;
            } else if (typeof label === "string") {
              // Если label - строка, используем её (для обратной совместимости)
              originalLabel = label;
            }
          }

          // Извлекаем vendor_code из оригинального label
          if (originalLabel) {
            if (originalLabel.includes(" (WB:")) {
              vendorCode = originalLabel.split(" (WB:")[0];
            } else if (originalLabel.trim()) {
              vendorCode = originalLabel;
            }
          }

          return (
            <span
              style={
                useOperatingStyles
                  ? {
                      background: "#f0f0f0",
                      border: "1px solid #d9d9d9",
                      borderRadius: "4px",
                      padding: "0 4px",
                      margin: "0px 2px",
                      fontSize: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      maxWidth: "250px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }
                  : {
                      background: "#f0f0f0",
                      border: "1px solid #d9d9d9",
                      borderRadius: "4px",
                      padding: "4.5px 8px 3.5px 8px",
                      margin: "0px 2px",
                      fontSize: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      maxWidth: "250px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }
              }
              title={vendorCode} // Показываем полный текст при наведении
            >
              {vendorCode}
              {closable && (
                <span
                  onClick={onClose}
                  style={{
                    cursor: "pointer",
                    marginLeft: "4px",
                    flexShrink: 0,
                  }}
                >
                  ×
                </span>
              )}
            </span>
          );
        }}
        className={`
        [&_.ant-select-selector]:!h-[36px]
        ${
          singleSelect || useOperatingStyles
            ? "[&_.ant-select-selector]:!pt-0"
            : "[&_.ant-select-selector]:!pt-[3px]"
        }
        [&_.ant-select-selector]:!pr-[30px]
        [&_.ant-select-selector]:transition-all
        [&_.ant-select-selector]:duration-300
        [&_.ant-select-selection]:!max-w-full
        [&_.ant-select-selection-item]:!mt-[0px]
        [&_.ant-select-selection-item]:!h-[28px]
        [&_.ant-select-selection-item]:!flex
                ${
                  useOperatingStyles
                    ? "[&_.ant-select-selector]:!border-[#DDE4F3] [&_.ant-select-selector]:!rounded-[4px]"
                    : "[&_.ant-select-selector]:!border-[#CCD6EA] [&_.ant-select-selector]:!rounded-[8px]"
                }
        [&_.ant-select-selection-item]:!items-center
        [&_.ant-select-selection-item]:!max-w-[250px]
        [&_.ant-select-selection-item]:!overflow-hidden
        [&_.ant-select-selection-item]:!text-ellipsis
        [&_.ant-select-selection-item]:!whitespace-nowrap
        [&_.ant-select-arrow]:!hidden
        ${useOperatingStyles ? "multi-select-article-select--operating" : ""}
        `}
      />

      {(selectedValues.length > 0 || searchValue) && (
        <button
          onClick={handleClear}
          className={`${
            singleSelect ? "mt-[2px]" : "mt-[0px]"
          } absolute right-[10px] top-1/2 -translate-y-1/2 flex justify-center leading-[13px] rounded-full size-[14px] text-[10px] text-white bg-[#E9EEF5] cursor-pointer z-10`}
        >
          x
        </button>
      )}
    </div>
  );
};

export default MultiSelectArticle;
