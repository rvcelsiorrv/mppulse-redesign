import axios from "axios";

export const DashboardTableData = async ({
  userId,
  shopId,
  perPage = 10,
  currentPage = 1,
  filterColumn,
  filterType,
}) => {
  if (!userId) {
    throw new Error("Не удалось определить пользователя для загрузки данных.");
  }

  try {
    const response = await axios.get(
      `${import.meta.env.VITE_BASE_URL}/v1/users/${userId}/wb/abc-analysis`,
      {
        headers: {
          Authorization: `${localStorage.getItem("authToken")}`,
        },
        params: {
          per_page: perPage,
          current_page: currentPage,
          ...(shopId ? { shop_id: shopId } : {}),
          ...(filterColumn ? { filter_column: filterColumn } : {}),
          ...(filterType ? { filter_type: filterType } : {}),
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
