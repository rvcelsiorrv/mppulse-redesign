import React, {
  useMemo,
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
  useCallback,
} from "react";
import Input from "../../Input";
import Button from "../../Button";
import { CustomDateRangePicker } from "../../CustomRange/CustomRangePicker";
import dayjs from "dayjs";
import calendarCub from "../../../assets/calendarCub.svg";
import { SmoothExpand } from "../../SmoothExpand";
import axios from "axios";
import { showMessage } from "../../../utils/notify";
import { useViewport } from "../../../hooks/use-viewport";
import { useShop } from "../../../providers/ShopContext";
import "../CostPrice/CostPrice.css";

const CollapsibleForm = ({
  id,
  title,
  cost,
  ff,
  sizes = [],
  period = [],
  subject,
  brand,
  sku,
  productId,
  activePeriod,
  img,
  onDataChange,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedValue, setSelectedValue] = useState(activePeriod);
  const [sizesState, setSizesState] = useState(sizes);
  const [costValue, setCostValue] = useState(cost || 0);
  const [ffValue, setFFValue] = useState(ff || 0);
  const [_, width] = useViewport();
  const { selectedShop } = useShop();

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  // Раздельные состояния для FROM и TO
  const [isOpenFrom, setIsOpenFrom] = useState(false);
  const [isOpenTo, setIsOpenTo] = useState(false);

  const [fromTime, setFromTime] = useState("00:00");
  const [toTime, setToTime] = useState("00:00");

  // Основное состояние диапазона
  const [dateRange, setDateRange] = useState(() => {
    const from = null;
    const to = null;
    return [from, to];
  });

  // Временные состояния для каждого пикера
  const [tempDateFrom, setTempDateFrom] = useState(
    dateRange[0]?.toDate() || null
  );
  const [tempDateTo, setTempDateTo] = useState(dateRange[1]?.toDate() || null);
  const [tempDateRange, setTempDateRange] = useState({ from: null, to: null });
  const [periods, setPeriods] = useState(period);
  const [isLoading, setIsLoading] = useState(false);
  const [currentProductData, setCurrentProductData] = useState(null); // Сохраняем данные о текущем продукте
  const [pendingSelectedPeriod, setPendingSelectedPeriod] = useState(null); // Временное состояние для созданного периода
  const leftPanelRef = useRef(null);
  const [leftPanelHeight, setLeftPanelHeight] = useState(null);
  const [validationError, setValidationError] = useState(false); // Состояние для ошибки валидации
  const [savedCostValue, setSavedCostValue] = useState(null); // Сохраненное значение себестоимости
  const [savedFFValue, setSavedFFValue] = useState(null); // Сохраненное значение ФФ

  const updateLeftPanelHeight = useCallback(() => {
    if (!leftPanelRef.current || width < 1280) {
      setLeftPanelHeight(null);
      return;
    }
    const { height } = leftPanelRef.current.getBoundingClientRect();
    setLeftPanelHeight(height);
  }, [width]);

  useLayoutEffect(() => {
    updateLeftPanelHeight();
  }, [
    updateLeftPanelHeight,
    sizesState,
    costValue,
    ffValue,
    isExpanded,
    periods.length,
  ]);

  useEffect(() => {
    if (!leftPanelRef.current || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      updateLeftPanelHeight();
    });

    observer.observe(leftPanelRef.current);

    return () => observer.disconnect();
  }, [updateLeftPanelHeight]);

  useEffect(() => {
    updateLeftPanelHeight();
  }, [width, updateLeftPanelHeight]);

  const rightPanelStyle =
    width >= 1280 && leftPanelHeight
      ? { height: `${leftPanelHeight}px` }
      : undefined;

  // Инициализация данных при загрузке компонента
  useEffect(() => {
    const initializeData = () => {
      setIsLoading(true);
      try {
        // Используем переданные данные напрямую, так как они уже отфильтрованы

        if (period && Array.isArray(period)) {
          setCurrentProductData({
            id: id,
            product_id: productId,
            vendor_code: title,
            sku: sku,
            photo: img,
            periods: period,
          });
          setPeriods(period);

          // Приоритет: pendingSelectedPeriod > selectedValue > default
          const targetPeriodKey = pendingSelectedPeriod || selectedValue;

          // Находим базовый период (is_default: true) для получения данных о себестоимости и ФФ
          const defaultPeriod = period.find(
            (periodItem) => periodItem.is_default
          );

          // Если есть целевой период и он существует в новых данных, выбираем его
          if (targetPeriodKey) {
            const targetPeriodExists = period.find((p) => {
              const periodKey = p.is_default
                ? "default"
                : p.date || `period_${period.indexOf(p)}`;
              return periodKey === targetPeriodKey;
            });

            if (targetPeriodExists) {
              // Обновляем данные для целевого периода
              const initCost =
                targetPeriodExists.cost_price !== undefined
                  ? targetPeriodExists.cost_price
                  : 0;
              const initFF =
                targetPeriodExists.ff !== undefined ? targetPeriodExists.ff : 0;

              setCostValue(initCost);
              setFFValue(initFF);

              // Сохраняем начальные значения как сохраненные
              setSavedCostValue(initCost);
              setSavedFFValue(initFF);

              if (
                targetPeriodExists.sizes &&
                targetPeriodExists.sizes.length > 0
              ) {
                setSizesState(targetPeriodExists.sizes);
              } else {
                setSizesState([]);
              }
              // Сохраняем выбор и очищаем pending состояние
              setSelectedValue(targetPeriodKey);
              setPendingSelectedPeriod(null);
            } else {
              // Если целевой период не найден, выбираем базовый или первый
              if (defaultPeriod) {
                const initCost =
                  defaultPeriod.cost_price !== undefined
                    ? defaultPeriod.cost_price
                    : 0;
                const initFF =
                  defaultPeriod.ff !== undefined ? defaultPeriod.ff : 0;

                setCostValue(initCost);
                setFFValue(initFF);

                // Сохраняем начальные значения как сохраненные
                setSavedCostValue(initCost);
                setSavedFFValue(initFF);

                if (defaultPeriod.sizes && defaultPeriod.sizes.length > 0) {
                  setSizesState(defaultPeriod.sizes);
                } else {
                  setSizesState([]);
                }
                setSelectedValue("default");
                setPendingSelectedPeriod(null);
              } else if (period.length > 0) {
                const firstPeriod = period[0];
                const firstPeriodKey = firstPeriod.is_default
                  ? "default"
                  : firstPeriod.date || "period_0";
                setSelectedValue(firstPeriodKey);
                setPendingSelectedPeriod(null);
              }
            }
          } else {
            // Если нет целевого периода, устанавливаем базовый период как выбранный по умолчанию
            if (defaultPeriod) {
              const initCost =
                defaultPeriod.cost_price !== undefined
                  ? defaultPeriod.cost_price
                  : 0;
              const initFF =
                defaultPeriod.ff !== undefined ? defaultPeriod.ff : 0;

              setCostValue(initCost);
              setFFValue(initFF);

              // Сохраняем начальные значения как сохраненные
              setSavedCostValue(initCost);
              setSavedFFValue(initFF);

              if (defaultPeriod.sizes && defaultPeriod.sizes.length > 0) {
                setSizesState(defaultPeriod.sizes);
              } else {
                setSizesState([]);
              }
              setSelectedValue("default");
            } else if (period.length > 0) {
              // Если нет базового периода, выбираем первый
              const firstPeriod = period[0];
              const firstPeriodKey = firstPeriod.is_default
                ? "default"
                : firstPeriod.date || "period_0";
              setSelectedValue(firstPeriodKey);
            }
          }
        } else {
          // Если периодов нет, используем переданные значения
          setPeriods([]);
          const initCost = cost || 0;
          const initFF = ff || 0;
          setCostValue(initCost);
          setFFValue(initFF);
          setSavedCostValue(initCost);
          setSavedFFValue(initFF);
          setSizesState(sizes || []);
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();
  }, [sku, title, period, cost, ff, sizes, img]); // Перезагружаем данные при изменении переданных props

  // Обработчики выбора дат
  const handleSelectFrom = (selectedDate) => {
    if (!selectedDate) return;
    const [fh, fm] = fromTime.split(":").map(Number);
    const from = dayjs(selectedDate).hour(fh).minute(fm);

    setTempDateFrom(selectedDate);
    setDateRange([from, dateRange[1]]);
    setIsOpenFrom(false);
  };

  // Функция для получения данных о периодах
  const fetchPeriodsData = async () => {
    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo"));
      const userID = userInfo?.id;
      const shopID = selectedShop; // Используем selectedShop из контекста

      if (!shopID) {
        return null;
      }

      // Создаем параметры запроса
      const params = new URLSearchParams();
      params.append("user_id", userID);
      params.append("shop_id", shopID);

      // Параметры фильтрации не используются в этом компоненте

      const response = await axios.get(
        `${
          import.meta.env.VITE_BASE_URL
        }/v1/cost_prices/periods?${params.toString()}`,
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
        }
      );

      return response.data;
    } catch (err) {
      return null;
    }
  };

  // Функция для проверки наличия несохраненных изменений
  const hasUnsavedChanges = () => {
    if (savedCostValue === null || savedFFValue === null) return false;
    return savedCostValue !== costValue || savedFFValue !== ffValue;
  };

  const handleAddPeriod = async (dateRange) => {
    if (!dateRange?.from || !dateRange?.to) return;

    // Проверяем наличие несохраненных изменений
    if (hasUnsavedChanges()) {
      showMessage(
        "error",
        "Сначала сохраните изменения перед созданием новой даты!"
      );
      return;
    }

    // Валидация: проверяем, что себестоимость не равна нулю или пустым значениям
    const costIsValid =
      costValue !== null &&
      costValue !== undefined &&
      costValue !== 0 &&
      !isNaN(costValue);

    if (!costIsValid) {
      setValidationError(true);
      showMessage(
        "error",
        'Для создания нового периода сначала заполните себестоимость "по умолчанию"'
      );
      return;
    }

    // Очищаем ошибку валидации, если валидация прошла успешно
    setValidationError(false);

    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo"));
      const userID = userInfo?.id;
      const shopID = selectedShop;

      if (!shopID) {
        showMessage("error", "Магазин не выбран!");
        return;
      }

      // Формируем данные для создания периода в правильном формате для POST
      // Новый период должен создаваться с нулевыми значениями
      const newPeriodData = {
        product_id: currentProductData?.product_id || 0,
        vendor_code: currentProductData?.vendor_code || title,
        sku: currentProductData?.sku || sku,
        date: dayjs(dateRange.from).format("YYYY-MM-DD"),
        cost_price: 0, // Новый период всегда с нулевой себестоимостью
        ff: 0, // Новый период всегда с нулевым ФФ
        sizes:
          sizesState && sizesState.length > 0
            ? sizesState.map((size) => ({
                product_id: size.product_id || 0,
                chrt_id: size.chrt_id,
                cost_price: 0, // Новый период - нулевая себестоимость для всех размеров
                ff: 0, // Новый период - нулевой ФФ для всех размеров
                size: size.size,
              }))
            : [],
        is_default: false,
      };

      const response = await axios.post(
        `${
          import.meta.env.VITE_BASE_URL
        }/v1/cost_prices/periods?user_id=${userID}&shop_id=${shopID}`,
        newPeriodData,
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
        }
      );

      // Устанавливаем временное состояние для созданного периода
      const newPeriodKey = dayjs(dateRange.from).format("YYYY-MM-DD");
      setPendingSelectedPeriod(newPeriodKey);

      // После создания периода обновляем данные
      const updatedData = await fetchPeriodsData();
      const items =
        updatedData?.items || (Array.isArray(updatedData) ? updatedData : []);
      if (items.length > 0) {
        const currentProduct = items.find((product) => product.sku === sku);
        if (currentProduct && currentProduct.periods) {
          setCurrentProductData(currentProduct);
          setPeriods(currentProduct.periods);

          // Сбрасываем значения формы на нули для нового периода
          setCostValue(0);
          setFFValue(0);
          // Сохраняем нулевые значения как сохраненные для нового периода
          setSavedCostValue(0);
          setSavedFFValue(0);
          setSizesState(
            sizesState && sizesState.length > 0
              ? sizesState.map((size) => ({
                  ...size,
                  cost_price: 0,
                  ff: 0,
                }))
              : []
          );
        }
      }

      setTempDateRange({ from: null, to: null });
      setIsOpenFrom(false);
      setValidationError(false); // Очищаем ошибку валидации после успешного создания

      showMessage("success", "Период успешно добавлен!");

      // Обновляем данные в родительском компоненте
      if (onDataChange) {
        onDataChange();
      }
    } catch (err) {
      const errorMessage =
        err?.response?.data?.detail || "Ошибка при добавлении периода!";
      showMessage("error", errorMessage);
    }
  };

  // Обработчик выбора даты в календаре
  const handleDateSelect = (selectedDate) => {
    if (!selectedDate) return;

    // просто обновляем временное состояние
    setTempDateRange(selectedDate);

    // закрывать и добавлять — только если обе даты выбраны
    if (selectedDate.from && selectedDate.to) {
      handleAddPeriod(selectedDate);
      // setIsOpenFrom(false);
    }
  };

  // Кнопка "Сегодня"
  const handleTodayFrom = () => {
    const today = new Date();
    const [fh, fm] = fromTime.split(":").map(Number);
    const from = dayjs(today).hour(fh).minute(fm);

    setTempDateFrom(today);
    setDateRange([from, dateRange[1]]);
    setIsOpenFrom(false);
  };

  // Функция для сброса даты
  const handleDateReset = () => {
    setTempDateFrom(null);
    setTempDateTo(null);
    setTempDateRange({ from: null, to: null });
    setDateRange([null, null]);
  };

  const formatPeriodDate = (periodItem) => {
    if (periodItem.is_default) {
      return "- базовый период";
    }

    if (periodItem.date) {
      const periodDate = dayjs(periodItem.date).format("DD.MM.YYYY");
      return (
        <div className="min-w-[84px] flex items-center justify-start gap-[6px] underline decoration-1 text-[#1F2A44]">
          <img src={calendarCub} alt="" />
          {periodDate}
        </div>
      );
    }

    return "- период не задан";
  };

  const handlePeriodClick = async (periodItem, periodKey) => {
    setSelectedValue(periodKey);
    setValidationError(false); // Очищаем ошибку валидации при выборе другого периода

    // Обновляем данные о себестоимости и ФФ при выборе периода
    const newCostValue =
      periodItem.cost_price !== undefined ? periodItem.cost_price : 0;
    const newFFValue = periodItem.ff !== undefined ? periodItem.ff : 0;

    setCostValue(newCostValue);
    setFFValue(newFFValue);

    // Сохраняем значения как сохраненные при выборе периода
    setSavedCostValue(newCostValue);
    setSavedFFValue(newFFValue);

    if (periodItem.sizes && periodItem.sizes.length > 0) {
      setSizesState(periodItem.sizes);
    } else {
      setSizesState([]);
    }
  };

  const handleDeletePeriod = async () => {
    // Находим период по selectedValue (periodKey)
    const periodToDelete = periods.find((p) => {
      const periodKey = p.is_default
        ? "default"
        : p.date || `period_${periods.indexOf(p)}`;
      return periodKey === selectedValue;
    });

    if (periodToDelete?.is_default) {
      showMessage("error", "Нельзя удалить базовый период!");
      return;
    }

    if (!selectedValue || !periodToDelete) {
      showMessage("error", "Выберите период для удаления!");
      return;
    }
    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo"));
      const userID = userInfo?.id;
      const shopID = selectedShop;

      if (!shopID) {
        showMessage("error", "Магазин не выбран!");
        return;
      }

      // Формируем данные для удаления периода в правильном формате для DELETE
      // Используем актуальные данные из sizesState, а не из periodToDelete
      const deleteData = {
        id: currentProductData?.id || 0,
        product_id: currentProductData?.product_id || 0,
        vendor_code: currentProductData?.vendor_code || title,
        sku: currentProductData?.sku || sku,
        photo: currentProductData?.photo || "",
        periods: [
          {
            date: periodToDelete.date,
            sizes:
              sizesState && sizesState.length > 0
                ? sizesState.map((size) => ({
                    product_id: size.product_id || 0,
                    chrt_id: size.chrt_id,
                    cost_price: size.cost_price || 0,
                    ff: size.ff || 0,
                    size: size.size,
                  }))
                : [],
            cost_price: costValue || 0,
            ff: ffValue || 0,
            is_default: periodToDelete.is_default,
          },
        ],
      };

      await axios.delete(
        `${
          import.meta.env.VITE_BASE_URL
        }/v1/cost_prices/periods?user_id=${userID}&shop_id=${shopID}`,
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
          data: deleteData,
        }
      );

      // Сохраняем текущий выбранный период для восстановления после обновления
      const currentSelectedValue = selectedValue;

      // После удаления периода обновляем данные
      const updatedData = await fetchPeriodsData();
      const items =
        updatedData?.items || (Array.isArray(updatedData) ? updatedData : []);
      if (items.length > 0) {
        const currentProduct = items.find((product) => product.sku === sku);
        if (currentProduct && currentProduct.periods) {
          setCurrentProductData(currentProduct);
          setPeriods(currentProduct.periods);

          // Пытаемся найти период, который был выбран до удаления
          const currentPeriodExists = currentProduct.periods.find((p) => {
            const periodKey = p.is_default
              ? "default"
              : p.date || `period_${currentProduct.periods.indexOf(p)}`;
            return periodKey === currentSelectedValue;
          });

          if (currentPeriodExists) {
            // Если период все еще существует, остаемся на нем
            setSelectedValue(currentSelectedValue);
            const savedCost =
              currentPeriodExists.cost_price !== undefined
                ? currentPeriodExists.cost_price
                : 0;
            const savedFF =
              currentPeriodExists.ff !== undefined ? currentPeriodExists.ff : 0;

            setCostValue(savedCost);
            setFFValue(savedFF);
            setSavedCostValue(savedCost);
            setSavedFFValue(savedFF);

            if (
              currentPeriodExists.sizes &&
              currentPeriodExists.sizes.length > 0
            ) {
              setSizesState(currentPeriodExists.sizes);
            } else {
              setSizesState([]);
            }
          } else {
            // Если период был удален, выбираем первый доступный период
            const sortedPeriods = currentProduct.periods.sort((a, b) => {
              if (a.is_default && !b.is_default) return -1;
              if (!a.is_default && b.is_default) return 1;
              return 0;
            });

            const firstPeriod = sortedPeriods?.[0];
            if (firstPeriod) {
              const firstPeriodKey = firstPeriod.is_default
                ? "default"
                : firstPeriod.date || "period_0";
              setSelectedValue(firstPeriodKey);

              // Обновляем данные для выбранного периода
              const savedCost =
                firstPeriod.cost_price !== undefined
                  ? firstPeriod.cost_price
                  : 0;
              const savedFF = firstPeriod.ff !== undefined ? firstPeriod.ff : 0;

              setCostValue(savedCost);
              setFFValue(savedFF);
              setSavedCostValue(savedCost);
              setSavedFFValue(savedFF);

              if (firstPeriod.sizes && firstPeriod.sizes.length > 0) {
                setSizesState(firstPeriod.sizes);
              } else {
                setSizesState([]);
              }
            }
          }
        }
      }

      showMessage("success", "Период успешно удален!");

      // Обновляем данные в родительском компоненте
      if (onDataChange) {
        onDataChange();
      }
    } catch (error) {
      showMessage("error", "Ошибка при удалении периода!");
    }
  };

  const handleUpdate = async () => {
    try {
      const userInfo = JSON.parse(localStorage.getItem("userInfo"));
      const userID = userInfo?.id;
      const shopID = selectedShop;

      if (!shopID) {
        showMessage("error", "Магазин не выбран!");
        return;
      }

      // Находим выбранный период для получения его данных
      const selectedPeriod = periods.find((p) => {
        const periodKey = p.is_default
          ? "default"
          : p.date || `period_${periods.indexOf(p)}`;
        return periodKey === selectedValue;
      });

      // Формируем данные для обновления в правильном формате
      const updateData = {
        id: currentProductData?.id || 0,
        product_id: currentProductData?.product_id || 0,
        vendor_code: currentProductData?.vendor_code || title,
        sku: currentProductData?.sku || sku,
        photo: currentProductData?.photo || "",
        periods: periods.map((period) => {
          // Если это выбранный период, используем измененные данные
          const periodKey = period.is_default
            ? "default"
            : period.date || `period_${periods.indexOf(period)}`;

          if (periodKey === selectedValue) {
            return {
              date: period.date,
              sizes:
                sizesState && sizesState.length > 0
                  ? sizesState.map((size) => ({
                      product_id: size.product_id || 0,
                      chrt_id: size.chrt_id,
                      cost_price: size.cost_price || 0,
                      ff: size.ff || 0,
                      size: size.size,
                    }))
                  : [],
              cost_price: costValue || 0,
              ff: ffValue || 0,
              is_default: period.is_default,
            };
          }

          // Для остальных периодов возвращаем исходные данные
          return {
            date: period.date,
            sizes: period.sizes || [],
            cost_price: period.cost_price || 0,
            ff: period.ff || 0,
            is_default: period.is_default,
          };
        }),
      };

      await axios.put(
        `${
          import.meta.env.VITE_BASE_URL
        }/v1/cost_prices/periods?user_id=${userID}&shop_id=${shopID}`,
        updateData,
        {
          headers: {
            Authorization: `${localStorage.getItem("authToken")}`,
          },
        }
      );

      // Сохраняем текущий выбранный период для восстановления после обновления
      const currentSelectedValue = selectedValue;

      // После обновления периода обновляем данные
      const updatedData = await fetchPeriodsData();
      const items =
        updatedData?.items || (Array.isArray(updatedData) ? updatedData : []);
      if (items.length > 0) {
        const currentProduct = items.find((product) => product.sku === sku);
        if (currentProduct && currentProduct.periods) {
          setCurrentProductData(currentProduct);
          setPeriods(currentProduct.periods);

          // Пытаемся найти период, который был выбран до обновления
          const currentPeriodExists = currentProduct.periods.find((p) => {
            const periodKey = p.is_default
              ? "default"
              : p.date || `period_${currentProduct.periods.indexOf(p)}`;
            return periodKey === currentSelectedValue;
          });

          if (currentPeriodExists) {
            // Обновляем данные для текущего выбранного периода
            const savedCost =
              currentPeriodExists.cost_price !== undefined
                ? currentPeriodExists.cost_price
                : 0;
            const savedFF =
              currentPeriodExists.ff !== undefined ? currentPeriodExists.ff : 0;

            setCostValue(savedCost);
            setFFValue(savedFF);

            // Сохраняем значения как сохраненные после успешного обновления
            setSavedCostValue(savedCost);
            setSavedFFValue(savedFF);

            if (
              currentPeriodExists.sizes &&
              currentPeriodExists.sizes.length > 0
            ) {
              setSizesState(currentPeriodExists.sizes);
            } else {
              setSizesState([]);
            }
            // Сохраняем текущий выбор
            setSelectedValue(currentSelectedValue);
          }
        }
      }

      showMessage("success", "Данные успешно сохранены!");

      // Обновляем данные в родительском компоненте
      if (onDataChange) {
        onDataChange();
      }
    } catch (err) {
      showMessage("error", "Ошибка при сохранении данных!");
    }
  };

  // Вычисляем min-max для последнего периода по последней дате (для отображения справа)
  const selectedPeriodMinMax = useMemo(() => {
    if (!periods.length) return { costMin: 0, costMax: 0, ffMin: 0, ffMax: 0 };

    // Находим последний период по последней дате
    let lastPeriod = null;
    // Фильтруем периоды с датами (исключаем базовый период)
    const periodsWithDates = periods.filter(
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
      lastPeriod = periods.find((period) => period.is_default);
    }

    if (!lastPeriod) {
      return { costMin: 0, costMax: 0, ffMin: 0, ffMax: 0 };
    }

    // Если sizes пустой массив или отсутствует, используем значения из периода
    if (!lastPeriod.sizes || lastPeriod.sizes.length === 0) {
      return {
        costMin: lastPeriod.cost_price || 0,
        costMax: lastPeriod.cost_price || 0,
        ffMin: lastPeriod.ff || 0,
        ffMax: lastPeriod.ff || 0,
      };
    }

    const costValues = lastPeriod.sizes
      .map((s) => s.cost_price)
      .filter((v) => typeof v === "number" && !isNaN(v));
    const ffValues = lastPeriod.sizes
      .map((s) => s.ff)
      .filter((v) => typeof v === "number" && !isNaN(v));

    // Проверяем, есть ли ненулевые значения в каждом столбце
    const hasNonZeroCost = costValues.some((v) => v !== 0);
    const hasNonZeroFF = ffValues.some((v) => v !== 0);

    return {
      costMin:
        hasNonZeroCost && costValues.length
          ? Math.min(...costValues)
          : lastPeriod.cost_price || 0,
      costMax:
        hasNonZeroCost && costValues.length
          ? Math.max(...costValues)
          : lastPeriod.cost_price || 0,
      ffMin:
        hasNonZeroFF && ffValues.length
          ? Math.min(...ffValues)
          : lastPeriod.ff || 0,
      ffMax:
        hasNonZeroFF && ffValues.length
          ? Math.max(...ffValues)
          : lastPeriod.ff || 0,
    };
  }, [periods]);

  const displayedCost =
    selectedPeriodMinMax.costMin !== selectedPeriodMinMax.costMax
      ? `${selectedPeriodMinMax.costMin} - ${selectedPeriodMinMax.costMax}`
      : selectedPeriodMinMax.costMin || 0;

  const displayedFF =
    selectedPeriodMinMax.ffMin !== selectedPeriodMinMax.ffMax
      ? `${selectedPeriodMinMax.ffMin} - ${selectedPeriodMinMax.ffMax}`
      : selectedPeriodMinMax.ffMin || 0;

  return (
    <div className="w-full bg-white rounded-[16px] overflow-hidden">
      {/* Header */}
      <div
        onClick={toggleExpand}
        className="xl:flex md:flex justify-between pt-1.5 py-2 px-5 cursor-pointer transition-colors"
      >
        <div className="flex space-x-0.5 mt-3.5 gap-[6px] relative">
          <img src={img} alt="photo" className="h-[35px] w-[26px]" />
          <div>
            <h3 className="text-[#1F2A44] text-[14px] font-[500]">{title}</h3>
            <p className="text-[10px] text-[#6C7A99] font-[400]">
              <span>{subject}</span>{" "}
              {brand && (
                <>
                  <span className="!font-['Lato']">&#903;</span>{" "}
                  <span>{brand}</span>
                </>
              )}
            </p>
          </div>
          <div className="xl:hidden md:hidden absolute right-0">
            <div className="bg-[#F7F9FD] border border-[#E3E8F5] rounded-[4px] xl:me-1.5 md:me-0.5 mt-0 p-[2px]">
              <svg
                className={`w-[15px] h-[15px] text-gray-400 transition-transform duration-300 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                onClick={toggleExpand}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="flex xl:mt-3.5 md:mt-3.5 mt-8 xl:ms-0 md:ms-0 ms-1 justify-between">
          <div className="flex items-center gap-[12px] xl:me-6.5 md:me-6 max-md:w-full">
            <div className="max-md:w-full h-[60.7px] flex flex-col items-start text-[10px] text-[#6C7A99] font-[400] gap-1">
              <h3>Себестоимость</h3>
              <Input
                className="xl:w-[120px] md:w-[120px] w-full h-[30px] text-[#6C7A99]"
                value={displayedCost}
                disabled
              />
            </div>
            <div className="max-md:w-full h-[60.7px] flex flex-col items-start text-[10px] text-[#6C7A99] gap-1">
              <h3>ФФ</h3>
              <Input
                className="xl:w-[120px] md:w-[120px] w-full h-[30px] text-[#6C7A99]"
                value={displayedFF}
                disabled
              />
            </div>
          </div>
          <div className="xl:block md:block hidden">
            <div className="bg-[#F7F9FD] border border-[#E3E8F5] rounded-[4px] xl:me-1.5 md:me-0.5 mt-0 p-[2px]">
              <svg
                className={`w-[15px] h-[15px] text-gray-400 transition-transform duration-300 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                onClick={toggleExpand}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <SmoothExpand isExpanded={isExpanded}>
        <div className="xl:flex xl:items-start mb-5">
          <div
            ref={leftPanelRef}
            className="min-[1280px]:min-h-[320px] xl:px-4.5 md:px-4.5 px-4.5 xl:pt-3 md:pt-3 pt-3 pb-4.5 xl:ms-5 md:ms-5 ms-4.5 xl:mb-0 mb-[19px] xl:me-3 md:me-4 me-4 border border-[#DDE4F3] rounded-[8px] xl:min-w-[62.7%]"
          >
            <h3 className="text-[14px] font-[500] block">Значение периода</h3>
            <div className="flex gap-6">
              <div className="mt-4 w-full">
                <div className="items-center gap-[16px] flex">
                  <div className="w-full">
                    <label className="block text-[10px] font-[400] text-[#6C7A99] mb-1 truncate">
                      Себестоимость (общая), ₽
                    </label>
                    <Input
                      className={`w-full h-[30px] text-[#6C7A99] transition-all duration-300 ease-in-out ${
                        validationError
                          ? "border-red-500! border! focus:border-red-500! focus:ring-red-500!"
                          : ""
                      }`}
                      value={costValue || 0}
                      onChange={(e) => {
                        const value =
                          e.target.value === ""
                            ? 0
                            : parseFloat(e.target.value) || 0;
                        setCostValue(value);
                        // Очищаем ошибку валидации при изменении значения
                        if (validationError) {
                          setValidationError(false);
                        }
                      }}
                      placeholder={"—"}
                    />
                  </div>

                  <div className="w-full">
                    <label className="block text-[10px] font-[400] text-[#6C7A99] mb-1">
                      ФФ (общий), ₽
                    </label>
                    <Input
                      className="w-full h-[30px] text-[#6C7A99] transition-all duration-300 ease-in-out"
                      value={ffValue || 0}
                      onChange={(e) => {
                        const value =
                          e.target.value === ""
                            ? 0
                            : parseFloat(e.target.value) || 0;
                        setFFValue(value);
                      }}
                      placeholder={"—"}
                    />
                  </div>
                </div>
                <hr className="text-[#DDE4F3] mt-4.5 mb-4 block" />
                <div>
                  <h3 className="text-[12px] font-[500] text-[#1F2A44]">
                    По размерам
                  </h3>
                  {sizesState && sizesState.length > 0 ? (
                    <div className="overflow-x-auto border border-[#DDE4F3] rounded-[4px] xl:mt-4 md:mt-3.5 mt-3.5">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-[#F7F9FD]">
                          <tr>
                            <th className="xl:ps-[4.9%] md:ps-[6.6%] ps-[5%] text-start py-2 text-[#1F2A44] text-[10px] font-[500]">
                              Размер
                            </th>
                            <th className="xl:ps-[21.4%] md:ps-[20.6%] ps-[12.4%] py-2 text-start text-[#1F2A44] text-[10px] font-[500]">
                              Себестоимость, ₽
                            </th>
                            <th className="xl:ps-[25.3%] md:ps-[22.9%] ps-[6.2%] py-2 text-start text-[#1F2A44] text-[10px] font-[500]">
                              ФФ, ₽
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {sizesState.map((item) => (
                            <tr
                              key={`${item.chrt_id}_${item.size}`}
                              className="hover:bg-gray-50"
                            >
                              <td className="xl:ps-[5%] md:ps-[6.7%] ps-[5%] pt-[11px] pb-[7px] whitespace-nowrap text-[#6C7A99] text-[12px]">
                                {item.size || "—"}
                              </td>
                              <td className="xl:ps-[21%] md:ps-[20.5%] ps-[12%] pt-[11px] pb-[7px] whitespace-nowrap text-[#6C7A99] text-[12px]">
                                <Input
                                  className="w-[96px] h-[30px] text-[#6C7A99] text-[12px] leading-[15px]"
                                  value={item.cost_price ?? 0}
                                  onChange={(e) => {
                                    const newVal =
                                      parseFloat(e.target.value) || 0;
                                    setSizesState((prev) =>
                                      prev.map((s) =>
                                        s.chrt_id === item.chrt_id &&
                                        s.size === item.size
                                          ? { ...s, cost_price: newVal }
                                          : s
                                      )
                                    );
                                  }}
                                  placeholder="—"
                                />
                              </td>
                              <td className="xl:ps-[25%] md:ps-[22.8%] ps-[6%] pt-[11px] pb-[7px] whitespace-nowrap text-[#6C7A99] text-[12px]">
                                <Input
                                  className="w-[98px] h-[30px] text-[#6C7A99] text-[12px] leading-[15px]"
                                  value={item.ff ?? 0}
                                  onChange={(e) => {
                                    const newVal =
                                      parseFloat(e.target.value) || 0;
                                    setSizesState((prev) =>
                                      prev.map((s) =>
                                        s.chrt_id === item.chrt_id &&
                                        s.size === item.size
                                          ? { ...s, ff: newVal }
                                          : s
                                      )
                                    );
                                  }}
                                  placeholder="—"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[#6C7A99] text-[10px] leading-[15px] mt-[10px]">
                      Размеров нет
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="xl:hidden md:block">
            <hr className="text-[#DDE4F3] mb-4 mx-auto w-[94.5%]" />
            <div className="px-5 md:flex gap-[6px] pb-3.5">
              <div>
                <h3 className="text-[#1F2A44] text-[12px]">
                  Текущие значения{" "}
                  <span className="text-[#6C7A99]">(сегодня):</span>
                </h3>
              </div>
              <div className="flex md:mt-0 mt-1 gap-[6px]">
                <div>
                  <h3 className="text-[#1F2A44] text-[12px]">
                    Себестоимость: <span className="font-[700]">100 ₽</span>
                  </h3>
                </div>
                <div>
                  <h3 className="text-[#1F2A44] text-[12px]">
                    ФФ: <span className="font-[700]">0 ₽</span>
                  </h3>
                </div>
              </div>
            </div>
          </div>
          <div
            className="px-5 pt-5 xl:pb-0 md:pb-0 pb-4 border border-[#DDE4F3] rounded-[8px] xl:me-5 xl:ms-0 md:ms-5 me-4 ms-4.5 md:me-4 xl:w-full xl:flex xl:flex-col xl:min-h-0 xl:overflow-hidden"
            style={rightPanelStyle}
          >
            <div className="flex items-center justify-between max-[460px]:flex-col max-[460px]:gap-2 max-[460px]:items-start">
              <h3 className="text-[14px] font-[500]">Даты</h3>
              <div className="flex gap-2 w-full justify-end">
                <button
                  onClick={() => handleDeletePeriod(selectedValue)}
                  className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] max-[390px]:tracking-[-0.4px] rounded-[8px] bg-white text-[#1F2A44] border border-[#E2E8F8] h-[36px] max-[460px]:w-full w-[133px] hover:border-[#3F6BE8] hover:bg-[#3F6BE8] hover:text-white"
                >
                  Удалить дату
                </button>
                <div className="max-[460px]:w-1/2">
                  <CustomDateRangePicker
                    date={{
                      from: dateRange[0]?.toDate(),
                      to: dateRange[1]?.toDate(),
                    }}
                    tempDateRange={tempDateRange}
                    setTempDateRange={setTempDateRange}
                    fromTime={fromTime}
                    setFromTime={setFromTime}
                    toTime={toTime}
                    setToTime={setToTime}
                    isOpen={isOpenFrom}
                    setIsOpen={setIsOpenFrom}
                    defaultStartDate={dateRange[0]?.toDate() || null}
                    // onSingleDateSelect={handleDateSelect}
                    onTodayClick={handleTodayFrom}
                    setDate={handleDateSelect}
                    singleMode={true}
                    singleRange={false}
                    range="from"
                    handleDateRangeReset={handleDateReset}
                    isSebeDatePicker={true}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-2.5 mt-5 md:mb-5 overflow-y-auto max-h-[250px] xl:flex-1 xl:min-h-0 xl:max-h-none periods-scroll-container pr-1">
              {isLoading ? (
                <div className="flex justify-center items-center py-4">
                  <div className="text-[#6C7A99] text-[12px]">Загрузка...</div>
                </div>
              ) : periods.length > 0 ? (
                periods
                  .sort((a, b) => {
                    if (a.is_default && !b.is_default) return -1;
                    if (!a.is_default && b.is_default) return 1;
                    return 0;
                  })
                  .map((option, index) => {
                    // Создаем уникальный ключ для периода
                    const periodKey = option.is_default
                      ? "default"
                      : option.date || `period_${index}`;
                    const isSelected = selectedValue === periodKey;

                    return (
                      <div
                        key={periodKey}
                        className={`flex items-center justify-between border rounded-[4px] px-1.5 py-2 cursor-pointer ${
                          isSelected ? "border-[#3F6BE8]" : "border-[#DDE4F3]"
                        }`}
                        onClick={() => handlePeriodClick(option, periodKey)}
                      >
                        <div className="flex items-center gap-1.5">
                          {/* Кастомная радиокнопка */}
                          <div
                            className={`w-[14px] h-[14px] border rounded-[3px] flex items-center justify-center transition-all duration-150 ${
                              isSelected
                                ? "bg-[#3F6BE8] border-[#3F6BE8]"
                                : "border-[#AAB3C8] bg-white"
                            }`}
                          >
                            {isSelected && (
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-[10px] h-[10px] text-white"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="3"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            )}
                          </div>

                          <input
                            type="radio"
                            id={periodKey}
                            name="period"
                            value={periodKey}
                            checked={isSelected}
                            onChange={(e) => setSelectedValue(e.target.value)}
                            className="hidden"
                          />

                          <label
                            htmlFor={periodKey}
                            className={`text-[12px] cursor-pointer ${
                              isSelected
                                ? "font-[500] text-[#1F2A44]"
                                : "font-[400] text-[#1F2A44]"
                            }`}
                          >
                            {option.is_default ? "По умолчанию" : "Вступает с"}
                          </label>
                        </div>
                        <span className="text-[#6C7A99] text-[12px] font-[400]">
                          {formatPeriodDate(option)}
                        </span>
                      </div>
                    );
                  })
              ) : (
                <div className="text-[#6C7A99] text-[12px]">
                  Нет данных по периодам
                </div>
              )}
            </div>
          </div>
          <div className="xl:hidden md:flex flex justify-end px-5 pt-2 max-sm:justify-center max-sm:px-4">
            <div className="relative">
              {hasUnsavedChanges() && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-orange-400 rounded-full animate-pulse ring-2 ring-white"></span>
              )}
              <Button
                className={`px-4 transition-all duration-300 ${
                  hasUnsavedChanges()
                    ? "ring-2 ring-orange-400 ring-offset-1 shadow-md"
                    : ""
                }`}
                name={
                  hasUnsavedChanges()
                    ? "Сохранить изменения"
                    : "Сохранить изменения"
                }
                // width={width <= 640 ? "100%" : "160px"}
                height="36px"
                onClick={handleUpdate}
              />
            </div>
          </div>
        </div>
        <div className="xl:block md:hidden hidden">
          <hr className="text-[#DDE4F3] mb-4 mx-auto w-[97%]" />
          <div className="px-5 flex pb-3.5 justify-between items-center">
            <div className="flex gap-[6px]">
              <div>
                <h3 className="text-[#1F2A44] text-[12px]">
                  Текущие значения{" "}
                  <span className="text-[#6C7A99]">(сегодня):</span>
                </h3>
              </div>
              <div>
                <h3 className="text-[#1F2A44] text-[12px]">
                  Себестоимость:{" "}
                  <span className="font-[700]">{costValue || 0} ₽</span>
                </h3>
              </div>
              <div>
                <h3 className="text-[#1F2A44] text-[12px]">
                  ФФ: <span className="font-[700]">{ffValue || 0} ₽</span>
                </h3>
              </div>
            </div>
            <div className="relative">
              {hasUnsavedChanges() && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-orange-400 rounded-full animate-pulse ring-2 ring-white"></span>
              )}
              <Button
                className={`px-4 transition-all duration-300 ${
                  hasUnsavedChanges()
                    ? "ring-2 ring-orange-400 ring-offset-1 shadow-md"
                    : ""
                }`}
                name={
                  hasUnsavedChanges()
                    ? "Сохранить изменения"
                    : "Сохранить изменения"
                }
                // width={"180px"}
                height="36px"
                onClick={handleUpdate}
              />
            </div>
          </div>
        </div>
      </SmoothExpand>
    </div>
  );
};

export default CollapsibleForm;
