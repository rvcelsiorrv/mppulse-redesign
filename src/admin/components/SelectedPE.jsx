import { useViewport } from "../hooks/use-viewport";
import { useContext, useState, useEffect } from "react";
import { ShopContext } from "../providers/ShopContext.jsx";
import { getShops } from "../api/getShops";

const SelectedPE = ({ data }) => {
  const [_, width] = useViewport();
  const { shops, selectedShop, setSelectedShop } = useContext(ShopContext);
  const [isShopsDataLoaded, setIsShopsDataLoaded] = useState(false);
  const [isLoadingShops, setIsLoadingShops] = useState(false);

  // Функция для загрузки магазинов с сервера
  const fetchShopsFromServer = async () => {
    try {
      setIsLoadingShops(true);
      const response = await getShops();

      if (response && response.shops && Array.isArray(response.shops)) {
        // Преобразуем формат данных: shop_name -> name, сохраняем все остальные поля
        const formattedShops = response.shops.map((shop) => ({
          ...shop,
          name: shop.shop_name || shop.name || "",
          id: shop.id,
        }));

        // Сохраняем в localStorage в том же формате, что и после авторизации
        localStorage.setItem("shops", JSON.stringify(formattedShops));
        setIsShopsDataLoaded(true);
      }
    } catch (error) {
      console.error("Error fetching shops:", error);
    } finally {
      setIsLoadingShops(false);
    }
  };

  // Проверяем, загружены ли данные о магазинах из localStorage
  useEffect(() => {
    const checkShopsData = () => {
      const shopsData = localStorage.getItem("shops");
      setIsShopsDataLoaded(shopsData !== null);
    };

    checkShopsData();

    // Проверяем изменения в localStorage
    const interval = setInterval(checkShopsData, 500);
    const handleStorageChange = () => checkShopsData();

    window.addEventListener("storage", handleStorageChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Загружаем магазины при монтировании компонента и периодически обновляем
  useEffect(() => {
    // Загружаем сразу при монтировании
    fetchShopsFromServer();
  }, []);

  const handleShopChange = (event) => {
    setSelectedShop(event.target.value);
  };

  return (
    <div className="relative flex items-center">
      <select
        value={selectedShop || (shops.length > 0 ? shops[0].id : "")}
        onChange={handleShopChange}
        className={`truncate pr-[30px] cursor-pointer w-[195px] h-[48px] flex justify-center items-center rounded-[8px] bg-[#F7F9FD] px-[18px] 
        focus:outline-none appearance-none font-normal text-sm leading-[15px] tracking-[0%] align-middle
        font-style: Regular
        leading-trim: NONE
      max-[480px]:w-full max-[480px]:h-[28px]
        `}
      >
        {shops.length === 0 ? (
          <option value="">
            {isLoadingShops
              ? "Загрузка..."
              : isShopsDataLoaded
              ? "Нет магазина"
              : "Загрузка..."}
          </option>
        ) : (
          shops.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {width < 500 ? shop.name : `${shop.name}`}
            </option>
          ))
        )}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="20" height="20" rx="4" fill="white" />
          <path
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M14.6843 7.50314C14.8552 7.67399 14.8552 7.95101 14.6843 8.12186L10.3093 12.4968C10.1385 12.6677 9.86152 12.6677 9.69066 12.4968L5.31564 8.12186C5.14479 7.95101 5.14479 7.67399 5.31564 7.50314C5.48649 7.33229 5.76351 7.33229 5.93436 7.50314L10 11.5688L14.0657 7.50314C14.2365 7.33229 14.5135 7.33229 14.6843 7.50314Z"
            fill="#6C7A99"
          />
        </svg>
      </div>
    </div>
  );
};
export default SelectedPE;
