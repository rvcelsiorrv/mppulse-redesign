import { useViewport } from "../hooks/use-viewport";
import { useContext, useState, useEffect } from "react";
import { ShopContext } from "../providers/ShopContext.jsx";
import { getShops } from "../api/getShops";

const selectIconStyles = {
  backgroundImage: "url('/shopIcon.svg')",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "left 12px center",
  backgroundSize: "18px 18px",
  paddingLeft: "40px",
};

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
    <div className="relative">
      <select
        value={selectedShop || (shops.length > 0 ? shops[0].id : "")}
        onChange={handleShopChange}
        style={{
          ...selectIconStyles,
        }}
        className={`truncate pr-[30px] cursor-pointer w-[200px] h-[36px] flex justify-center items-center rounded-[8px] border border-[#DDE4F3] bg-white px-[8px] 
        focus:outline-none appearance-none font-normal text-sm leading-[15px] tracking-[0%] align-middle
        font-family: Geist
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
          className="h-4 w-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </div>
  );
};
export default SelectedPE;
