import axios from "axios";

export const getAbcColumnsSettings = async ({ userId, shopId }) => {
  if (!userId) {
    throw new Error(
      "Не удалось определить пользователя для загрузки настроек."
    );
  }

  try {
    const response = await axios.get(
      `${import.meta.env.VITE_BASE_URL}/v1/users/settings/abc`,
      {
        headers: {
          Authorization: `${localStorage.getItem("authToken")}`,
        },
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
