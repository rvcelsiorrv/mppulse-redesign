import axios from "axios";

export const getRnpPeriod = async (
  user_id,
  nm_id,
  start_date,
  end_date,
  shop_id,
  selectedArticles
) => {
  try {
    const token = localStorage.getItem("authToken");

    // Проверяем localStorage для выбранных артикулов (fallback)
    const storageKey = `selectedArticles_${shop_id || "default"}_rnp`;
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

    // Используем selectedArticles из параметров, если они есть, иначе берем из localStorage
    const articlesToUse =
      selectedArticles && selectedArticles.length > 0
        ? selectedArticles
        : articlesFromLocalStorage;

    const dataSource =
      selectedArticles && selectedArticles.length > 0
        ? "context"
        : articlesFromLocalStorage.length > 0
        ? "localStorage"
        : "none";

    // Логируем информацию перед формированием запроса
    console.log("=== РНП: getRnpPeriod - ПЕРЕД ЗАПРОСОМ ===");
    console.log("📊 Компонент: getRnpPeriod (RnpTable)");
    console.log(
      "📥 Данные из параметров (selectedArticles):",
      selectedArticles
    );
    console.log("💾 Данные из localStorage:", {
      storageKey,
      articlesFromLocalStorage,
      rawData: savedArticlesData,
    });
    console.log("✅ Используемые артикулы (articlesToUse):", articlesToUse);
    console.log("📍 Источник данных:", dataSource);

    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/rnp/period`;
    const params = new URLSearchParams({ user_id });
    if (nm_id) params.append("nm_id", nm_id);
    if (start_date) params.append("start_date", start_date);
    if (end_date) params.append("end_date", end_date);
    if (shop_id) params.append("shop_id", shop_id);
    if (articlesToUse && articlesToUse.length > 0) {
      articlesToUse.forEach((id) => params.append("product_ids", id));
    }

    // Выводим в консоль все параметры запроса
    const requestParams = {
      user_id,
      nm_id: nm_id || null,
      start_date: start_date || null,
      end_date: end_date || null,
      shop_id: shop_id || null,
      product_ids:
        articlesToUse && articlesToUse.length > 0 ? articlesToUse : [],
    };
    console.log("🔧 Параметры запроса:", requestParams);
    console.log("📤 Полный URL запроса:", `${baseUrl}?${params.toString()}`);
    console.log("==========================================");

    const response = await axios.get(`${baseUrl}?${params.toString()}`, {
      headers: {
        Authorization: token || "",
      },
    });

    if (response.status === 200 && Array.isArray(response.data)) {
      // if (response.data.length > 0 && typeof response.data[0] === "object") {
      //   console.log(
      //     "=== РНП: getRnpPeriod - ПОРЯДОК ПОЛЕЙ ===",
      //     Object.keys(response.data[0])
      //   );
      // }
      return response.data;
    } else {
    }
  } catch (error) {}
};
