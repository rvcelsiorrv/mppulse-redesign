// hooks/useContent.js
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

function setNestedValue(obj, path, value) {
  const keys = path.split('.');
  const newObj = JSON.parse(JSON.stringify(obj));
  
  let current = newObj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    const arrayMatch = key.match(/(\w+)\[(\d+)\]/);
    
    if (arrayMatch) {
      const arrayName = arrayMatch[1];
      const index = parseInt(arrayMatch[2]);
      
      if (!current[arrayName]) current[arrayName] = [];
      if (!current[arrayName][index]) current[arrayName][index] = {};
      current = current[arrayName][index];
    } else {
      if (!current[key]) current[key] = {};
      current = current[key];
    }
  }
  
  const lastKey = keys[keys.length - 1];
  const lastArrayMatch = lastKey.match(/(\w+)\[(\d+)\]/);
  
  if (lastArrayMatch) {
    const arrayName = lastArrayMatch[1];
    const index = parseInt(lastArrayMatch[2]);
    
    if (!current[arrayName]) current[arrayName] = [];
    current[arrayName][index] = value;
  } else {
    current[lastKey] = value;
  }
  
  return newObj;
}

export const useContent = (isAdmin) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Загрузка данных
  useEffect(() => {
    const loadContent = async () => {
      try {
        // Сначала пробуем загрузить из localStorage для быстрого старта
        const cachedContent = localStorage.getItem("landing_content");
        let contentData;

        if (cachedContent) {
          contentData = JSON.parse(cachedContent);
          setContent(contentData);
          console.log("✅ Loaded from localStorage cache");
        }

        // Всегда грузим актуальные данные с сервера
        const timestamp = new Date().getTime();
        const serverResponse = await axios.get(`/api/static/landing_content/content_data.json?t=${timestamp}`);
        contentData = serverResponse.data;
        
        setContent(contentData);
        // Сохраняем в localStorage для кэширования
        localStorage.setItem("landing_content", JSON.stringify(contentData));
        console.log("✅ Loaded from server and cached to localStorage");
        
      } catch (err) {
        console.error("Error loading content:", err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, []);

  return {
    content,
    loading,
    error,
  };
};