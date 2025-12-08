import React from "react";
import { useLocation } from "react-router-dom";
import { ProfilePage } from "../ProfilePage/ProfilePage";
import { TariffsPage } from "../TariffsPage/TariffsPage";
import { ShopsPage } from "../ShopsPage/ShopsPage";
import PaymentPage from "../PaymentPage/PaymentPage";
import NotFound from "../NotFound/NotFound";

export const OtherPage = () => {
  const location = useLocation();

  // Получаем текущий путь для определения активной кнопки
  const currentPath = location.pathname;

  // Список валидных путей
  const validPaths = [
    "/other/profile",
    "/other/tariffs",
    "/other/shops",
    "/other/payment",
  ];

  // Если путь не валидный, показываем 404
  if (!validPaths.includes(currentPath)) {
    return <NotFound />;
  }

  // Страница оплаты не должна быть в контейнере с отступами
  if (currentPath === "/other/payment") {
    return <PaymentPage />;
  }

  return (
    <div className="flex flex-col mx-auto gap-5 max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px] pt-[18px]">
      {currentPath === "/other/profile" && <ProfilePage />}
      {currentPath === "/other/tariffs" && <TariffsPage />}
      {currentPath === "/other/shops" && <ShopsPage />}
    </div>
  );
};
