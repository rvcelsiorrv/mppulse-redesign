import React, {
  useEffect,
  useState,
  useContext,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import Selected from "../../Selected";
import { CardBody } from "../../CardBody/CardBody";
import DataTable from "../../DataTable/DataTable";
import { Checkbox, Select, Tooltip } from "antd";
import Tagify from "@yaireo/tagify";
import "@yaireo/tagify/dist/tagify.css";
import "./TagifyStyles.css";
import { SearchInput } from "../../SearchInput";
import { useMediaQuery } from "react-responsive";
import axios from "axios";
import { ShopContext } from "../../../providers/ShopContext";
import { showMessage } from "../../../utils/notify";
import MultiSelectArticle from "../../MultiSelectArticle/MultiSelectArticle";
import { useViewport } from "../../../hooks/use-viewport";
import { useArticles } from "../../../providers/ArticlesContext";
import EDIT_ICON from "../../../assets/icons/edit.svg";
import Modal from "../../Modal";
import InstructionButton from "../../InstructionButton/InstructionButton";

// Компонент Tooltip для информационных значков
const InfoTooltip = ({ children, text }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const iconRef = useRef(null);

  const handleMouseEnter = () => {
    if (iconRef.current) {
      const rect = iconRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 8,
        left: rect.left + rect.width / 2,
      });
    }
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
  };

  return (
    <>
      <div
        ref={iconRef}
        className="relative inline-block"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {children}
      </div>
      {isVisible &&
        text &&
        createPortal(
          <div
            className="fixed px-3 py-2 bg-white text-[#6C7A99] text-[12px] rounded-[2px] border border-[#DDE4F3] shadow-lg whitespace-nowrap z-99999 pointer-events-none"
            style={{
              top: position.top,
              left: position.left,
              transform: "translate(-50%, -100%)",
            }}
          >
            {text}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white"></div>
          </div>,
          document.body
        )}
    </>
  );
};

export const ArticleMonitoring = () => {
  const [cardData, setCardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState([]);
  const [labels, setLabels] = useState({});
  const [hasActiveTariff, setHasActiveTariff] = useState(false);
  const smScreen = useMediaQuery({ maxWidth: 560 });

  const [isPositionsModalOpen, setIsPositionsModalOpen] = useState(false);
  const [positionKeywords, setPositionKeywords] = useState([]);
  const [activePositionRow, setActivePositionRow] = useState(null);
  const [isSavingFocusKeys, setIsSavingFocusKeys] = useState(false);
  const positionTagifyRef = useRef(null);
  const positionTagifyInputRef = useRef(null);
  const [isCompetitorsModalOpen, setIsCompetitorsModalOpen] = useState(false);
  const competitorTagifyRef = useRef(null);
  const competitorTagifyInputRef = useRef(null);
  const [competitorSkus, setCompetitorSkus] = useState([]);
  const [activeCompetitorsRow, setActiveCompetitorsRow] = useState(null);
  const [isSavingCompetitors, setIsSavingCompetitors] = useState(false);

  const [brands, setBrands] = useState("all");
  const [allBrands, setAllBrands] = useState([]);

  const [categories, setCategories] = useState("all");
  const [allCategories, setAllCategories] = useState([]);

  // Состояние пагинации
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Флаг для предотвращения вызова getCardData при программном сбросе фильтров
  const isResettingFilters = useRef(false);

  const token =
    localStorage.getItem("authToken") || localStorage.getItem("token");

  // Получаем userId из localStorage
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;

  const productsUrl = `${
    import.meta.env.VITE_BASE_URL
  }/v1/users/${userId}/products`;
  const monitoringUrl = `${
    import.meta.env.VITE_BASE_URL
  }/v1/monitoring/users/${userId}`;

  const { selectedShop } = useContext(ShopContext);
  const [_, width] = useViewport();
  const { selectedArticles, setSelectedArticles } = useArticles();

  const requestParams = {
    user_id: userId,
  };
  if (selectedShop) requestParams.shop_id = selectedShop;

  const getErrorMessage = (error, fallbackMessage) => {
    const serverDetail = error?.response?.data?.detail;
    if (serverDetail) return serverDetail;
    if (error?.message) return error.message;
    return fallbackMessage;
  };

  const fetchProductBrands = async (shopId) => {
    if (!shopId) return [];
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/users/${userId}/products/brands`,
        {
          headers: { Authorization: token, "Content-Type": "application/json" },
          params: requestParams,
        }
      );
      // Если API возвращает массив строк напрямую
      return Array.isArray(response.data)
        ? response.data
        : response.data.brands || [];
    } catch (error) {
      return [];
    }
  };

  const getCardData = useCallback(async () => {
    setLoading(true);
    try {
      // Создаем параметры для запроса monitoring
      const monitoringParams = new URLSearchParams();

      // Всегда добавляем user_id и shop_id
      monitoringParams.append("user_id", userId);
      if (selectedShop) {
        monitoringParams.append("shop_id", selectedShop);
      }

      // Добавляем brand если выбран
      if (brands !== "all" && brands !== "Бренды") {
        monitoringParams.append("brand", brands);
      }

      // Добавляем subject если выбрана категория
      if (categories !== "all" && categories !== "Категории") {
        monitoringParams.append("subject", categories);
      }

      // Добавляем product_ids если выбраны артикулы
      if (query && query.length > 0) {
        query.forEach((id) => monitoringParams.append("product_ids", id));
      }

      const [productsRes, monitoringRes] = await Promise.all([
        axios.get(productsUrl, {
          headers: { Authorization: token },
          params: requestParams,
        }),
        axios.get(monitoringUrl, {
          headers: { Authorization: token },
          params: monitoringParams,
        }),
      ]);

      const products = productsRes.data || [];
      const monitoring = monitoringRes.data?.items || [];
      const monitoringLabels = monitoringRes.data?.labels || {};
      const activeTariff =
        monitoringRes.data?.active_tariff ||
        monitoringRes.data?.has_active_tariff ||
        false;

      // Сохраняем labels для tooltip'ов
      setLabels(monitoringLabels);
      // Сохраняем информацию о наличии активного тарифа
      setHasActiveTariff(activeTariff);

      // Уникальные категории из продуктов
      const categoryList = [
        ...new Set(products.map((p) => p.subject).filter(Boolean)),
      ];
      setAllCategories([...categoryList]);

      // Смердживаем monitoring + products по vendor_code
      const merged = monitoring.map((m, index) => {
        const product = products.find((p) => p.vendor_code === m.vendor_code);
        return {
          id: index + 1,
          photo: m.photo || product?.photo || null,
          article: m.vendor_code,
          sku: m.sku,
          brand: product?.brand || "Неизвестно",
          category: product?.subject || "Не указано",
          positions: m.position,
          conversions: m.conversion,
          orders: m.orders,
          competitors: m.competitors,
          rec_shelves: m.shelf,
          advertising: m.advert,
          can_add: m.can_add || false,
          focus_keys: Array.isArray(m.focus_keys) ? m.focus_keys : [],
          competitors_sku: Array.isArray(m.competitors_sku)
            ? m.competitors_sku
            : [],
          monitoring_id: m.monitoring_id,
        };
      });

      // Теперь фильтрация происходит на сервере, поэтому просто устанавливаем данные
      setCardData(merged);

      // Корректируем текущую страницу, если она превышает общее количество страниц
      // Используем функциональную форму, чтобы получить актуальное значение itemsPerPage
      setCurrentPage((prevPage) => {
        const totalPages = Math.ceil(merged.length / itemsPerPage) || 1;
        return prevPage > totalPages && totalPages > 0 ? totalPages : prevPage;
      });
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(error, "Не удалось загрузить данные")
      );
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    selectedShop,
    brands,
    categories,
    query,
    token,
    productsUrl,
    monitoringUrl,
    requestParams,
  ]);

  // Функция для проверки привязки Telegram
  const checkTelegramBinding = async () => {
    if (!selectedShop) return true;

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/users/me`,
        {
          headers: { Authorization: token },
          params: { shop_id: selectedShop },
        }
      );

      const userData = response.data;
      const hasTelegram = userData?.telegram_id || userData?.telegram_login;

      if (!hasTelegram) {
        showMessage(
          "error",
          "Для работы мониторинга необходимо привязать Telegram"
        );
        return false;
      }

      return true;
    } catch (error) {
      // При ошибке разрешаем действие
      return true;
    }
  };

  // Загрузка брендов и данных при смене магазина
  useEffect(() => {
    const loadData = async () => {
      if (!selectedShop) return;

      // Устанавливаем флаг что мы программно сбрасываем фильтры
      isResettingFilters.current = true;

      // Сбрасываем фильтры при смене магазина
      setBrands("all");
      setCategories("all");
      setQuery([]);

      const shopBrands = await fetchProductBrands(selectedShop);
      setAllBrands(shopBrands); // <-- добавляем бренды в селект

      await getCardData();

      // Сбрасываем флаг после завершения
      isResettingFilters.current = false;
    };

    loadData();
  }, [selectedShop]);

  // Перезагрузка таблицы при изменении фильтров с дебаунсом
  useEffect(() => {
    if (!selectedShop) return;

    // Не вызываем getCardData если мы программно сбрасываем фильтры
    if (isResettingFilters.current) return;

    const timeoutId = setTimeout(() => {
      getCardData();
    }, 300); // Дебаунс 300мс

    return () => clearTimeout(timeoutId);
  }, [brands, categories, query]); // Убираем getCardData из зависимостей

  // PATCH логика
  const apiFieldMap = {
    positions: "position",
    conversions: "conversion",
    orders: "orders",
    competitors: "competitors",
    rec_shelves: "shelf",
    advertising: "advert",
  };

  const handleToggleAll = async (row) => {
    // Проверяем привязку Telegram перед выполнением действия
    const hasTelegram = await checkTelegramBinding();
    if (!hasTelegram) {
      return;
    }

    const allChecked = !(
      row.positions &&
      row.conversions &&
      row.orders &&
      row.competitors &&
      row.rec_shelves &&
      row.advertising
    );

    // Проверяем, можно ли добавлять (ставить галочки)
    // Можно добавлять только если есть активный тариф И can_add = true
    const canAdd = hasActiveTariff && row.can_add;

    // Если пытаемся поставить галочки (allChecked = true), но нельзя добавлять - показываем сообщение
    if (allChecked && !canAdd) {
      showMessage(
        "error",
        "Действие невозможно в связи с тарифным ограничением"
      );
      return;
    }

    setCardData((prev) =>
      prev.map((item) =>
        item.id === row.id
          ? Object.fromEntries(
              Object.entries(item).map(([key, value]) => [
                key,
                apiFieldMap[key] ? allChecked : value,
              ])
            )
          : item
      )
    );

    const payload = { vendor_code: row.article };
    Object.keys(apiFieldMap).forEach((key) => {
      payload[apiFieldMap[key]] = allChecked;
    });

    try {
      await axios.patch(monitoringUrl, payload, {
        headers: { Authorization: token },
      });
      // Обновляем данные после успешного изменения
      await getCardData();
    } catch (error) {
      const errorMessage = getErrorMessage(
        error,
        "Не удалось обновить настройки мониторинга"
      );
      showMessage("error", errorMessage);
      setCardData((prev) =>
        prev.map((item) => (item.id === row.id ? row : item))
      );
    }
  };

  const handleToggle = async (row, field) => {
    // Проверяем привязку Telegram перед выполнением действия
    const hasTelegram = await checkTelegramBinding();
    if (!hasTelegram) {
      return;
    }

    const updatedValue = !row[field];

    // Проверяем, можно ли добавлять (ставить галочки)
    // Можно добавлять только если есть активный тариф И can_add = true
    const canAdd = hasActiveTariff && row.can_add;

    // Если пытаемся поставить галочку (updatedValue = true), но нельзя добавлять - показываем сообщение
    if (updatedValue && !canAdd) {
      showMessage(
        "error",
        "Действие невозможно в связи с тарифным ограничением"
      );
      return;
    }

    setCardData((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, [field]: updatedValue } : item
      )
    );

    try {
      await axios.patch(
        monitoringUrl,
        { vendor_code: row.article, [apiFieldMap[field]]: updatedValue },
        { headers: { Authorization: token } }
      );
      // Обновляем данные после успешного изменения
      await getCardData();
    } catch (error) {
      const errorMessage = getErrorMessage(
        error,
        "Не удалось обновить настройки мониторинга"
      );
      showMessage("error", errorMessage);
      setCardData((prev) =>
        prev.map((item) => (item.id === row.id ? row : item))
      );
    }
  };

  const handleOpenPositionsModal = async (row) => {
    // Проверяем привязку Telegram перед открытием модального окна
    const hasTelegram = await checkTelegramBinding();
    if (!hasTelegram) {
      return;
    }

    setActivePositionRow(row);
    const existingKeywords = Array.isArray(row?.focus_keys)
      ? row.focus_keys
          .filter((key) => typeof key === "string")
          .map((key) => key.trim())
          .filter(Boolean)
      : [];
    setPositionKeywords(existingKeywords.slice(0, 5));
    setIsPositionsModalOpen(true);
  };

  const handleClosePositionsModal = () => {
    setIsPositionsModalOpen(false);
    setActivePositionRow(null);
    setPositionKeywords([]);
  };

  // Инициализация Tagify для поля ввода ключевых запросов
  useEffect(() => {
    if (!isPositionsModalOpen || !positionTagifyInputRef.current) {
      return;
    }

    let tagify = null;

    // Небольшая задержка для гарантии, что DOM готов
    const initTimer = setTimeout(() => {
      if (!positionTagifyInputRef.current) return;

      // Инициализируем Tagify
      tagify = new Tagify(positionTagifyInputRef.current, {
        placeholder: "Добавьте запрос",
        maxTags: 5,
        dropdown: {
          enabled: 0, // Отключаем выпадающий список
        },
        editTags: false,
        duplicates: false,
        trim: true,
        whitelist: [],
        blacklist: [],
        addTagOnBlur: false, // Не добавлять тег при потере фокуса
        pasteAsTags: false, // Отключаем автоматическую обработку вставки
        // Не используем delimiters - теги добавляются только по Enter
        transformTag: (tagData) => {
          // Очищаем тег от лишних пробелов
          if (tagData && tagData.value) {
            tagData.value = tagData.value.trim();
          }
          return tagData;
        },
        callbacks: {
          add: (e) => {
            const tags = tagify.value
              .map((tag) => {
                const value = typeof tag === "string" ? tag : tag.value || "";
                return value.trim();
              })
              .filter(Boolean);

            const uniqueTags = Array.from(new Set(tags));

            // Проверяем лимит тегов (на случай, если что-то пошло не так)
            if (uniqueTags.length > 5) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage(
                    "warning",
                    "Можно добавить не более 5 ключевых запросов"
                  );
                }, 50);
              });
              const limitedTags = uniqueTags.slice(0, 5);
              tagify.removeAllTags();
              tagify.addTags(limitedTags);
              setPositionKeywords(limitedTags);
            } else {
              setPositionKeywords(uniqueTags);
            }
          },
          remove: (e) => {
            const tags = tagify.value
              .map((tag) => {
                const value = typeof tag === "string" ? tag : tag.value || "";
                return value.trim();
              })
              .filter(Boolean);
            setPositionKeywords(tags);
          },
          invalid: (e) => {
            // Срабатывает, когда тег не может быть добавлен (лимит, дубликат и т.д.)
            const reason = e.detail?.message || "";
            if (reason.includes("max") || tagify.value.length >= 5) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage(
                    "warning",
                    "Можно добавить не более 5 ключевых запросов"
                  );
                }, 50);
              });
            }
          },
        },
      });

      positionTagifyRef.current = tagify;

      // Переопределяем обработку ввода, чтобы теги добавлялись только по Enter
      const inputElement = tagify.input.element;
      if (inputElement) {
        const handleKeyDown = (e) => {
          // Разрешаем только Enter для добавления тега
          if (e.key === "Enter" || e.keyCode === 13) {
            const inputValue = inputElement.value.trim();
            if (!inputValue) {
              e.preventDefault();
              return;
            }

            // Проверяем лимит перед добавлением
            if (tagify.value.length >= 5) {
              e.preventDefault();
              e.stopPropagation();
              // Используем requestAnimationFrame для гарантированного отображения
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage(
                    "warning",
                    "Можно добавить не более 5 ключевых запросов"
                  );
                }, 50);
              });
              return;
            }

            // Предотвращаем стандартное поведение Tagify
            e.preventDefault();
            e.stopPropagation();

            // Проверяем, не является ли тег дубликатом
            const existingTags = tagify.value.map((tag) =>
              (typeof tag === "string" ? tag : tag.value || "")
                .trim()
                .toLowerCase()
            );
            if (existingTags.includes(inputValue.toLowerCase())) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Этот запрос уже добавлен");
                }, 50);
              });
              inputElement.value = "";
              tagify.input.set.call(tagify, "");
              return;
            }

            // Сохраняем количество тегов до добавления
            const tagsBeforeAdd = tagify.value.length;

            // Добавляем тег вручную
            tagify.addTags(inputValue);

            // Проверяем, был ли тег действительно добавлен
            const tagsAfterAdd = tagify.value.length;
            if (tagsBeforeAdd === tagsAfterAdd && tagsAfterAdd >= 5) {
              // Тег не был добавлен из-за лимита
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage(
                    "warning",
                    "Можно добавить не более 5 ключевых запросов"
                  );
                }, 50);
              });
            }

            // Очищаем поле ввода
            inputElement.value = "";
            tagify.input.set.call(tagify, "");
          }
        };

        // Добавляем обработчик в фазе capture, чтобы перехватить до Tagify
        inputElement.addEventListener("keydown", handleKeyDown, {
          capture: true,
        });

        // Сохраняем ссылку для очистки
        tagify._customKeyHandler = handleKeyDown;
        tagify._customInputElement = inputElement;
      }

      // Обработка вставки через контекстное меню
      const handlePaste = (e) => {
        const pastedText = (e.clipboardData || window.clipboardData).getData(
          "text"
        );
        if (pastedText) {
          e.preventDefault();

          // Разделяем по запятым и добавляем теги
          const tags = pastedText
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean);

          if (tags.length === 0) return;

          // Получаем существующие теги
          const existingTags = tagify.value.map((tag) =>
            (typeof tag === "string" ? tag : tag.value || "")
              .trim()
              .toLowerCase()
          );

          // Фильтруем дубликаты и проверяем лимит
          const uniqueTags = tags.filter(
            (tag) => !existingTags.includes(tag.toLowerCase())
          );

          const currentCount = tagify.value.length;
          const availableSlots = 5 - currentCount;

          if (availableSlots <= 0) {
            requestAnimationFrame(() => {
              setTimeout(() => {
                showMessage(
                  "warning",
                  "Можно добавить не более 5 ключевых запросов"
                );
              }, 50);
            });
            return;
          }

          const tagsToAdd = uniqueTags.slice(0, availableSlots);

          if (tagsToAdd.length > 0) {
            const tagsBeforeAdd = tagify.value.length;
            tagify.addTags(tagsToAdd);
            const tagsAfterAdd = tagify.value.length;

            // Если не все теги были добавлены из-за лимита
            if (
              tagsAfterAdd - tagsBeforeAdd < tagsToAdd.length &&
              tagsAfterAdd >= 5
            ) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage(
                    "warning",
                    "Можно добавить не более 5 ключевых запросов"
                  );
                }, 50);
              });
            }
          }

          // Показываем предупреждения
          if (tags.length > uniqueTags.length) {
            requestAnimationFrame(() => {
              setTimeout(() => {
                showMessage(
                  "warning",
                  "Некоторые запросы уже добавлены и были пропущены"
                );
              }, 50);
            });
          }

          if (uniqueTags.length > tagsToAdd.length) {
            requestAnimationFrame(() => {
              setTimeout(() => {
                showMessage(
                  "warning",
                  `Добавлено только ${tagsToAdd.length} из ${uniqueTags.length} запросов. Можно добавить не более 5 ключевых запросов`
                );
              }, 50);
            });
          }
        }
      };

      if (inputElement) {
        inputElement.addEventListener("paste", handlePaste);
        tagify._customPasteHandler = handlePaste;
      }

      // Устанавливаем начальные значения
      if (positionKeywords.length > 0) {
        tagify.addTags(positionKeywords);
      }
    }, 100);

    return () => {
      clearTimeout(initTimer);
      if (tagify) {
        // Удаляем кастомные обработчики
        if (tagify._customKeyHandler && tagify._customInputElement) {
          tagify._customInputElement.removeEventListener(
            "keydown",
            tagify._customKeyHandler,
            { capture: true }
          );
        }
        if (tagify._customPasteHandler && tagify._customInputElement) {
          tagify._customInputElement.removeEventListener(
            "paste",
            tagify._customPasteHandler
          );
        }
        tagify.destroy();
        tagify = null;
      }
      if (positionTagifyRef.current) {
        positionTagifyRef.current = null;
      }
    };
  }, [isPositionsModalOpen]);

  // Синхронизируем Tagify с positionKeywords только при открытии модального окна
  // Убираем positionKeywords из зависимостей, чтобы избежать циклов обновлений
  useEffect(() => {
    if (!isPositionsModalOpen || !positionTagifyRef.current) {
      return;
    }

    // Синхронизируем только один раз при открытии модального окна
    const syncTimer = setTimeout(() => {
      if (!positionTagifyRef.current) return;

      const currentTags = positionTagifyRef.current.value
        .map((tag) => (typeof tag === "string" ? tag : tag.value) || "")
        .filter(Boolean);

      const expectedTags = positionKeywords.filter(Boolean);

      // Синхронизируем только если теги действительно отличаются
      const tagsChanged =
        currentTags.length !== expectedTags.length ||
        currentTags.some(
          (tag, index) => tag.trim() !== expectedTags[index]?.trim()
        );

      if (tagsChanged && expectedTags.length >= 0) {
        positionTagifyRef.current.removeAllTags();
        if (expectedTags.length > 0) {
          positionTagifyRef.current.addTags(expectedTags);
        }
      }
    }, 250);

    return () => clearTimeout(syncTimer);
  }, [isPositionsModalOpen]); // Убираем positionKeywords из зависимостей

  // Инициализация Tagify для поля ввода артикулов конкурентов
  useEffect(() => {
    if (!isCompetitorsModalOpen || !competitorTagifyInputRef.current) {
      return;
    }

    let tagify = null;

    // Небольшая задержка для гарантии, что DOM готов
    const initTimer = setTimeout(() => {
      if (!competitorTagifyInputRef.current) return;

      // Инициализируем Tagify
      tagify = new Tagify(competitorTagifyInputRef.current, {
        placeholder: "Добавьте артикул",
        maxTags: 5,
        dropdown: {
          enabled: 0, // Отключаем выпадающий список
        },
        editTags: false,
        duplicates: false,
        trim: true,
        whitelist: [],
        blacklist: [],
        addTagOnBlur: false, // Не добавлять тег при потере фокуса
        pasteAsTags: false, // Отключаем автоматическую обработку вставки
        transformTag: (tagData) => {
          // Оставляем только цифры
          if (tagData && tagData.value) {
            const originalValue = tagData.value;
            const digitsOnly = originalValue.replace(/\D/g, "").trim();

            // Если после удаления не-цифр значение стало пустым или изменилось (были буквы),
            // возвращаем null, чтобы тег не добавился
            if (!digitsOnly || originalValue !== digitsOnly) {
              return null;
            }

            tagData.value = digitsOnly;
          }
          return tagData;
        },
        validate: (tagData) => {
          // Дополнительная валидация: проверяем, что тег содержит только цифры
          if (tagData && tagData.value) {
            const value = String(tagData.value).trim();
            // Если есть не-цифры или значение пустое, тег невалиден
            if (!value || !/^\d+$/.test(value)) {
              return false;
            }
          }
          return true;
        },
        callbacks: {
          add: (e) => {
            const tags = tagify.value
              .map((tag) => {
                const value = typeof tag === "string" ? tag : tag.value || "";
                return value.replace(/\D/g, "").trim();
              })
              .filter(Boolean);

            const uniqueTags = Array.from(new Set(tags));

            // Проверяем лимит тегов (на случай, если что-то пошло не так)
            if (uniqueTags.length > 5) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Можно добавить не более 5 артикулов");
                }, 50);
              });
              const limitedTags = uniqueTags.slice(0, 5);
              tagify.removeAllTags();
              tagify.addTags(limitedTags);
              setCompetitorSkus(limitedTags);
            } else {
              setCompetitorSkus(uniqueTags);
            }
          },
          remove: (e) => {
            const tags = tagify.value
              .map((tag) => {
                const value = typeof tag === "string" ? tag : tag.value || "";
                return value.replace(/\D/g, "").trim();
              })
              .filter(Boolean);
            setCompetitorSkus(tags);
          },
          invalid: (e) => {
            // Срабатывает, когда тег не может быть добавлен (лимит, дубликат, невалидный и т.д.)
            const reason = e.detail?.message || "";
            const tagValue = e.detail?.data?.value || "";

            // Проверяем, содержит ли тег буквы
            if (tagValue && /[a-zA-Zа-яА-Я]/.test(tagValue)) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage(
                    "warning",
                    "Артикул должен содержать только цифры"
                  );
                }, 50);
              });
              return;
            }

            if (reason.includes("max") || tagify.value.length >= 5) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Можно добавить не более 5 артикулов");
                }, 50);
              });
            }
          },
        },
      });

      competitorTagifyRef.current = tagify;

      // Переопределяем обработку ввода, чтобы теги добавлялись только по Enter
      const inputElement = tagify.input.element;
      if (inputElement) {
        const handleKeyDown = (e) => {
          // Разрешаем только Enter для добавления тега
          if (e.key === "Enter" || e.keyCode === 13) {
            const originalValue = inputElement.value.trim();
            const inputValue = originalValue.replace(/\D/g, "").trim();

            // Если значение пустое или содержит только буквы, не добавляем тег
            if (!inputValue) {
              e.preventDefault();
              e.stopPropagation();
              if (originalValue && /[a-zA-Zа-яА-Я]/.test(originalValue)) {
                requestAnimationFrame(() => {
                  setTimeout(() => {
                    showMessage(
                      "warning",
                      "Артикул должен содержать только цифры"
                    );
                  }, 50);
                });
              }
              inputElement.value = "";
              tagify.input.set.call(tagify, "");
              return;
            }

            // Проверяем лимит перед добавлением
            if (tagify.value.length >= 5) {
              e.preventDefault();
              e.stopPropagation();
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Можно добавить не более 5 артикулов");
                }, 50);
              });
              return;
            }

            // Предотвращаем стандартное поведение Tagify
            e.preventDefault();
            e.stopPropagation();

            // Проверяем, не является ли тег дубликатом
            const existingTags = tagify.value.map((tag) =>
              (typeof tag === "string" ? tag : tag.value || "")
                .replace(/\D/g, "")
                .trim()
                .toLowerCase()
            );
            if (existingTags.includes(inputValue.toLowerCase())) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Этот артикул уже добавлен");
                }, 50);
              });
              inputElement.value = "";
              tagify.input.set.call(tagify, "");
              return;
            }

            // Сохраняем количество тегов до добавления
            const tagsBeforeAdd = tagify.value.length;

            // Добавляем тег вручную
            tagify.addTags(inputValue);

            // Проверяем, был ли тег действительно добавлен
            const tagsAfterAdd = tagify.value.length;
            if (tagsBeforeAdd === tagsAfterAdd && tagsAfterAdd >= 5) {
              // Тег не был добавлен из-за лимита
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Можно добавить не более 5 артикулов");
                }, 50);
              });
            }

            // Очищаем поле ввода
            inputElement.value = "";
            tagify.input.set.call(tagify, "");
          }
        };

        // Добавляем обработчик в фазе capture, чтобы перехватить до Tagify
        inputElement.addEventListener("keydown", handleKeyDown, {
          capture: true,
        });

        // Сохраняем ссылку для очистки
        tagify._customKeyHandler = handleKeyDown;
        tagify._customInputElement = inputElement;
      }

      // Обработка вставки через контекстное меню
      const handlePaste = (e) => {
        const pastedText = (e.clipboardData || window.clipboardData).getData(
          "text"
        );
        if (pastedText) {
          e.preventDefault();

          // Разделяем по запятым и оставляем только цифры
          const tags = pastedText
            .split(",")
            .map((tag) => tag.replace(/\D/g, "").trim())
            .filter(Boolean);

          if (tags.length === 0) return;

          // Получаем существующие теги
          const existingTags = tagify.value.map((tag) =>
            (typeof tag === "string" ? tag : tag.value || "")
              .replace(/\D/g, "")
              .trim()
              .toLowerCase()
          );

          // Фильтруем дубликаты и проверяем лимит
          const uniqueTags = tags.filter(
            (tag) => !existingTags.includes(tag.toLowerCase())
          );

          const currentCount = tagify.value.length;
          const availableSlots = 5 - currentCount;

          if (availableSlots <= 0) {
            requestAnimationFrame(() => {
              setTimeout(() => {
                showMessage("warning", "Можно добавить не более 5 артикулов");
              }, 50);
            });
            return;
          }

          const tagsToAdd = uniqueTags.slice(0, availableSlots);

          if (tagsToAdd.length > 0) {
            const tagsBeforeAdd = tagify.value.length;
            tagify.addTags(tagsToAdd);
            const tagsAfterAdd = tagify.value.length;

            // Если не все теги были добавлены из-за лимита
            if (
              tagsAfterAdd - tagsBeforeAdd < tagsToAdd.length &&
              tagsAfterAdd >= 5
            ) {
              requestAnimationFrame(() => {
                setTimeout(() => {
                  showMessage("warning", "Можно добавить не более 5 артикулов");
                }, 50);
              });
            }
          }

          // Показываем предупреждения
          if (tags.length > uniqueTags.length) {
            requestAnimationFrame(() => {
              setTimeout(() => {
                showMessage(
                  "warning",
                  "Некоторые артикулы уже добавлены и были пропущены"
                );
              }, 50);
            });
          }

          if (uniqueTags.length > tagsToAdd.length) {
            requestAnimationFrame(() => {
              setTimeout(() => {
                showMessage(
                  "warning",
                  `Добавлено только ${tagsToAdd.length} из ${uniqueTags.length} артикулов. Можно добавить не более 5 артикулов`
                );
              }, 50);
            });
          }
        }
      };

      if (inputElement) {
        inputElement.addEventListener("paste", handlePaste);
        tagify._customPasteHandler = handlePaste;
      }

      // Устанавливаем начальные значения
      if (competitorSkus.length > 0) {
        tagify.addTags(competitorSkus);
      }
    }, 100);

    return () => {
      clearTimeout(initTimer);
      if (tagify) {
        // Удаляем кастомные обработчики
        if (tagify._customKeyHandler && tagify._customInputElement) {
          tagify._customInputElement.removeEventListener(
            "keydown",
            tagify._customKeyHandler,
            { capture: true }
          );
        }
        if (tagify._customPasteHandler && tagify._customInputElement) {
          tagify._customInputElement.removeEventListener(
            "paste",
            tagify._customPasteHandler
          );
        }
        tagify.destroy();
        tagify = null;
      }
      if (competitorTagifyRef.current) {
        competitorTagifyRef.current = null;
      }
    };
  }, [isCompetitorsModalOpen]);

  // Синхронизируем Tagify конкурентов с competitorSkus только при открытии модального окна
  useEffect(() => {
    if (!isCompetitorsModalOpen || !competitorTagifyRef.current) {
      return;
    }

    // Синхронизируем только один раз при открытии модального окна
    const syncTimer = setTimeout(() => {
      if (!competitorTagifyRef.current) return;

      const currentTags = competitorTagifyRef.current.value
        .map((tag) => (typeof tag === "string" ? tag : tag.value) || "")
        .map((tag) => tag.replace(/\D/g, "").trim())
        .filter(Boolean);

      const expectedTags = competitorSkus
        .map((tag) => tag.replace(/\D/g, "").trim())
        .filter(Boolean);

      // Синхронизируем только если теги действительно отличаются
      const tagsChanged =
        currentTags.length !== expectedTags.length ||
        currentTags.some(
          (tag, index) => tag.trim() !== expectedTags[index]?.trim()
        );

      if (tagsChanged && expectedTags.length >= 0) {
        competitorTagifyRef.current.removeAllTags();
        if (expectedTags.length > 0) {
          competitorTagifyRef.current.addTags(expectedTags);
        }
      }
    }, 250);

    return () => clearTimeout(syncTimer);
  }, [isCompetitorsModalOpen]);

  const handleOpenCompetitorsModal = async (row) => {
    // Проверяем привязку Telegram перед открытием модального окна
    const hasTelegram = await checkTelegramBinding();
    if (!hasTelegram) {
      return;
    }

    setActiveCompetitorsRow(row);
    const existingSkus = Array.isArray(row?.competitors_sku)
      ? row.competitors_sku
          .map((value) => {
            if (typeof value === "number" && Number.isFinite(value)) {
              return value.toString();
            }
            if (typeof value === "string") {
              return value.trim();
            }
            return "";
          })
          .filter((value) => value.length > 0)
      : [];

    setCompetitorSkus(existingSkus.slice(0, 5));
    setIsCompetitorsModalOpen(true);
  };

  const handleCloseCompetitorsModal = () => {
    setIsCompetitorsModalOpen(false);
    setActiveCompetitorsRow(null);
    setCompetitorSkus([]);
  };

  const handlePositionKeywordsChange = (values) => {
    const sanitized = (values || [])
      .map((value) => (typeof value === "string" ? value.trim() : ""))
      .filter(Boolean);
    const uniqueKeywords = Array.from(new Set(sanitized));

    if (uniqueKeywords.length > 5) {
      showMessage("warning", "Можно добавить не более 5 ключевых запросов");
    }

    setPositionKeywords(uniqueKeywords.slice(0, 5));
  };

  const handleCompetitorSkusChange = (values) => {
    const sanitized = (values || [])
      .map((value) => {
        if (typeof value === "number" && Number.isFinite(value)) {
          return value.toString();
        }
        if (typeof value === "string") {
          return value.replace(/\D/g, "");
        }
        return "";
      })
      .map((value) => value.trim())
      .filter((value) => value.length > 0);

    const uniqueSkus = Array.from(new Set(sanitized));

    if (uniqueSkus.length > 5) {
      showMessage("warning", "Можно добавить не более 5 артикулов");
    }

    setCompetitorSkus(uniqueSkus.slice(0, 5));
  };

  const handlePositionsModalSave = async () => {
    if (!activePositionRow) return;

    // Получаем актуальные значения из Tagify, если он инициализирован
    let keywordsToSave = positionKeywords;
    if (positionTagifyRef.current) {
      const tagsFromTagify = positionTagifyRef.current.value
        .map((tag) => (typeof tag === "string" ? tag : tag.value || "").trim())
        .filter(Boolean);
      if (tagsFromTagify.length > 0) {
        keywordsToSave = tagsFromTagify;
      }
    }

    const normalizedKeywords = Array.from(
      new Set(
        keywordsToSave
          .map((key) => (typeof key === "string" ? key.trim() : ""))
          .filter((key) => key.length > 0)
      )
    ).slice(0, 5);

    const payload = {
      vendor_code: activePositionRow.article,
      focus_keys: normalizedKeywords,
    };

    setIsSavingFocusKeys(true);
    try {
      await axios.patch(monitoringUrl, payload, {
        headers: { Authorization: token },
      });

      setCardData((prev) =>
        prev.map((item) =>
          item.article === activePositionRow.article
            ? { ...item, focus_keys: normalizedKeywords }
            : item
        )
      );
      setActivePositionRow((prev) =>
        prev ? { ...prev, focus_keys: normalizedKeywords } : prev
      );
      setPositionKeywords(normalizedKeywords);

      await getCardData();
      showMessage("success", "Ключевые запросы сохранены");
      handleClosePositionsModal();
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(error, "Не удалось сохранить ключевые запросы")
      );
    } finally {
      setIsSavingFocusKeys(false);
    }
  };

  const handleCompetitorsModalSave = async () => {
    if (!activeCompetitorsRow) return;

    // Получаем актуальные значения из Tagify, если он инициализирован
    let skusToSave = competitorSkus;
    if (competitorTagifyRef.current) {
      const tagsFromTagify = competitorTagifyRef.current.value
        .map((tag) =>
          (typeof tag === "string" ? tag : tag.value || "")
            .replace(/\D/g, "")
            .trim()
        )
        .filter(Boolean);
      if (tagsFromTagify.length > 0) {
        skusToSave = tagsFromTagify;
      }
    }

    const normalizedSkus = Array.from(
      new Set(
        skusToSave
          .map((value) => {
            if (typeof value === "number" && Number.isFinite(value)) {
              return value.toString();
            }
            if (typeof value === "string") {
              return value.replace(/\D/g, "").trim();
            }
            return "";
          })
          .filter((value) => value.length > 0)
      )
    ).slice(0, 5);

    const payload = {
      vendor_code: activeCompetitorsRow.article,
      competitors_sku: normalizedSkus,
    };

    setIsSavingCompetitors(true);
    try {
      await axios.patch(monitoringUrl, payload, {
        headers: { Authorization: token },
      });

      setCardData((prev) =>
        prev.map((item) =>
          item.article === activeCompetitorsRow.article
            ? { ...item, competitors_sku: normalizedSkus }
            : item
        )
      );
      setActiveCompetitorsRow((prev) =>
        prev ? { ...prev, competitors_sku: normalizedSkus } : prev
      );
      setCompetitorSkus(normalizedSkus.map((value) => value.toString()));

      await getCardData();
      showMessage("success", "Изменения сохранены");
      handleCloseCompetitorsModal();
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(error, "Не удалось сохранить изменения")
      );
    } finally {
      setIsSavingCompetitors(false);
    }
  };

  const columns = [
    {
      key: "info",
      titleCentered: false,
      title: (
        <div className="h-[37.55px] flex items-center justify-center">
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
            title={
              <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                {labels.main}
              </div>
            }
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                fill="#3F6BE8"
              />
            </svg>
          </Tooltip>
        </div>
      ),
      cellClassName: "min-w-[60px] !px-4",
      render: (value, row) => (
        <Checkbox
          checked={
            row.positions &&
            row.conversions &&
            row.orders &&
            row.competitors &&
            row.rec_shelves &&
            row.advertising
          }
          onChange={() => handleToggleAll(row)}
        />
      ),
    },
    {
      key: "photo",
      titleCentered: false,
      title: <div className="text-[12px] font-bold text-[#6C7A99]">Фото</div>,
      cellClassName: "min-w-[22px]",
      render: (value) =>
        value ? (
          <img src={value} alt="" className="w-[26px] h-[31px] rounded-[4px]" />
        ) : null,
    },
    {
      key: "article",
      titleCentered: false,
      title: (
        <div className="text-[12px] font-bold text-[#6C7A99]">Артикул</div>
      ),
      cellClassName: "min-w-[86px]",
      render: (value) => (
        <div className="text-[12px] text-[#3F6BE8] underline">{value}</div>
      ),
    },
    {
      key: "positions",
      titleCentered: false,
      title: (
        <div className="flex flex-row-reverse items-center gap-2">
          <div className="h-[37.55px] flex items-center justify-center">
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
              title={
                <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                  {labels.position}
                </div>
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                  fill="#3F6BE8"
                />
              </svg>
            </Tooltip>
          </div>
          <div className="text-[12px] font-bold text-[#6C7A99]">Позиции</div>
        </div>
      ),
      cellClassName: "min-w-[136px]",
      render: (value, row) => (
        <div className="flex items-center gap-4">
          <Checkbox
            checked={value}
            onChange={() => handleToggle(row, "positions")}
          />
          <div
            className="cursor-pointer"
            onClick={() => handleOpenPositionsModal(row)}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 13 13"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M0 12.3744H2.65156L12.3744 2.65156L9.7225 0L0 9.72281V12.3744Z"
                fill={row?.focus_keys?.length > 0 ? "#3f6be8" : "#6C7A99"}
              />
            </svg>
          </div>
        </div>
      ),
    },
    {
      key: "conversions",
      titleCentered: false,
      title: (
        <div className="flex flex-row-reverse items-center gap-2">
          <div className="h-[37.55px] flex items-center justify-center">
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
              title={
                <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                  {labels.conversion}
                </div>
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                  fill="#3F6BE8"
                />
              </svg>
            </Tooltip>
          </div>
          <div className="text-[12px] font-bold text-[#6C7A99]">Конверсии</div>
        </div>
      ),
      cellClassName: "min-w-[136px]",
      render: (value, row) => (
        <Checkbox
          checked={value}
          onChange={() => handleToggle(row, "conversions")}
        />
      ),
    },
    {
      key: "orders",
      titleCentered: false,
      title: (
        <div className="flex flex-row-reverse items-center gap-2">
          <div className="h-[37.55px] flex items-center justify-center">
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
              title={
                <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                  {labels.orders}
                </div>
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                  fill="#3F6BE8"
                />
              </svg>
            </Tooltip>
          </div>
          <div className="text-[12px] font-bold text-[#6C7A99]">Заказы</div>
        </div>
      ),
      cellClassName: "min-w-[136px]",
      render: (value, row) => (
        <Checkbox
          checked={value}
          onChange={() => handleToggle(row, "orders")}
        />
      ),
    },
    {
      key: "competitors",
      titleCentered: false,
      title: (
        <div className="flex flex-row-reverse items-center gap-2">
          <div className="h-[37.55px] flex items-center justify-center">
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
              title={
                <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                  {labels.competitors}
                </div>
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                  fill="#3F6BE8"
                />
              </svg>
            </Tooltip>
          </div>
          <div className="text-[12px] font-bold text-[#6C7A99]">Конкуренты</div>
        </div>
      ),
      cellClassName: "min-w-[136px]",
      render: (value, row) => (
        <div className="flex items-center gap-4">
          <Checkbox
            checked={value}
            onChange={() => handleToggle(row, "competitors")}
          />
          <div
            className="cursor-pointer"
            onClick={() => handleOpenCompetitorsModal(row)}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 13 13"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M0 12.3744H2.65156L12.3744 2.65156L9.7225 0L0 9.72281V12.3744Z"
                fill={row?.competitors_sku?.length > 0 ? "#3f6be8" : "#6C7A99"}
              />
            </svg>
          </div>
        </div>
      ),
    },
    {
      key: "rec_shelves",
      titleCentered: false,
      title: (
        <div className="flex flex-row-reverse items-center gap-2">
          <div className="h-[37.55px] flex items-center justify-center">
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
              title={
                <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                  {labels.shelf}
                </div>
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                  fill="#3F6BE8"
                />
              </svg>
            </Tooltip>
          </div>
          <div className="text-[12px] font-bold text-[#6C7A99]">Рек. полки</div>
        </div>
      ),
      cellClassName: "min-w-[136px]",
      render: (value, row) => (
        <Checkbox
          checked={value}
          onChange={() => handleToggle(row, "rec_shelves")}
        />
      ),
    },
    {
      key: "advertising",
      titleCentered: false,
      title: (
        <div className="flex flex-row-reverse items-center gap-2">
          <div className="h-[37.55px] flex items-center justify-center">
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
              title={
                <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                  {labels.advert}
                </div>
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.1 13.5H9.89999V8.1H8.1V13.5ZM8.99999 6.3C9.25499 6.3 9.46889 6.2136 9.64169 6.0408C9.81449 5.868 9.90059 5.6544 9.89999 5.4C9.89939 5.1456 9.81299 4.932 9.64079 4.7592C9.46859 4.5864 9.25499 4.5 8.99999 4.5C8.745 4.5 8.53139 4.5864 8.35919 4.7592C8.187 4.932 8.1006 5.1456 8.1 5.4C8.0994 5.6544 8.1858 5.8683 8.35919 6.0417C8.53259 6.2151 8.74619 6.3012 8.99999 6.3ZM8.99999 18C7.755 18 6.585 17.7636 5.49 17.2908C4.395 16.818 3.4425 16.1769 2.6325 15.3675C1.8225 14.5581 1.1814 13.6056 0.709201 12.51C0.237001 11.4144 0.000601139 10.2444 1.13924e-06 9C-0.00059886 7.7556 0.235801 6.5856 0.709201 5.49C1.1826 4.3944 1.8237 3.4419 2.6325 2.6325C3.4413 1.8231 4.3938 1.182 5.49 0.7092C6.5862 0.2364 7.7562 0 8.99999 0C10.2438 0 11.4138 0.2364 12.51 0.7092C13.6062 1.182 14.5587 1.8231 15.3675 2.6325C16.1763 3.4419 16.8177 4.3944 17.2917 5.49C17.7657 6.5856 18.0018 7.7556 18 9C17.9982 10.2444 17.7618 11.4144 17.2908 12.51C16.8198 13.6056 16.1787 14.5581 15.3675 15.3675C14.5563 16.1769 13.6038 16.8183 12.51 17.2917C11.4162 17.7651 10.2462 18.0012 8.99999 18Z"
                  fill="#3F6BE8"
                />
              </svg>
            </Tooltip>
          </div>
          <div className="text-[12px] font-bold text-[#6C7A99]">Реклама</div>
        </div>
      ),
      cellClassName: "min-w-[136px]",
      render: (value, row) => (
        <Checkbox
          checked={value}
          onChange={() => handleToggle(row, "advertising")}
        />
      ),
    },
  ];

  // Обработчики для изменения пагинации
  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Сбрасываем на первую страницу при изменении количества элементов
  }, []);

  // Мемоизируем объект пагинации, чтобы он не пересоздавался при каждом рендере
  const paginationConfig = useMemo(
    () => ({
      currentPage,
      itemsPerPage,
      onPageChange: handlePageChange,
      onItemsPerPageChange: handleItemsPerPageChange,
    }),
    [currentPage, itemsPerPage, handlePageChange, handleItemsPerPageChange]
  );

  return (
    <div className="flex flex-col gap-4 mb-[80px]">
      <CardBody>
        <div className="flex items-center gap-3 mb-[15px]">
          <div className="flex flex-col gap-3 min-[560px]:flex-row w-full">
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
            <div className="flex items-center gap-3 w-full">
              <div className="flex-1 min-[560px]:max-w-[303px]">
                <MultiSelectArticle
                  allowGroups={false}
                  value={query}
                  width="100%"
                  onChange={(values) => setQuery(values)}
                  placeholder="Поиск..."
                />
              </div>
              <InstructionButton
                className="max-[410px]:w-full block max-[1300px]:!hidden"
                style={{ height: "36px" }}
              />
            </div>
          </div>
        </div>
        <DataTable
          isDashboardTable={true}
          data={cardData}
          columns={columns}
          pagination={paginationConfig}
          actionButtons={true}
          loading={loading}
        />
        <Modal
          isOpen={isPositionsModalOpen}
          onClose={handleClosePositionsModal}
          title="Мониторинг позиций"
          className="max-w-[480px] w-full"
        >
          <div className="flex flex-col gap-2 pt-2">
            {activePositionRow?.article && (
              <div className="text-[12px] text-[#1F2433]">
                Артикул:{" "}
                <span className="text-[#3F6BE8]">
                  {activePositionRow.article}
                </span>
              </div>
            )}
            <div className="flex flex-col gap-0">
              <div className="text-[12px] text-[#1F2433]">
                Введите ключевые запросы для мониторинга
              </div>
              <div className="text-[12px] text-[#6C7A99]">
                После ввода ключевого запроса нажмите "Enter"
              </div>
            </div>
            <div className="w-full">
              <input
                ref={positionTagifyInputRef}
                type="text"
                className="w-full"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handlePositionsModalSave}
                className="cursor-pointer flex items-center justify-center rounded-[8px] bg-[#3F6BE8] px-4 py-2 text-[14px] text-white transition duration-200 hover:bg-[#2E58D4]"
              >
                {isSavingFocusKeys ? "Сохранение..." : "Сохранить"}
              </button>
            </div>
          </div>
        </Modal>
        <Modal
          isOpen={isCompetitorsModalOpen}
          onClose={handleCloseCompetitorsModal}
          title="Мониторинг конкурентов"
          className="max-w-[480px] w-full"
        >
          <div className="flex flex-col gap-2 pt-2">
            {activeCompetitorsRow?.article && (
              <div className="text-[12px] text-[#1F2433]">
                Артикул:{" "}
                <span className="text-[#3F6BE8]">
                  {activeCompetitorsRow.article}
                </span>
              </div>
            )}
            <div className="flex flex-col gap-0">
              <div className="text-[12px] text-[#1F2433]">
                Введите артикулы конкурентов для мониторинга
              </div>
              <div className="text-[12px] text-[#6C7A99]">
                После ввода значения нажмите "Enter"
              </div>
            </div>
            <div className="w-full">
              <input
                ref={competitorTagifyInputRef}
                type="text"
                className="w-full"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleCompetitorsModalSave}
                className="cursor-pointer flex items-center justify-center rounded-[8px] bg-[#3F6BE8] px-4 py-2 text-[14px] text-white transition duration-200 hover:bg-[#2E58D4]"
              >
                {isSavingCompetitors ? "Сохранение..." : "Сохранить"}
              </button>
            </div>
          </div>
        </Modal>
      </CardBody>
    </div>
  );
};
