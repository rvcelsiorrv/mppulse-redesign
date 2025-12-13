import apiClient from "../utils/apiClient";

export const ArticlesTableData = async ({
  userId,
  shopId,
  startDate,
  endDate,
}) => {
  if (!userId) {
    throw new Error("Не удалось определить пользователя для загрузки данных.");
  }

  try {
    const params = new URLSearchParams();
    params.append("start_date", startDate);
    params.append("end_date", endDate);
    params.append("report_type", "sku");

    if (shopId) {
      params.append("shop_id", shopId.toString());
    }

    const response = await apiClient.get(
      `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/wb/daily-reports?${params.toString()}`
    );

    // API возвращает простой массив объектов
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    throw error;
  }
};
