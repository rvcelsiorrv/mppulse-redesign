import { useState, useEffect, useCallback } from "react";
import dayjs from "../components/CustomRange/dayjsConfig";

export const usePageDateRange = (pageId = "default") => {
  // Определяем, нужно ли сохранять состояние для данной страницы
  const shouldSaveState = ["dashboard", "rnp", "advertising"].includes(pageId);

  // Ключ для localStorage на основе страницы (только для основных страниц)
  const storageKey = shouldSaveState ? `dateRange_${pageId}` : null;

  // Функции для работы с localStorage
  const saveToLocalStorage = useCallback(
    (dateRange) => {
      if (!shouldSaveState || !storageKey) return;

      try {
        const dataToSave = {
          from: dateRange[0]?.toISOString(),
          to: dateRange[1]?.toISOString(),
        };
        localStorage.setItem(storageKey, JSON.stringify(dataToSave));
      } catch (error) {}
    },
    [storageKey, shouldSaveState]
  );

  const loadFromLocalStorage = useCallback(() => {
    if (!shouldSaveState || !storageKey) {
      // Возвращаем значения по умолчанию для страниц, где не нужно сохранять состояние
      const to = dayjs().subtract(1, "day"); // Вчерашний день (исключаем сегодня)
      const from = to.subtract(6, "day"); // Последние 7 дней включая вчера
      return [from, to];
    }

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.from && data.to) {
          return [dayjs(data.from), dayjs(data.to)];
        }
      }
      // Возвращаем значения по умолчанию
      const to = dayjs().subtract(1, "day"); // Вчерашний день (исключаем сегодня)
      const from = to.subtract(6, "day"); // Последние 7 дней включая вчера
      return [from, to];
    } catch (error) {
      const to = dayjs().subtract(1, "day"); // Вчерашний день (исключаем сегодня)
      const from = to.subtract(6, "day"); // Последние 7 дней включая вчера
      return [from, to];
    }
  }, [storageKey, shouldSaveState]);

  // Инициализация состояния
  const [dateRange, setDateRange] = useState(() => {
    return loadFromLocalStorage();
  });

  // Загрузка сохраненных дат при изменении страницы
  useEffect(() => {
    const savedDateRange = loadFromLocalStorage();
    setDateRange(savedDateRange);
  }, [pageId, loadFromLocalStorage]);

  // Сохранение в localStorage при изменении дат
  useEffect(() => {
    if (dateRange[0] && dateRange[1]) {
      saveToLocalStorage(dateRange);
    }
  }, [dateRange, saveToLocalStorage]);

  // Функция для обновления дат
  const updateDateRange = useCallback((newDateRange) => {
    setDateRange(newDateRange);
  }, []);

  return {
    dateRange,
    setDateRange: updateDateRange,
  };
};
