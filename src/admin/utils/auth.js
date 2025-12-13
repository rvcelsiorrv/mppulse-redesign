/**
 * Утилита для управления аутентификацией и логаутом
 */

/**
 * Выполняет логаут пользователя
 * Очищает localStorage и перенаправляет на страницу логина
 */
export const logout = () => {
  // Сохраняем completedSteps перед очисткой
  const completedSteps = localStorage.getItem("completedSteps");

  // Очищаем весь localStorage
  localStorage.clear();

  // Восстанавливаем только completedSteps
  if (completedSteps) {
    localStorage.setItem("completedSteps", completedSteps);
  }

  // Перенаправляем на страницу логина
  // Используем window.location для полной перезагрузки страницы
  window.location.href = "/login";
};
