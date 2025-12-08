import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { SHOP_PROTECTION_ENABLED } from "../../config/shopProtection";
import { showMessage } from "../../utils/notify";

const ProtectedRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const location = useLocation();

  if (!user.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Проверяем наличие магазинов только если защита включена
  if (SHOP_PROTECTION_ENABLED) {
    const shopsJson = localStorage.getItem("shops");
    const shops = shopsJson ? JSON.parse(shopsJson) : [];
    const hasShops = shops && shops.length > 0;

    // Если магазинов нет и пользователь не на странице /other/*, показываем уведомление и редиректим на /other/profile
    if (!hasShops && !location.pathname.startsWith("/other")) {
      showMessage(
        "warning",
        "Добавьте магазин, чтобы открыть доступ к остальным разделам"
      );
      return <Navigate to="/other/profile" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
