import apiClient from "../utils/apiClient";

export const paymentTariff = async (
  tariffId,
  durationUnit,
  unitAmount,
  promocode = ""
) => {
  try {
    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/tariffs/payment`;

    const response = await apiClient.post(baseUrl, {
      tariff_id: tariffId,
      duration_unit: durationUnit,
      unit_amount: unitAmount,
      promocode: promocode || "",
    });

    if (response.status === 200 && response.data) {
      return response.data;
    } else {
      throw new Error("Failed to process payment");
    }
  } catch (error) {
    console.error("Error processing payment:", error);
    throw error;
  }
};
