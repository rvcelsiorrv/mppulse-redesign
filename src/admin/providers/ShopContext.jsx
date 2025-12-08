import React, { createContext, useState, useEffect, useRef } from "react";
import { showMessage } from "../utils/notify";

export const ShopContext = createContext({
  shops: [],
  selectedShop: null,
  setSelectedShop: () => {},
});

// Хук для использования ShopContext
export const useShop = () => {
  const context = React.useContext(ShopContext);
  if (context === undefined) {
    throw new Error("useShop must be used within a ShopProvider");
  }
  return context;
};

export const ShopProvider = ({ children }) => {
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);

  useEffect(() => {
    const savedShops = localStorage.getItem("shops");
    const savedSelected = localStorage.getItem("selectedShop");

    if (savedShops) {
      try {
        const shopsData = JSON.parse(savedShops);
        setShops(shopsData);

        if (shopsData.length > 0) {
          if (savedSelected) {
            // Проверяем, существует ли сохраненный магазин в списке
            const selectedExists = shopsData.some(
              (s) => s.id?.toString() === savedSelected?.toString()
            );

            if (selectedExists) {
              setSelectedShop(savedSelected);
            } else {
              // Если сохраненного магазина нет, выбираем первый
              const defaultId = shopsData[0].id.toString();
              setSelectedShop(defaultId);
              localStorage.setItem("selectedShop", defaultId);
            }
          } else {
            const defaultId = shopsData[0].id.toString();
            setSelectedShop(defaultId);
            localStorage.setItem("selectedShop", defaultId);
          }
        }
      } catch (e) {}
    }

    // Дополнительная проверка через секунду для случая первого входа
    const timeoutId = setTimeout(() => {
      const delayedShops = localStorage.getItem("shops");
      const savedSelected = localStorage.getItem("selectedShop");

      if (delayedShops) {
        try {
          const shopsData = JSON.parse(delayedShops);
          setShops(shopsData);

          if (shopsData.length > 0) {
            if (savedSelected) {
              // Проверяем, существует ли сохраненный магазин в списке
              const selectedExists = shopsData.some(
                (s) => s.id?.toString() === savedSelected?.toString()
              );

              if (!selectedExists) {
                // Если сохраненного магазина нет, выбираем первый
                const defaultId = shopsData[0].id.toString();
                setSelectedShop(defaultId);
                localStorage.setItem("selectedShop", defaultId);
              }
            } else {
              const defaultId = shopsData[0].id.toString();
              setSelectedShop(defaultId);
              localStorage.setItem("selectedShop", defaultId);
            }
          }
        } catch (e) {}
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, []); // Убираем зависимости, чтобы избежать бесконечного цикла

  useEffect(() => {
    if (selectedShop !== null) {
      localStorage.setItem("selectedShop", selectedShop);
    }
  }, [selectedShop]);

  // Слушаем изменения localStorage для обновления магазинов
  const prevShopsRef = useRef(null);

  useEffect(() => {
    // Инициализируем ref текущим значением
    const savedShops = localStorage.getItem("shops");
    prevShopsRef.current = savedShops;

    const handleStorageChange = (e) => {
      if (e.key === "shops") {
        // Обрабатываем удаление ключа (e.newValue === null)
        const newShops =
          e.newValue !== null ? e.newValue : localStorage.getItem("shops");
        prevShopsRef.current = newShops;
        try {
          const shopsData = newShops ? JSON.parse(newShops) : [];
          setShops(shopsData);

          if (shopsData.length === 0) {
            // Если магазинов нет, сбрасываем выбранный магазин
            setSelectedShop(null);
            localStorage.removeItem("selectedShop");
          } else {
            // Проверяем, существует ли выбранный магазин в новом списке
            const selectedExists =
              selectedShop &&
              shopsData.some(
                (s) => s.id?.toString() === selectedShop?.toString()
              );

            if (!selectedExists) {
              // Если выбранного магазина нет в списке, выбираем первый
              const defaultId = shopsData[0].id.toString();
              setSelectedShop(defaultId);
              localStorage.setItem("selectedShop", defaultId);
            }
          }
        } catch (e) {}
      }
    };

    // Слушаем события изменения localStorage (работает между разными окнами/вкладками)
    window.addEventListener("storage", handleStorageChange);

    // Также проверяем изменения в том же окне через интервал
    const interval = setInterval(() => {
      try {
        const currentShopsStr = localStorage.getItem("shops");
        // Нормализуем значения для сравнения (null -> null, строка -> строка)
        const prevValue = prevShopsRef.current;
        const currentValue = currentShopsStr;

        // Сравниваем с предыдущим значением из ref (не из состояния)
        if (prevValue !== currentValue) {
          prevShopsRef.current = currentValue;
          const currentShopsData = currentValue ? JSON.parse(currentValue) : [];

          setShops(currentShopsData);

          if (currentShopsData.length === 0) {
            // Если магазинов нет, сбрасываем выбранный магазин
            setSelectedShop(null);
            localStorage.removeItem("selectedShop");
          } else {
            // Проверяем, существует ли выбранный магазин в новом списке
            const selectedExists =
              selectedShop &&
              currentShopsData.some(
                (s) => s.id?.toString() === selectedShop?.toString()
              );

            if (!selectedExists) {
              // Если выбранного магазина нет в списке, выбираем первый
              const defaultId = currentShopsData[0].id.toString();
              setSelectedShop(defaultId);
              localStorage.setItem("selectedShop", defaultId);
            }
          }
        }
      } catch (e) {}
    }, 500); // Проверяем каждые 500мс

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, [selectedShop]); // Убираем shops из зависимостей, используем ref вместо этого

  const selectShop = (shopId) => {
    setSelectedShop(shopId);

    try {
      if (!shopId) {
        showMessage("success", `Все магазины`);
      } else {
        const shopObj =
          shops && shops.find((s) => s.id?.toString() === shopId?.toString());
        const label = shopObj
          ? shopObj.name || shopObj.title || shopObj.id
          : shopId;
        showMessage("success", `Выбран магазин: ${label}`);
      }
    } catch (e) {}
  };

  return (
    <ShopContext.Provider
      value={{ shops, selectedShop, setSelectedShop: selectShop }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export default ShopProvider;
