import axios from "axios";

export const deleteTax = async (user_id, year, month, shop_id) => {
  try {
    const token = localStorage.getItem("authToken");

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/tax-rates/user/${user_id}/period?year=${year}&month=${month}&shop_id=${shop_id}`;

    const response = await axios.delete(baseUrl, {
      headers: {
        Authorization: token || "",
      },
    });

    if (response.status === 200 || response.status === 204) {
      return true;
    } else {
      return false;
    }
  } catch (error) {
    // Пробрасываем ошибку, чтобы её можно было обработать в компоненте
    throw error;
  }
};
