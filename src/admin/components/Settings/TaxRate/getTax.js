import axios from "axios";

export const getTax = async (user_id, year, shop_id) => {
  try {
    const token = localStorage.getItem("authToken");

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/tax-rates/user/${user_id}?year=${year}&shop_id=${shop_id}`;

    const response = await axios.get(baseUrl, {
      headers: {
        Authorization: token || "",
      },
    });
    if (response.status === 200 && Array.isArray(response.data)) {
      return response.data;
    } else {
      return [];
    }
  } catch (error) {
    // Пробрасываем ошибку, чтобы её можно было обработать в компоненте
    throw error;
  }
};
