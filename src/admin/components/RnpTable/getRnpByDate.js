import axios from "axios";

export const getRnpByDate = async (user_id, nm_id, date, shop_id) => {
  try {
    const token = localStorage.getItem("authToken");

    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/rnp/by-date`;
    const params = new URLSearchParams({ user_id });
    if (nm_id) params.append("nm_id", nm_id);
    if (date) params.append("date", date);
    if (shop_id) params.append("shop_id", shop_id);

    const response = await axios.get(`${baseUrl}?${params.toString()}`, {
      headers: {
        Authorization: token || "",
      },
    });

    if (response.status === 200 && Array.isArray(response.data)) {
      return response.data;
    } else {
    }
  } catch (error) {}
};
