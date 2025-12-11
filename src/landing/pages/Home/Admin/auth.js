export const Auth = {
  hashPassword: async (password) => {
    const buffer = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(password)
    );
    return Array.from(new Uint8Array(buffer))
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
  },

  login: async (password) => {
    const correctHash =
      "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9";
    const hash = await Auth.hashPassword(password);
    if (hash === correctHash) {
      localStorage.setItem("isAdmin", "true");
      return true;
    }
    return false;
  },

  logout: () => {
    // Сохраняем completedSteps перед очисткой
    const completedSteps = localStorage.getItem("completedSteps");

    // Очищаем весь localStorage
    localStorage.clear();

    // Восстанавливаем только completedSteps
    if (completedSteps) {
      localStorage.setItem("completedSteps", completedSteps);
    }
  },

  isAdmin: () => localStorage.getItem("isAdmin") === "true",
};
