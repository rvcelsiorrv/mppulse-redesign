// Утилита для работы с состоянием сворачивания блоков в localStorage

const STORAGE_KEY_PREFIX = "collapse_state_";

/**
 * Получить состояние сворачивания из localStorage
 * @param {string} key - Уникальный ключ блока (например, "dashboard-bigchart")
 * @param {boolean} defaultValue - Значение по умолчанию (false = развернут)
 * @returns {boolean}
 */
export const getCollapseState = (key, defaultValue = false) => {
  try {
    const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}${key}`);
    if (stored === null) {
      return defaultValue;
    }
    return JSON.parse(stored) === true;
  } catch (error) {
    console.error(`Error reading collapse state for ${key}:`, error);
    return defaultValue;
  }
};

/**
 * Сохранить состояние сворачивания в localStorage
 * @param {string} key - Уникальный ключ блока
 * @param {boolean} value - Состояние (true = свернут, false = развернут)
 */
export const setCollapseState = (key, value) => {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${key}`, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving collapse state for ${key}:`, error);
  }
};

// Ключи для разных блоков
export const COLLAPSE_KEYS = {
  DASHBOARD_BIGCHART: "dashboard-bigchart",
  DASHBOARD_ACTIVITYCHART: "dashboard-activitychart",
  DASHBOARD_SMALL_CHARTS: "dashboard-small-charts", // Для LineChart и ActivityChart вместе
  DASHBOARD_TABLE: "dashboard-table",
  DASHBOARD_ARTICLES_TABLE: "dashboard-articles-table",
  ADVERTISING_BIGCHART: "advertising-bigchart",
  ADVERTISING_ACTIVITYCHART: "advertising-activitychart",
  ADVERTISING_TABLE: "advertising-table",
  BEST_TARGET_CLUSTERS_TABLE: "best-target-clusters-table",
};
