import axios from "axios";

export const updateTax = async (user_id, year, month, shop_id, newTax) => {
  try {
    const token = localStorage.getItem("authToken");

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/tax-rates/user/${user_id}/period?year=${year}&month=${month}&shop_id=${shop_id}`;

    const response = await axios.put(
      baseUrl,
      { rate: newTax },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: token || "",
        },
      }
    );

    if (response.status === 200 || response.status === 201) {
      return response.data;
    } else {
      return [];
    }
  } catch (error) {
    // Пробрасываем ошибку, чтобы её можно было обработать в компоненте
    throw error;
  }
};
