import React, { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import Button from "../../components/Button";
import { CostPrice } from "../../components/Settings/CostPrice/CostPrice";
import { OperatingExpenses } from "../../components/Settings/OperatingExpenses/OperatingExpenses";
import { TaxRate } from "../../components/Settings/TaxRate/TaxRate";
import { GroupCreation } from "../../components/Settings/GroupCreation/GroupCreation";
import { ArticleMonitoring } from "../../components/Settings/ArticleMonitoring/ArticleMonitoring";
import GroupDetails from "../../components/Settings/GroupCreation/GroupDetails";

const SettingsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Получаем текущий путь для определения активной кнопки
  const currentPath = location.pathname;

  // Пункты меню настроек
  const settingsMenuItems = [
    {
      id: "cost-price",
      name: "Себестоимость",
      path: "/settings/cost-price",
    },
    {
      id: "operating-expenses",
      name: "Операционные расходы",
      path: "/settings/operating-expenses",
    },
    {
      id: "tax-rate",
      name: "Налоговая ставка",
      path: "/settings/tax-rate",
    },
    {
      id: "group-creation",
      name: "Создание групп",
      path: "/settings/group-creation",
    },
    {
      id: "article-monitoring",
      name: "Мониторинг артикулов",
      path: "/settings/article-monitoring",
    },
    {
      id: "group-details",
      name: "Детали группы",
      path: "/settings/group-details/:id",
    },
  ];

  // Обработчик навигации
  const handleNavigation = (item) => {
    navigate(item.path);
  };

  // Список валидных путей настроек (без group-details, т.к. он обрабатывается отдельным маршрутом)
  const validPaths = [
    "/settings/cost-price",
    "/settings/operating-expenses",
    "/settings/tax-rate",
    "/settings/group-creation",
    "/settings/article-monitoring",
  ];

  // Если путь не валидный и не group-details, перенаправляем на 404
  if (
    !validPaths.includes(currentPath) &&
    !currentPath.includes("/settings/group-details/")
  ) {
    return <Navigate to="404" replace />;
  }

  return (
    <div className="w-full mx-auto max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px]">
      <p className="text-[14px] text-[#1F2A44] font-bold my-[14px_14px] leading-[20.3px]"></p>
      {/* Контент страницы */}
      <div>
        {currentPath === "/settings/cost-price" && <CostPrice />}

        {currentPath === "/settings/operating-expenses" && (
          <OperatingExpenses />
        )}

        {currentPath === "/settings/tax-rate" && <TaxRate />}

        {currentPath === "/settings/group-creation" && <GroupCreation />}

        {currentPath === "/settings/article-monitoring" && (
          <ArticleMonitoring />
        )}
        {currentPath.includes("/settings/group-details/") && <GroupDetails />}
      </div>
    </div>
  );
};

export default SettingsPage;
