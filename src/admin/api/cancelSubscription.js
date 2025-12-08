import axios from "axios";

export const cancelSubscription = async (userId) => {
  try {
    const token = localStorage.getItem("authToken");
    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/tariffs/cancel_subscription`;

    const response = await axios.post(baseUrl, undefined, {
      params: {
        user_id: userId,
      },
      headers: {
        Authorization: token || "",
        "Content-Type": "application/json",
      },
    });

    if (response.status === 200 && response.data) {
      return response.data;
    } else {
      throw new Error("Failed to cancel subscription");
    }
  } catch (error) {
    console.error("Error canceling subscription:", error);
    throw error;
  }
};
