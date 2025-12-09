import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import DataTable from "../DataTable/DataTable";
import PLUS_ICON from "../../assets/icons/plus.svg";
import EDIT_ICON from "../../assets/icons/edit.svg";
import DELETE_ICON from "../../assets/icons/trash.svg";
import { CardBody } from "../CardBody/CardBody";
import Modal from "../Modal";
import Input from "../Input";
import Button from "../Button";
import UniversalInput from "../UniversalInput/UniversalInput";
import { showMessage } from "../../utils/notify";
import { Tooltip, Checkbox, Spin } from "antd";
import { useOnboarding } from "../../hooks/use-onboarding";
import { useOnboardingContext } from "../../providers/OnboardingContext";
import { shopsSteps, tableSteps } from "../../config/steps";
import { waitForElement } from "../../utils/wait";
import StoreHelpImg from "../../assets/store_help_img4.jpg";
import InfoModal from "../InfoModal";
import InstructionButton from "../InstructionButton/InstructionButton";

export const StoreManagement = ({
  initialShopsData = [],
  canAddShop = true,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isManagersModalOpen, setIsManagersModalOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [editingShop, setEditingShop] = useState(null);
  const [editApiKey, setEditApiKey] = useState("");
  const [currentShop, setCurrentShop] = useState(null);
  const [selectedManagers, setSelectedManagers] = useState([]);
  const [newManagerInput, setNewManagerInput] = useState("");
  const [shopManagers, setShopManagers] = useState([]);
  const [isLoadingManagers, setIsLoadingManagers] = useState(false);
  const [isCreatingShop, setIsCreatingShop] = useState(false);
  const [isAddingManager, setIsAddingManager] = useState(false);
  const [isSavingManagers, setIsSavingManagers] = useState(false);
  const [isDeleteShopModalOpen, setIsDeleteShopModalOpen] = useState(false);
  const [shopIdToDelete, setShopIdToDelete] = useState(null);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const { start: startStepsShop } = useOnboarding(shopsSteps, "shopsSteps");
  const { start: startStepsTable } = useOnboarding(tableSteps, "tableSteps");
  const { completedSteps } = useOnboardingContext();

  // Создание мокового магазина для показа подсказок (мемоизируем, чтобы не создавать каждый раз)
  const mockShop = useMemo(
    () => ({
      id: "mock-shop-tutorial",
      shop_name: "Магазин",
      api_key: "API-ключ",
      month_revenue: 1500000,
      stats: {
        analytics: true,
        content: true,
        stats: true,
        advert: true,
        supplies: true,
      },
      managers: {
        count: 3,
        items: [
          {
            id: 1,
            name: "Иван Иванов",
            email: "ivan@example.com",
            phone: "+7 (999) 123-45-67",
            tg_login: "ivanov",
          },
        ],
      },
    }),
    []
  );

  // Проверяем, нужно ли показывать моковый магазин
  // Моковый магазин показывается ВСЕГДА, пока курс не пройден (независимо от наличия реальных магазинов)
  const shouldShowMockShop = useMemo(() => {
    const isTutorialCompleted =
      completedSteps && completedSteps.tableSteps === true;
    // Показываем моковый магазин только если курс не пройден
    return !isTutorialCompleted;
  }, [completedSteps]);

  useEffect(() => {
    const hasRealShops =
      initialShopsData &&
      Array.isArray(initialShopsData) &&
      initialShopsData.length > 0;

    if (shouldShowMockShop) {
      // Если показываем моковый магазин, нужно дождаться его рендера в DOM
      // Ждем появления первого элемента таблицы перед запуском подсказок
      waitForElement("#id-column-0", 5000)
        .then(() => {
          startStepsTable();
        })
        .catch((err) => {
          console.warn(
            "Не удалось дождаться появления таблицы для подсказок:",
            err.message
          );
          // Пробуем запустить подсказки с задержкой, если элемент не найден
          setTimeout(() => {
            startStepsTable();
          }, 500);
        });
    } else {
      // Курс пройден - запускаем подсказки в зависимости от наличия магазинов
      if (!hasRealShops) {
        // Если нет магазинов и курс пройден, запускаем подсказки для добавления магазина
        startStepsShop();
      } else {
        // Если есть реальные магазины, запускаем подсказки для таблицы
        waitForElement("#id-column-0", 5000)
          .then(() => {
            startStepsTable();
          })
          .catch((err) => {
            console.warn(
              "Не удалось дождаться появления таблицы для подсказок:",
              err.message
            );
            setTimeout(() => {
              startStepsTable();
            }, 500);
          });
      }
    }
  }, [shouldShowMockShop, initialShopsData, startStepsTable, startStepsShop]);

  // Вспомогательная функция для извлечения ID пользователя из localStorage.userInfo
  const getUserIdFromStorage = () => {
    try {
      const userInfo = localStorage.getItem("userInfo");
      if (!userInfo) return null;
      const parsed = JSON.parse(userInfo);
      return parsed?.id ?? null;
    } catch (e) {
      return null;
    }
  };

  // Получить токен авторизации
  const getAuthToken = () => {
    return (
      localStorage.getItem("authToken") || localStorage.getItem("token") || ""
    );
  };

  // Проверить, привязана ли почта у пользователя
  const checkEmailLinked = async () => {
    try {
      const token = getAuthToken();
      const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/users/profile`;

      const response = await axios.get(baseUrl, {
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
      });

      const userEmail = response?.data?.email;
      return !!userEmail; // Возвращаем true, если почта привязана
    } catch (error) {
      console.error("Error checking email:", error);
      return false; // В случае ошибки считаем, что почта не привязана
    }
  };

  // Проверить, подтвержден ли API ключ (хотя бы одна из статистик включена)
  const isApiKeyVerified = (shop) => {
    const stats = shop.stats || {};
    return !!(
      stats.analytics ||
      stats.content ||
      stats.stats ||
      stats.advert ||
      stats.supplies
    );
  };

  const [shopsData, setShopsData] = useState(initialShopsData);

  // Обновляем shopsData при изменении initialShopsData
  useEffect(() => {
    setShopsData(initialShopsData);
  }, [initialShopsData]);

  // Фильтруем магазины для отображения: исключаем те, у которых api_key === "-"
  // В localStorage сохраняются все магазины без изменений
  // Во время обучения показываем ТОЛЬКО моковый магазин, после обучения - только реальные
  const filteredShopsData = useMemo(() => {
    // Если курс не пройден, показываем ТОЛЬКО моковый магазин
    if (shouldShowMockShop) {
      return [mockShop];
    }

    // Если курс пройден, показываем только реальные магазины
    if (!Array.isArray(shopsData)) {
      return [];
    }

    return shopsData.filter((shop) => shop.api_key !== "-");
  }, [shopsData, shouldShowMockShop, mockShop]);

  // Добавить магазин
  const handleAddShop = async () => {
    if (!apiKey.trim()) {
      showMessage("error", "Введите API ключ", {
        key: "addShop",
      });
      return;
    }

    const userId = getUserIdFromStorage();
    if (!userId) {
      showMessage("error", "Не удалось получить данные пользователя", {
        key: "addShop",
      });
      return;
    }

    setIsCreatingShop(true);
    const token = getAuthToken();
    const addedApiKey = apiKey.trim();

    // Сохраняем исходный список магазинов для определения нового
    const previousShopIds = new Set(shopsData.map((shop) => shop.id));

    try {
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/shops/self`;

      // МОК: "123" = успех, "test" = ошибка
      let response;
      if (addedApiKey === "test_success" || addedApiKey === "test_error") {
        const isSuccess = addedApiKey === "test_success";
        response = {
          data: {
            shops: [
              ...shopsData,
              {
                id: Date.now(),
                shop_name: `Мок (${isSuccess ? "успех" : "ошибка"})`,
                api_key: addedApiKey,
                stats: {
                  analytics: isSuccess,
                  content: isSuccess,
                  stats: isSuccess,
                  advert: isSuccess,
                  supplies: isSuccess,
                },
              },
            ],
          },
        };
      } else {
        response = await axios.post(
          baseUrl,
          {
            user_id: userId,
            api_key: addedApiKey,
          },
          {
            headers: {
              Authorization: token,
              "Content-Type": "application/json",
            },
            params: {
              user_id: userId,
            },
          }
        );
      }

      // Обновить локальное состояние данными из ответа
      let updatedShops = [];
      if (response.data?.shops && Array.isArray(response.data.shops)) {
        updatedShops = response.data.shops;
        setShopsData(updatedShops);
      } else {
        // Если ответ не содержит данных, перезагрузить список магазинов
        const fetchResponse = await axios.get(baseUrl, {
          headers: {
            Authorization: token,
            "Content-Type": "application/json",
          },
          params: {
            user_id: userId,
          },
        });

        if (
          fetchResponse.data?.shops &&
          Array.isArray(fetchResponse.data.shops)
        ) {
          updatedShops = fetchResponse.data.shops;
          setShopsData(updatedShops);
        } else {
          setShopsData([]);
        }
      }

      // Сохраняем обновленные данные в localStorage в формате, совместимом с ShopContext
      if (updatedShops.length > 0) {
        const formattedShops = updatedShops.map((shop) => ({
          ...shop,
          name: shop.shop_name || shop.name || "",
          id: shop.id,
        }));
        localStorage.setItem("shops", JSON.stringify(formattedShops));
      }

      setApiKey("");
      setIsModalOpen(false);

      // Находим добавленный магазин: либо по API ключу, либо по ID (которого не было в исходном списке)
      const addedShop =
        updatedShops.find((shop) => shop.api_key === addedApiKey) ||
        updatedShops.find((shop) => !previousShopIds.has(shop.id));

      if (addedShop) {
        // Проверяем метрики добавленного магазина
        const stats = addedShop.stats || {};
        const hasInvalidMetrics =
          !stats.analytics ||
          !stats.content ||
          !stats.stats ||
          !stats.advert ||
          !stats.supplies;

        if (hasInvalidMetrics) {
          // Если хотя бы одна метрика false, показываем модальное окно с ошибкой
          // showMessage(
          //   "error",
          //   "Добавлен неправильный ключ. Для сбора всей необходимой информации необходимо перевыпустить ключ и подключить заново",
          //   { key: "addShop" }
          // );
          setIsErrorModalOpen(true);
        } else {
          // Если все метрики true, показываем обычное информационное модальное окно
          // showMessage(
          //   "success",
          //   "Магазин добавлен. Сбор данных может занимать до 12 часов",
          //   { key: "addShop" }
          // );
          setIsInfoModalOpen(true);
        }
      }

      // Отправляем событие для обновления уведомлений
      window.dispatchEvent(new CustomEvent("shopUpdated"));
    } catch (error) {
      console.error("Error adding shop:", error);
      const errorMessage =
        error.response?.data?.detail || "Не удалось добавить магазин";
      showMessage("error", errorMessage, {
        key: "addShop",
      });
    } finally {
      setIsCreatingShop(false);
    }
  };

  const handleDeleteShop = async (id) => {
    // Защита от удаления мокового магазина
    if (id === "mock-shop-tutorial") {
      showMessage("error", "Это демонстрационный магазин для обучения", {
        key: "deleteShop",
      });
      return;
    }

    const userId = getUserIdFromStorage();
    if (!userId || !id) {
      showMessage("error", "Не удалось получить данные для удаления", {
        key: "deleteShop",
      });
      return;
    }

    const token = getAuthToken();

    try {
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/shops/${id}`;

      await axios.delete(baseUrl, {
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        params: {
          user_id: userId,
          shop_id: id,
        },
      });

      // Удалить магазин из локального состояния только после успешного удаления
      const updatedShops = shopsData.filter((shop) => shop.id !== id);
      setShopsData(updatedShops);

      // Обновляем localStorage
      const formattedShops = updatedShops.map((shop) => ({
        ...shop,
        name: shop.shop_name || shop.name || "",
        id: shop.id,
      }));
      localStorage.setItem("shops", JSON.stringify(formattedShops));

      showMessage("success", "Магазин удален", { key: "deleteShop" });

      // Отправляем событие для обновления уведомлений
      window.dispatchEvent(new CustomEvent("shopUpdated"));
    } catch (error) {
      console.error("Error deleting shop:", error);
      const errorMessage =
        error.response?.data?.detail || "Не удалось удалить магазин";
      showMessage("error", errorMessage, {
        key: "deleteShop",
      });
    }
  };

  const openDeleteShopModal = (id) => {
    setShopIdToDelete(id);
    setIsDeleteShopModalOpen(true);
  };

  const closeDeleteShopModal = () => {
    setIsDeleteShopModalOpen(false);
    setShopIdToDelete(null);
  };

  const handleConfirmDeleteShop = async () => {
    if (!shopIdToDelete) return;

    await handleDeleteShop(shopIdToDelete);
    closeDeleteShopModal();
  };

  const handleEditShop = (shop) => {
    // Защита от редактирования мокового магазина
    if (shop.id === "mock-shop-tutorial") {
      showMessage("error", "Это демонстрационный магазин для обучения", {
        key: "editShop",
      });
      return;
    }

    setEditingShop(shop);
    setEditApiKey(shop.api_key);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editApiKey.trim() || !editingShop) {
      showMessage("error", "Введите API ключ", {
        key: "editShop",
      });
      return;
    }

    const userId = getUserIdFromStorage();
    if (!userId || !editingShop?.id) {
      showMessage("error", "Не удалось получить данные для обновления", {
        key: "editShop",
      });
      return;
    }

    const token = getAuthToken();

    try {
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/shops/self/${editingShop.id}`;

      const response = await axios.put(
        baseUrl,
        {
          api_key: editApiKey.trim(),
        },
        {
          headers: {
            Authorization: token,
            "Content-Type": "application/json",
          },
          params: {
            user_id: userId,
            shop_id: editingShop.id,
          },
        }
      );

      // Обновить локальное состояние данными ответа
      const updatedShop = response.data;
      let updatedShops = shopsData;
      if (updatedShop) {
        updatedShops = shopsData.map((shop) =>
          shop.id === editingShop.id ? updatedShop : shop
        );
        setShopsData(updatedShops);
      }

      // Обновить данные о магазине после редактирования (без показа сообщений)
      if (updatedShop?.id) {
        await refreshShopData(updatedShop, false);
      } else if (editingShop?.id) {
        await refreshShopData(editingShop, false);
      }

      // Обновляем localStorage
      const formattedShops = updatedShops.map((shop) => ({
        ...shop,
        name: shop.shop_name || shop.name || "",
        id: shop.id,
      }));
      localStorage.setItem("shops", JSON.stringify(formattedShops));

      setIsEditModalOpen(false);
      setEditingShop(null);
      setEditApiKey("");
      showMessage("success", "Данные о магазине изменены", {
        key: "editShop",
      });

      // Отправляем событие для обновления уведомлений
      window.dispatchEvent(new CustomEvent("shopUpdated"));
    } catch (error) {
      console.error("Error updating shop:", error);
      const errorMessage =
        error.response?.data?.detail || "Не удалось обновить данные магазина";
      showMessage("error", errorMessage, {
        key: "editShop",
      });
    }
  };

  const fetchShopManagers = async (shop) => {
    if (!shop?.id) return;

    const userId = getUserIdFromStorage();
    if (!userId) {
      return;
    }

    setIsLoadingManagers(true);
    const token = getAuthToken();

    try {
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/shops/self/${shop.id}/managers`;

      const response = await axios.get(baseUrl, {
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        params: {
          user_id: userId,
          shop_id: shop.id,
        },
      });

      if (response.data && Array.isArray(response.data)) {
        setShopManagers(response.data);
      } else {
        setShopManagers([]);
      }
    } catch (error) {
      console.error("Error fetching managers:", error);
      setShopManagers([]);
    } finally {
      setIsLoadingManagers(false);
    }
  };

  const handleEditManagers = async (shop) => {
    // Защита от редактирования менеджеров мокового магазина
    if (shop.id === "mock-shop-tutorial") {
      showMessage("error", "Это демонстрационный магазин для обучения", {
        key: "editManagers",
      });
      return;
    }
    setCurrentShop(shop);
    setSelectedManagers([]);
    setShopManagers([]);
    setIsManagersModalOpen(true);
    // Загрузить менеджеров при открытии модального окна
    await fetchShopManagers(shop);
  };

  // Когда shopManagers загружены, установить все как выбранные по умолчанию
  useEffect(() => {
    if (isManagersModalOpen && shopManagers.length > 0) {
      setSelectedManagers([...shopManagers]);
    }
  }, [shopManagers, isManagersModalOpen]);

  const handleToggleManagerCheckbox = (manager) => {
    const isSelected = selectedManagers.some((m) => m.id === manager.id);

    if (isSelected) {
      // Убрать менеджера из выбранных
      setSelectedManagers(selectedManagers.filter((m) => m.id !== manager.id));
    } else {
      // Добавить менеджера в выбранные
      setSelectedManagers([...selectedManagers, manager]);
    }
  };

  const handleSaveManagers = async () => {
    if (!currentShop) return;

    const userId = getUserIdFromStorage();
    if (!userId) {
      showMessage("error", "Не удалось получить данные пользователя", {
        key: "saveManagers",
      });
      return;
    }

    // Найти менеджеров, которые были удалены (в shopManagers, но не в selectedManagers)
    const removedManagers = shopManagers.filter(
      (manager) => !selectedManagers.some((m) => m.id === manager.id)
    );

    // Если менеджеры не были удалены, просто закрыть модальное окно
    if (removedManagers.length === 0) {
      setIsManagersModalOpen(false);
      setCurrentShop(null);
      setSelectedManagers([]);
      setShopManagers([]);
      showMessage("success", "Информация обновлена", { key: "saveManagers" });
      return;
    }

    setIsSavingManagers(true);
    const token = getAuthToken();

    // Удалить удаленных менеджеров
    try {
      const deletePromises = removedManagers.map(async (manager) => {
        const baseUrl = `${
          import.meta.env.VITE_BASE_URL
        }/v1/users/${userId}/shops/self/${currentShop.id}/managers`;

        return axios.post(
          baseUrl,
          {
            action: "delete",
            manager_id: manager.id,
          },
          {
            headers: {
              Authorization: token,
              "Content-Type": "application/json",
            },
            params: {
              user_id: userId,
              shop_id: currentShop.id,
            },
          }
        );
      });

      await Promise.all(deletePromises);

      // Обновить данные магазина и список менеджеров
      await refreshShopData(currentShop, false);
      await fetchShopManagers(currentShop);

      setIsManagersModalOpen(false);
      setCurrentShop(null);
      setSelectedManagers([]);
      const message =
        removedManagers.length === 1 ? "Менеджер удален" : "Менеджеры удалены";
      showMessage("success", message, { key: "saveManagers" });
    } catch (error) {
      console.error("Error deleting managers:", error);
      const errorMessage =
        error.response?.data?.detail || "Не удалось удалить менеджеров";
      showMessage("error", errorMessage, { key: "saveManagers" });
    } finally {
      setIsSavingManagers(false);
    }
  };

  const handleAddManager = async () => {
    if (!newManagerInput.trim()) {
      showMessage("error", "Введите данные менеджера (email или username)", {
        key: "addManager",
      });
      return;
    }

    const userId = getUserIdFromStorage();
    if (!userId || !currentShop?.id) {
      showMessage("error", "Не удалось получить данные для добавления", {
        key: "addManager",
      });
      return;
    }

    setIsAddingManager(true);
    const token = getAuthToken();

    try {
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/shops/self/${currentShop.id}/managers`;

      const response = await axios.post(
        baseUrl,
        {
          action: "add",
          manager: newManagerInput.trim(),
        },
        {
          headers: {
            Authorization: token,
            "Content-Type": "application/json",
          },
          params: {
            user_id: userId,
            shop_id: currentShop.id,
          },
        }
      );

      // Если успешно, показать сообщение об успехе и очистить поле ввода
      showMessage("success", "Менеджер добавлен", {
        key: "addManager",
      });

      // Очистить поле ввода
      setNewManagerInput("");

      // Обновить данные магазина для обновления количества менеджеров (тихо, без сообщений)
      await refreshShopData(currentShop, false);

      // Обновить список менеджеров
      await fetchShopManagers(currentShop);
    } catch (error) {
      console.error("Error adding manager:", error);

      // Показать сообщение об ошибке из ответа сервера
      const errorMessage =
        error.response?.data?.detail || "Не удалось добавить менеджера";

      showMessage("error", errorMessage, {
        key: "addManager",
      });
    } finally {
      setIsAddingManager(false);
    }
  };

  const refreshShopData = async (shop, showMessages = true) => {
    const userId = getUserIdFromStorage();
    if (!userId || !shop?.id) {
      if (showMessages) {
        showMessage("error", "Не удалось получить данные для обновления", {
          key: "refreshShop",
        });
      }
      return;
    }

    if (showMessages) {
      showMessage("success", "Обновление данных...", {
        key: "refreshShop",
      });
    }

    const token = getAuthToken();

    try {
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/shops/self/${shop.id}/refresh_stats`;

      const response = await axios.get(baseUrl, {
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        params: {
          user_id: userId,
          shop_id: shop.id,
        },
      });

      if (response.data) {
        const updatedShop = response.data;

        setShopsData((prevShops) => {
          const updatedShops = prevShops.map((s) =>
            s.id === shop.id ? updatedShop : s
          );

          // Обновляем localStorage
          const formattedShops = updatedShops.map((shopItem) => ({
            ...shopItem,
            name: shopItem.shop_name || shopItem.name || "",
            id: shopItem.id,
          }));
          localStorage.setItem("shops", JSON.stringify(formattedShops));

          return updatedShops;
        });

        // Проверяем метрики обновленного магазина
        const stats = updatedShop.stats || {};
        const hasInvalidMetrics =
          !stats.analytics ||
          !stats.content ||
          !stats.stats ||
          !stats.advert ||
          !stats.supplies;

        if (hasInvalidMetrics) {
          // Если хотя бы одна метрика false, показываем модальное окно с ошибкой
          // showMessage(
          //   "error",
          //   "У API-ключа отсутствует доступ к одному из необходимых методов. Создайте новый API-ключ (Включающий: аналитика, контент, статистика, продвижение, поставки) и отредактируйте ключ магазина нажав на иконку карандаша",
          //   { key: "refreshShop" }
          // );
          setIsErrorModalOpen(true);
        } else {
          if (showMessages) {
            showMessage("success", "Данные обновлены", {
              key: "refreshShop",
            });
          }
        }
      }
    } catch (error) {
      console.error("Error refreshing shop:", error);
      if (showMessages) {
        showMessage("error", "Не удалось обновить данные магазина", {
          key: "refreshShop",
        });
      }
    }
  };

  const handleRefreshShop = async (shop) => {
    // Защита от обновления мокового магазина
    if (shop.id === "mock-shop-tutorial") {
      showMessage("error", "Это демонстрационный магазин для обучения", {
        key: "refreshShop",
      });
      return;
    }
    await refreshShopData(shop, true);
  };

  // Поскольку поиск не реализован в UI, используем всех менеджеров
  const filteredManagers = shopManagers;

  const shopsColumns = [
    {
      key: "shop_name",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">
          Название магазина
        </span>
      ),
      render: (value, row) => {
        const isVerified = isApiKeyVerified(row);
        return (
          <div className="px-1">
            <span className="text-[12px] text-[#6C7A99] font-bold">
              {isVerified ? (
                row.shop_name
              ) : (
                <span className="text-[#E07C7C]">Магазин не подтвержден</span>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "month_revenue",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">
          Оборот за месяц
        </span>
      ),
      render: (value, row) => {
        const isVerified = isApiKeyVerified(row);
        return (
          <div className="px-1">
            <span className="text-[12px] text-[#6C7A99]">
              {isVerified ? (
                `${Number(row.month_revenue || 0).toLocaleString()} ₽/мес.`
              ) : (
                <span className="text-[#E07C7C]">—</span>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "managers",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Менеджеры</span>
      ),
      render: (value, row) => {
        const isVerified = isApiKeyVerified(row);
        const managersData = row.managers;
        const managersCount =
          managersData?.count ||
          (managersData?.items?.length ??
            (typeof managersData === "number" ? managersData : 0));
        const managersList = managersData?.items || [];

        return (
          <div className="px-1">
            {isVerified ? (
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
                  managersList.length > 0 ? (
                    <div className="flex flex-col gap-2 max-w-[300px]">
                      {managersList.map((manager, index) => (
                        <div key={index} className="flex flex-col gap-1">
                          {manager.name && (
                            <div className="text-[#6C7A99] font-medium text-[12px]">
                              {manager.name}
                            </div>
                          )}
                          <div className="flex flex-col gap-0.5 text-[11px] text-[#6C7A99]/80">
                            {manager.email && <div>Email: {manager.email}</div>}
                            {manager.phone && (
                              <div>Телефон: {manager.phone}</div>
                            )}
                            {manager.tg_login && (
                              <div>Telegram: @{manager.tg_login}</div>
                            )}
                          </div>
                          {index < managersList.length - 1 && (
                            <div className="border-t border-[#6C7A99]/20 mt-1 pt-1" />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[#6C7A99] text-[12px]">
                      Нет данных о менеджерах
                    </span>
                  )
                }
                placement="top"
              >
                <span className="text-[12px] text-[#6C7A99] font-medium pr-[72px]">
                  {managersCount}
                </span>
              </Tooltip>
            ) : (
              <span className="text-[12px] text-[#6C7A99] font-medium">
                <span className="text-[#E07C7C]">—</span>
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "api_key",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">API ключ</span>
      ),
      render: (value, row) => {
        const isVerified = isApiKeyVerified(row);
        return (
          <Tooltip>
            <div className="flex justify-start items-center px-1 gap-1">
              {isVerified ? (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#6BAF6B"
                  />
                  <path
                    d="M17.0001 9L10 16L7 13M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6BAF6B"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#E07C7C"
                  />
                  <path
                    d="M16 8L8 16M8.00001 8L16 16M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#E07C7C"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
              <span
                className={`text-[12px] font-medium leading-[12px] truncate max-w-[170px] ${
                  isVerified ? "text-[#6C7A9B]" : "text-[#E07C7C]"
                }`}
              >
                {row.api_key}
              </span>
            </div>
          </Tooltip>
        );
      },
    },
    {
      key: "analytics",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Аналитика</span>
      ),
      render: (value, row) => {
        const analytics = row.stats?.analytics || false;
        return (
          <div className="flex justify-start px-1">
            <span className="text-[12px] text-[#6C7A99] font-medium">
              {analytics ? (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#6BAF6B"
                  />
                  <path
                    d="M17.0001 9L10 16L7 13M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6BAF6B"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#E07C7C"
                  />
                  <path
                    d="M16 8L8 16M8.00001 8L16 16M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#E07C7C"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "content",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Контент</span>
      ),
      render: (value, row) => {
        const content = row.stats?.content || false;
        return (
          <div className="flex justify-start px-1">
            <span className="text-[12px] text-[#6C7A99] font-medium">
              {content ? (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#6BAF6B"
                  />
                  <path
                    d="M17.0001 9L10 16L7 13M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6BAF6B"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#E07C7C"
                  />
                  <path
                    d="M16 8L8 16M8.00001 8L16 16M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#E07C7C"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "statistics",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Статистика</span>
      ),
      render: (value, row) => {
        const statistics = row.stats?.stats || false;
        return (
          <div className="flex justify-start px-1">
            <span className="text-[12px] text-[#6C7A99] font-medium">
              {statistics ? (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#6BAF6B"
                  />
                  <path
                    d="M17.0001 9L10 16L7 13M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6BAF6B"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#E07C7C"
                  />
                  <path
                    d="M16 8L8 16M8.00001 8L16 16M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#E07C7C"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "advert",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">
          Продвижение
        </span>
      ),
      render: (value, row) => {
        const advert = row.stats?.advert || false;
        return (
          <div className="flex justify-start px-1">
            <span className="text-[12px] text-[#6C7A99] font-medium">
              {advert ? (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#6BAF6B"
                  />
                  <path
                    d="M17.0001 9L10 16L7 13M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6BAF6B"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#E07C7C"
                  />
                  <path
                    d="M16 8L8 16M8.00001 8L16 16M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#E07C7C"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "supplies",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Поставки</span>
      ),
      render: (value, row) => {
        const supplies = row.stats?.supplies || false;
        return (
          <div className="flex justify-start px-1">
            <span className="text-[12px] text-[#6C7A99] font-medium">
              {supplies ? (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#6BAF6B"
                  />
                  <path
                    d="M17.0001 9L10 16L7 13M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6BAF6B"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    opacity="0.15"
                    d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    fill="#E07C7C"
                  />
                  <path
                    d="M16 8L8 16M8.00001 8L16 16M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#E07C7C"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: "actions",
      titleCentered: false,
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Действия</span>
      ),
      render: (value, row) => {
        return (
          <div className="flex !justify-start items-center gap-2 px-1 max-[1280px]:pr-6">
            <div
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                if (isApiKeyVerified(row)) {
                  handleEditManagers(row);
                } else {
                  showMessage("error", "Информация недоступна", {
                    key: "editManagers",
                  });
                }
              }}
            >
              <svg
                width="20px"
                height="20px"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect width="24" height="24" fill="none" />
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M5 9.5C5 7.01472 7.01472 5 9.5 5C11.9853 5 14 7.01472 14 9.5C14 11.9853 11.9853 14 9.5 14C7.01472 14 5 11.9853 5 9.5Z"
                  fill="#6c7a99"
                />
                <path
                  d="M14.3675 12.0632C14.322 12.1494 14.3413 12.2569 14.4196 12.3149C15.0012 12.7454 15.7209 13 16.5 13C18.433 13 20 11.433 20 9.5C20 7.567 18.433 6 16.5 6C15.7209 6 15.0012 6.2546 14.4196 6.68513C14.3413 6.74313 14.322 6.85058 14.3675 6.93679C14.7714 7.70219 15 8.5744 15 9.5C15 10.4256 14.7714 11.2978 14.3675 12.0632Z"
                  fill="#6c7a99"
                />
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M4.64115 15.6993C5.87351 15.1644 7.49045 15 9.49995 15C11.5112 15 13.1293 15.1647 14.3621 15.7008C15.705 16.2847 16.5212 17.2793 16.949 18.6836C17.1495 19.3418 16.6551 20 15.9738 20H3.02801C2.34589 20 1.85045 19.3408 2.05157 18.6814C2.47994 17.2769 3.29738 16.2826 4.64115 15.6993Z"
                  fill="#6c7a99"
                />
                <path
                  d="M14.8185 14.0364C14.4045 14.0621 14.3802 14.6183 14.7606 14.7837V14.7837C15.803 15.237 16.5879 15.9043 17.1508 16.756C17.6127 17.4549 18.33 18 19.1677 18H20.9483C21.6555 18 22.1715 17.2973 21.9227 16.6108C21.9084 16.5713 21.8935 16.5321 21.8781 16.4932C21.5357 15.6286 20.9488 14.9921 20.0798 14.5864C19.2639 14.2055 18.2425 14.0483 17.0392 14.0008L17.0194 14H16.9997C16.2909 14 15.5506 13.9909 14.8185 14.0364Z"
                  fill="#6c7a99"
                />
              </svg>
            </div>
            <div
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                handleRefreshShop(row);
              }}
            >
              <svg
                fill="#6c7a99"
                width="17px"
                height="17px"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                id="update-alt"
                class="icon glyph"
                stroke="currentColor"
                stroke-width="0.5"
              >
                <path d="M12,3A9,9,0,0,0,6,5.32V3A1,1,0,0,0,4,3V8a1,1,0,0,0,.92,1H10a1,1,0,0,0,0-2H7.11A7,7,0,0,1,19,12a1,1,0,0,0,2,0A9,9,0,0,0,12,3Z"></path>
                <path d="M19.08,15H14a1,1,0,0,0,0,2h2.89A7,7,0,0,1,5,12a1,1,0,0,0-2,0,9,9,0,0,0,15,6.68V21a1,1,0,0,0,2,0V16A1,1,0,0,0,19.08,15Z"></path>
              </svg>
            </div>
            <img
              className="cursor-pointer"
              src={EDIT_ICON}
              alt="edit"
              onClick={(e) => {
                e.stopPropagation();
                handleEditShop(row);
              }}
            />
            <img
              className="cursor-pointer"
              src={DELETE_ICON}
              alt="delete"
              onClick={(e) => {
                e.stopPropagation();
                openDeleteShopModal(row.id);
              }}
            />
          </div>
        );
      },
    },
  ];

  const managersColumns = [
    {
      key: "checkbox",
      cellClassName: "w-[20px] !pl-[5px] !pr-0",
      headerClassName: "!p-0 !w-[20px]",
      render: (value, row) => {
        const isChecked = selectedManagers.some((m) => m.id === row.id);
        return (
          <div className="h-[20px] flex items-center justify-center">
            <Checkbox
              checked={isChecked}
              onChange={() => handleToggleManagerCheckbox(row)}
            />
          </div>
        );
      },
    },
    {
      key: "first_name",
      titleCentered: false,
      title: <span className="text-[#6C7A99] text-[12px] font-bold">Имя</span>,
      render: (value) => (
        <div className="flex justify-start px-1">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value ? value : "—"}
          </span>
        </div>
      ),
    },
    {
      key: "last_name",
      titleCentered: false,
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Фамилия</span>
      ),
      render: (value) => (
        <div className="flex justify-start px-1">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value ? value : "—"}
          </span>
        </div>
      ),
    },
    {
      key: "telegram_login",
      titleCentered: false,
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Telegram</span>
      ),
      render: (value) => (
        <div className="flex justify-start px-1">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value ? value : "—"}
          </span>
        </div>
      ),
    },
    {
      key: "email",
      titleCentered: false,
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Email</span>
      ),
      render: (value) => (
        <div className="flex justify-start px-1">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
  ];

  return (
    <CardBody>
      <div className="flex flex-col gap-4">
        <div className="flex items-start min-[470px]:items-center max-[470px]:gap-4 justify-between flex-col min-[470px]:flex-row">
          <span className="text-[14px] text-[#1F2A44] font-bold">
            Управление магазинами
          </span>
          <div className="flex items-center gap-2 max-[470px]:w-full">
            <InstructionButton
              className="max-[410px]:w-full block max-[1300px]:!hidden"
              style={{ height: "36px" }}
            />
            <button
              onClick={async () => {
                if (!canAddShop) {
                  showMessage(
                    "error",
                    "Действие невозможно в связи с тарифным ограничением"
                  );
                  return;
                }

                // Проверяем, привязана ли почта
                const isEmailLinked = await checkEmailLinked();
                if (!isEmailLinked) {
                  showMessage("error", "Сначала привяжите почту");
                  return;
                }

                setIsModalOpen(true);
              }}
              id="add-shop-admin"
              className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px] max-[470px]:w-full w-[194px]"
            >
              Добавить магазин
              <img src={PLUS_ICON} alt="plus" />
            </button>
          </div>
        </div>
        <DataTable
          data={filteredShopsData}
          columns={shopsColumns}
          height="auto"
          onRowClick={(row) => {
            // Защита от редактирования мокового магазина при клике на строку
            if (row.id !== "mock-shop-tutorial") {
              handleEditShop(row);
            }
          }}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setApiKey("");
        }}
        title="Добавить магазин"
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="flex flex-col gap-2">
            <label className="text-[12px] text-[#6C7A99] font-medium">
              API ключ
            </label>
            <Input
              placeholder="Введите API ключ"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              disabled={isCreatingShop}
              id="api-key-admin"
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={handleAddShop}
              disabled={isCreatingShop}
              className={`cursor-pointer flex justify-center items-center text-[14px] rounded-[8px] transition duration-300 ease-in-out w-[130px] h-[36px] ${
                isCreatingShop
                  ? "bg-[#3F6BE8]/30 text-white cursor-not-allowed"
                  : "bg-[#3F6BE8] text-white hover:bg-[#3F6BE8]"
              }`}
            >
              {isCreatingShop ? <Spin size="small" /> : <span>Сохранить</span>}
            </button>
          </div>
          <div className="flex flex-col items-center justify-center">
            <p className="text-[14px] leading-[18px]">
              При создании токена, необходимо выбрать пять категорий: контент,
              аналитика, продвижение, поставки и статистика.
            </p>
            <img
              className="w-full"
              src={StoreHelpImg}
              alt=""
              id="instruct-img"
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingShop(null);
          setEditApiKey("");
        }}
        title="Редактировать магазин"
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="flex flex-col gap-2">
            <label className="text-[12px] text-[#6C7A99] font-medium">
              Название магазина
            </label>
            <div
              className={`${
                editingShop && isApiKeyVerified(editingShop)
                  ? "bg-[#F7F9FD] border border-[#DDE4F3]"
                  : "bg-[#FFF6F6] border border-[#F0B5B5]"
              } text-[#1F2A44] rounded-[4px] px-2 h-[30px] flex items-center`}
            >
              <span className="text-[12px] opacity-40">
                {editingShop && isApiKeyVerified(editingShop) ? (
                  editingShop.shop_name
                ) : (
                  <span className="text-[#E07C7C]">Магазин не подтвержден</span>
                )}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[12px] text-[#6C7A99] font-medium">
              API ключ
            </label>
            <Input
              placeholder="Введите API ключ"
              value={editApiKey}
              onChange={(e) => setEditApiKey(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button
              name="Сохранить"
              width="130px"
              height="36px"
              onClick={handleSaveEdit}
            />
          </div>
          <div className="flex flex-col items-center justify-center">
            <p className="text-[14px] leading-[18px]">
              При создании токена, необходимо выбрать пять категорий: контент,
              аналитика, продвижение, поставки и статистика.
            </p>
            <img
              className="w-full"
              src={StoreHelpImg}
              alt=""
              id="instruct-img"
            />
          </div>
        </div>
      </Modal>

      <Modal
        title={`Управление менеджерами: ${currentShop?.shop_name}`}
        isOpen={isManagersModalOpen}
        onClose={() => {
          setIsManagersModalOpen(false);
          setCurrentShop(null);
          setSelectedManagers([]);
          setNewManagerInput("");
          setShopManagers([]);
        }}
        className={"max-w-[600px] max-md:w-[350px]"}
      >
        <div className="mt-[21px] flex flex-col gap-4">
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <UniversalInput
                type="text"
                value={newManagerInput}
                onChange={(e) => setNewManagerInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && !isAddingManager) {
                    handleAddManager();
                  }
                }}
                placeholder="Введите данные менеджера (email или username)"
                className="!h-[36px] rounded-[8px]"
                disabled={isAddingManager || isSavingManagers}
              />
            </div>
            <button
              onClick={handleAddManager}
              disabled={isAddingManager || isSavingManagers}
              className={`cursor-pointer flex justify-center items-center text-[14px] rounded-[8px] transition duration-300 ease-in-out w-[130px] h-[36px] ${
                isAddingManager || isSavingManagers
                  ? "bg-[#3F6BE8]/30 text-white cursor-not-allowed"
                  : "bg-[#3F6BE8] text-white hover:bg-[#3F6BE8]"
              }`}
            >
              {isAddingManager ? <Spin size="small" /> : <span>Добавить</span>}
            </button>
          </div>
          {isLoadingManagers ? (
            <div className="flex justify-center items-center py-8 h-[200px]">
              <Spin size="small" tip="Загрузка менеджеров..." />
            </div>
          ) : (
            <DataTable
              columns={managersColumns}
              data={filteredManagers}
              enableVerticalScroll={true}
              height="198px"
            />
          )}
          <div className="flex justify-between items-center max-md:flex-col-reverse max-md:justify-start max-md:items-start max-[768px]:gap-2">
            <div className="flex items-center gap-3 max-md:justify-center max-md:w-full">
              <button
                onClick={handleSaveManagers}
                disabled={isAddingManager || isSavingManagers}
                className={`cursor-pointer flex justify-center items-center text-[14px] rounded-[8px] transition duration-300 ease-in-out w-full min-[768px]:w-[124px] h-[36px] ${
                  isAddingManager || isSavingManagers
                    ? "bg-[#3F6BE8]/30 text-white cursor-not-allowed"
                    : "bg-[#3F6BE8] text-white hover:bg-[#3F6BE8]"
                }`}
              >
                {isSavingManagers ? (
                  <Spin size="small" />
                ) : (
                  <span>Сохранить</span>
                )}
              </button>
            </div>
            <span className="text-[12px] text-[#6C7A99]">
              Выбрано: {selectedManagers.length}
            </span>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isDeleteShopModalOpen}
        onClose={closeDeleteShopModal}
        title="Вы действительно хотите удалить магазин?"
        className="xl:w-[457px] md:w-[457px] w-[350px]"
      >
        <div className="flex flex-col gap-[20px] mt-[20px]">
          <p className="text-[14px] text-[#1F2A44]">
            После удаления магазин исчезнет из списка. Это действие нельзя
            отменить
          </p>
          <div className="flex gap-[12px]">
            <Button
              name="Да"
              height={36}
              isHover={true}
              isActive={true}
              onClick={handleConfirmDeleteShop}
              className="text-[12px] w-full"
            />
            <Button
              name="Нет"
              height={36}
              isHover={true}
              isActive={false}
              onClick={closeDeleteShopModal}
              className="text-[12px] w-full"
            />
          </div>
        </div>
      </Modal>

      <InfoModal
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
        text="Магазин добавлен. Сбор данных может занимать до 12 часов"
        icon="time"
        title="Магазин успешно добавлен"
      />

      <InfoModal
        isOpen={isErrorModalOpen}
        onClose={() => setIsErrorModalOpen(false)}
        text="У API-ключа отсутствует доступ к одному из необходимых методов. Создайте новый API-ключ (Включающий: аналитика, контент, статистика, продвижение, поставки) и отредактируйте ключ магазина нажав на иконку карандаша"
        icon="error"
        title="Ошибка добавления ключа"
      />
    </CardBody>
  );
};
