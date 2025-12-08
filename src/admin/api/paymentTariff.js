import axios from "axios";

export const paymentTariff = async (
  tariffId,
  durationUnit,
  unitAmount,
  promocode = ""
) => {
  try {
    const token = localStorage.getItem("authToken");
    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/tariffs/payment`;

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
      return response.data;
    } else {
      throw new Error("Failed to process payment");
    }
  } catch (error) {
    console.error("Error processing payment:", error);
    throw error;
  }
};
