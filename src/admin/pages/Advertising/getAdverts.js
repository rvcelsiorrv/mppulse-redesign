import axios from "axios";

export const getAdverts = async ({
  user_id,
  shop_id,
  start_date,
  end_date,
  selectedArticle,
  filter_colum,
  filter_type,
}) => {
  try {
    const token = localStorage.getItem("authToken");

    // Проверяем localStorage для выбранных артикулов (fallback)
    const storageKey = `selectedArticles_${shop_id || "default"}_advertising`;
    const savedArticlesData = localStorage.getItem(storageKey);
    let articlesFromLocalStorage = [];

    if (savedArticlesData) {
      try {
        const parsed = JSON.parse(savedArticlesData);
        // Поддерживаем старый формат (только массив значений)
        if (Array.isArray(parsed)) {
          articlesFromLocalStorage = parsed;
        } else if (parsed.values) {
          articlesFromLocalStorage = parsed.values || [];
        }
      } catch (e) {
        console.error("Ошибка при парсинге данных из localStorage:", e);
      }
    }

    // Используем selectedArticle из параметров, если они есть, иначе берем из localStorage
    let articlesToUse = undefined;
    let dataSource = "none";
    if (Array.isArray(selectedArticle) && selectedArticle.length > 0) {
      articlesToUse = selectedArticle;
      dataSource = "context";
    } else if (
      selectedArticle &&
      selectedArticle !== "all" &&
      !Array.isArray(selectedArticle)
    ) {
      articlesToUse = selectedArticle;
      dataSource = "context";
    } else if (articlesFromLocalStorage.length > 0) {
      articlesToUse = articlesFromLocalStorage;
      dataSource = "localStorage";
    }

    // Логируем информацию перед формированием запроса
    console.log("=== РЕКЛАМА: getAdverts - ПЕРЕД ЗАПРОСОМ ===");
    console.log("📊 Компонент: getAdverts (AdvertisingTable)");
    console.log("📥 Данные из параметров (selectedArticle):", selectedArticle);
    console.log("💾 Данные из localStorage:", {
      storageKey,
      articlesFromLocalStorage,
      rawData: savedArticlesData,
    });
    console.log("✅ Используемые артикулы (articlesToUse):", articlesToUse);
    console.log("📍 Источник данных:", dataSource);

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${user_id}/adverts`;

    // --- Формируем параметры ---
    const baseParams = {
      ...(shop_id ? { shop_id } : {}),
      start_date: start_date || "2025-09-01",
      end_date: end_date || "2025-10-06",
      ...(filter_colum ? { filter_colum } : {}),
      ...(filter_type ? { filter_type } : {}),
    };

    let productParams = {};
    if (Array.isArray(articlesToUse) && articlesToUse.length > 0) {
      productParams = { products_ids: articlesToUse };
    } else if (
      articlesToUse &&
      articlesToUse !== "all" &&
      !Array.isArray(articlesToUse)
    ) {
      productParams = { products_ids: [articlesToUse] };
    }

    const params = { ...baseParams, ...productParams };

    console.log("🔧 Параметры запроса:", params);
    console.log("📤 URL запроса:", baseUrl);
    console.log("==========================================");

    // --- Запрос ---
    const response = await axios.get(baseUrl, {
      headers: {
        Authorization: token || "",
      },
      params,
      paramsSerializer: (params) => {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            value.forEach((v) => searchParams.append(key, v));
          } else if (value !== undefined && value !== null && value !== "") {
            searchParams.append(key, value);
          }
        });
        return searchParams.toString();
      },
    });

    if (response.status === 200 && Array.isArray(response.data)) {
      return response.data;
    } else {
      return [];
    }
  } catch (error) {
    return [];
  }
};
