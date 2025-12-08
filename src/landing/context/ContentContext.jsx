// contexts/ContentContext.js
import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from "react";
import axios from "axios";

const ContentContext = createContext();

export const useContent = () => {
  const context = useContext(ContentContext);
  if (!context) {
    throw new Error("useContent must be used within a ContentProvider");
  }
  return context;
};

export const ContentProvider = ({ children, isAdmin }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const loadCount = useRef(0);

  // Функция для загрузки контента
  const loadContent = async () => {
    try {
      setLoading(true);
      setError(null);
      const timestamp = new Date().getTime();
      const response = await axios.get(
        `/api/static/landing_content/content_data.json?t=${timestamp}`
      );
      setContent(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error loading content:", error);
      setError(error);
      setLoading(false);
    }
  };

  // Автоматически загружаем контент при монтировании провайдера
  useEffect(() => {
    loadContent();
  }, []);

  // Функция для обновления конкретного поля с поддержкой массивов
  const updateField = (fieldPath, value) => {
    if (!isAdmin) return;

    setContent((prev) => {
      if (!prev) return prev;

      const updated = JSON.parse(JSON.stringify(prev));
      const pathParts = fieldPath.split(".");
      let current = updated;

      for (let i = 0; i < pathParts.length - 1; i++) {
        const key = pathParts[i];

        // Обработка массивов с индексом в квадратных скобках
        const arrayMatch = key.match(/^(\w+)\[(\d+)\]$/);
        if (arrayMatch) {
          const arrayName = arrayMatch[1];
          const arrayIndex = parseInt(arrayMatch[2]);

          if (!current[arrayName]) current[arrayName] = [];
          if (!current[arrayName][arrayIndex])
            current[arrayName][arrayIndex] = {};
          current = current[arrayName][arrayIndex];
        } else {
          // Обычное поле
          if (!current[key]) {
            // Проверяем, является ли следующий путь индексом массива
            const nextKey = pathParts[i + 1];
            const nextArrayMatch = nextKey && nextKey.match(/^(\w+)\[(\d+)\]$/);
            if (nextArrayMatch) {
              current[key] = [];
            } else {
              current[key] = {};
            }
          }
          current = current[key];
        }
      }

      const lastKey = pathParts[pathParts.length - 1];
      const lastArrayMatch = lastKey.match(/^(\w+)\[(\d+)\]$/);

      if (lastArrayMatch) {
        const arrayName = lastArrayMatch[1];
        const arrayIndex = parseInt(lastArrayMatch[2]);

        if (!current[arrayName]) current[arrayName] = [];
        current[arrayName][arrayIndex] = value;
      } else {
        current[lastKey] = value;
      }

      return updated;
    });
  };

  // Debounce функция для сохранения
  const debounce = (func, delay) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => func(...args), delay);
    };
  };

  const saveContent = useRef(
    debounce((contentToSave) => {
      if (!isAdmin) return;
      if (loadCount.current < 2) {
        loadCount.current += 1;
        console.log(`⏭ Пропуск сохранения №${loadCount.current}`);
        return;
      }

      axios
        .post("https://app.mppulse.ru/api/landing/upload", contentToSave)
        .then((res) => console.log("✅ Content saved:", res.data))
        .catch((err) => console.error("❌ Error saving:", err));
    }, 800)
  ).current;

  // Эффект для сохранения при изменении контента
  useEffect(() => {
    if (content && !loading) {
      saveContent(content);
    }
  }, [content, loading]);

  const value = {
    content,
    loading,
    error,
    loadContent,
    updateField,
    setContent,
  };

  return (
    <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
  );
};
