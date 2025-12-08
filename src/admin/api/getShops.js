import axios from "axios";

export const getShops = async () => {
  try {
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    // Получаем userId из localStorage
    const userInfo = localStorage.getItem("userInfo");
    if (!userInfo) {
      throw new Error("User info not found");
    }

    const parsed = JSON.parse(userInfo);
    const userId = parsed?.id;

    if (!userId) {
      throw new Error("User ID not found");
    }

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/shops/self`;

    const response = await axios.get(baseUrl, {
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      params: {
        user_id: userId,
      },
    });

    if (response.status === 200 && response.data) {
      return {
        shops: response.data.shops || [],
        canAddShop: response.data.can_add_shop ?? true,
      };
    } else {
      throw new Error("Failed to fetch shops");
    }
  } catch (error) {
    console.error("Error fetching shops:", error);
    throw error;
  }
};
