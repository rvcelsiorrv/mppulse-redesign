import apiClient from "../utils/apiClient";

export const getSkuColumnsSettings = async ({ userId, shopId }) => {
  if (!userId) {
    throw new Error(
      "Не удалось определить пользователя для загрузки настроек."
    );
  }

  try {
    const response = await apiClient.get(
      `${import.meta.env.VITE_BASE_URL}/v1/users/settings/sku`,
      {
        params: {
          user_id: userId,
          ...(shopId ? { shop_id: shopId } : {}),
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
