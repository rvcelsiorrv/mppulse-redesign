import axios from "axios";

export const createdTaxs = async (newTaxs) => {
  try {
    const token = localStorage.getItem("authToken");

    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/tax-rates/bulk`;

    const response = await axios.post(baseUrl, newTaxs, {
      headers: {
        "Content-Type": "application/json",
        Authorization: token || "",
      },
    });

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
