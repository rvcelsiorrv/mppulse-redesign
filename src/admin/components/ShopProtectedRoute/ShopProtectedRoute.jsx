import React from "react";
import { Navigate } from "react-router-dom";
import { SHOP_PROTECTION_ENABLED } from "../../config/shopProtection";

const ShopProtectedRoute = ({ children }) => {
  // Если защита отключена, пропускаем всех
  if (!SHOP_PROTECTION_ENABLED) {
    return children;
  }

  // Проверяем наличие магазинов
  const shopsJson = localStorage.getItem("shops");
  const shops = shopsJson ? JSON.parse(shopsJson) : [];
  const hasShops = shops && shops.length > 0;

  // Если магазинов нет, редиректим на /other/profile
  if (!hasShops) {
    return <Navigate to="/other/profile" replace />;
  }

  return children;
};

export default ShopProtectedRoute;
