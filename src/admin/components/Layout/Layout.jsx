import { Outlet, useLocation } from "react-router-dom";
import Header from "../Header/Header";
import NavBar from "../NavBar";
import NavBarMobil from "../NavBarMobil";
import { useViewport } from "../../hooks/use-viewport";
import { useState, useEffect } from "react";
import TariffExpiredModal from "../TariffExpiredModal/TariffExpiredModal";
import NoShopModal from "../NoShopModal/NoShopModal";
import { WidgetSettingsProvider } from "../../providers/WidgetSettingsContext";

const Layout = () => {
  const [_, width] = useViewport();
  const location = useLocation();

  // Временные флаги для проверки (замените на реальную логику)
  const [hasTariff, setHasTariff] = useState(true);
  const [hasShop, setHasShop] = useState(false);

  // Получаем реальные данные о магазинах из localStorage
  useEffect(() => {
    const updateShopStatus = () => {
      const shopsJson = localStorage.getItem("shops");
      const shops = shopsJson ? JSON.parse(shopsJson) : [];
      setHasShop(shops && shops.length > 0);
    };

    updateShopStatus();

    // Слушаем изменения localStorage
    window.addEventListener("storage", updateShopStatus);
    // Также проверяем изменения в том же окне периодически
    const interval = setInterval(updateShopStatus, 500);

    return () => {
      window.removeEventListener("storage", updateShopStatus);
      clearInterval(interval);
    };
  }, []);

  // Страницы, доступные без тарифа
  const tariffAllowedPages = ["/other/tariffs", "/other/profile"];
  const isTariffAllowedPage = tariffAllowedPages.includes(location.pathname);

  // Страницы, доступные без магазина (только профиль)
  // const shopAllowedPages = ["/other/profile", "/other/shops", "/other/tariffs"];
  // const isShopAllowedPage = shopAllowedPages.includes(location.pathname);

  // Приоритет: тариф важнее магазина
  // Если нет тарифа - показываем модалку тарифа
  const shouldShowTariffModal = !hasTariff && !isTariffAllowedPage;

  // Если есть тариф, но нет магазина - показываем модалку магазина
  // const shouldShowShopModal = hasTariff && !hasShop && !isShopAllowedPage;

  // Страницы без хэдэра и навбара
  const isPaymentPage = location.pathname.includes("/other/payment");

  return (
    <WidgetSettingsProvider>
      <div className="relative">
        {!isPaymentPage && <Header />}
        {!isPaymentPage && (width <= 710 ? <NavBarMobil /> : <NavBar />)}

        <Outlet />

        <TariffExpiredModal isOpen={shouldShowTariffModal} />
        {/* <NoShopModal isOpen={shouldShowShopModal} /> */}
      </div>
    </WidgetSettingsProvider>
  );
};

export default Layout;
