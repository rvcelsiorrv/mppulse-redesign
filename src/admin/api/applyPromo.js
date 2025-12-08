import axios from "axios";

export const applyPromo = async (
  tariffId,
  durationUnit,
  unitAmount,
  promocode
) => {
  try {
    const token = localStorage.getItem("authToken");
    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/tariffs/apply_promo`;

    const response = await axios.post(
      baseUrl,
      {
        tariff_id: tariffId,
        duration_unit: durationUnit,
        unit_amount: unitAmount,
        promocode: promocode || "",
      },
      {
        headers: {
          Authorization: token || "",
          "Content-Type": "application/json",
        },
      }
    );

    if (response.status === 200 && response.data) {
      // Проверяем, есть ли поле detail в ответе (ошибка)
      if (response.data.detail) {
        const error = new Error(response.data.detail);
        error.response = response;
        throw error;
      }
      return response.data;
    } else {
      throw new Error("Failed to apply promo code");
    }
  } catch (error) {
    console.error("Error applying promo code:", error);
    // Если ошибка от сервера содержит detail, пробрасываем её
    if (error.response?.data?.detail) {
      const detailError = new Error(error.response.data.detail);
      detailError.response = error.response;
      throw detailError;
    }
    throw error;
  }
};
