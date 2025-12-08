import axios from "axios";

export const auth = async (tgData) => {
  try {
    const response = await axios.post(
      `${import.meta.env.VITE_BASE_URL}/auth`,
      tgData
    );

    if (response.status === 200) {
      const token = response.headers["authorization"];
      if (token) {
        localStorage.setItem("token", token);
      } else {
      }
    }
  } catch (error) {}
};
