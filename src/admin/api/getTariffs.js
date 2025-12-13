import apiClient from "../utils/apiClient";

export const getTariffs = async () => {
  try {
    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/tariffs`;

    const response = await apiClient.get(baseUrl);

    if (response.status === 200 && response.data) {
      return response.data;
    } else {
      throw new Error("Failed to fetch tariffs");
    }
  } catch (error) {
    console.error("Error fetching tariffs:", error);
    throw error;
  }
};
