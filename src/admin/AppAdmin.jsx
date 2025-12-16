import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout/Layout.jsx";
import Home from "./pages/Home/Home.jsx";
import LoginPage from "./pages/Login/LoginPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import "./App.css";
import TestTableComponent from "./pages/TestTableComponent/TestTableComponent.jsx";
import { RnpPage } from "./pages/Rnp/RnpPage.jsx";
import { AdvertisingPage } from "./pages/Advertising/AdvertisingPage.jsx";
import SettingsPage from "./pages/Settings/SettingsPage.jsx";
import GroupDetails from "./components/Settings/GroupCreation/GroupDetails.jsx";
import { useEffect, useState } from "react";
import axios from "axios";
import Loading from "./components/Loading/Loading.jsx";
// Импортируем apiClient для инициализации глобального interceptor для обработки 401 ошибок
import "./utils/apiClient";
import { DateRangeProvider } from "./providers/DateRangeContext.jsx";
import RegisterPage from "./pages/Register/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPassword/ForgotPasswordPage.jsx";
import { OtherPage } from "./pages/OtherPage/OtherPage.jsx";
import GuestRoute from "./components/GuestRoute/GuestRoute.jsx";
import ShopProtectedRoute from "./components/ShopProtectedRoute/ShopProtectedRoute.jsx";
import LinkingEmailForm from "./components/LinkingEmailForm/LinkingEmailForm.jsx";
import SupportButton from "./components/SupportButton/SupportButton.jsx";
import NotFound from "./pages/NotFound/NotFound.jsx";
import PersonalDataProcessing from "./pages/PersonalDataProcessing/PersonalDataProcessing.jsx";
import Offer from "./pages/Offer/Offer.jsx";
import PrivacyPolicy from "./pages/PrivacyPolicy/PrivacyPolicy.jsx";
import "./index.css";

function AppAdmin() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const telegram = window.Telegram?.WebApp;
    const isTelegramMiniApp = window.Telegram?.WebApp?.platform === "unknown";

    if (!isTelegramMiniApp) {
      // Мы в MiniApp - автоматическая авторизация
      handleMiniAppAuth(telegram.initDataUnsafe);
    } else {
      // Обычная веб-версия - показываем страницу логина
      setLoading(false);
    }
  }, []);

  const handleMiniAppAuth = async (tgData) => {
    try {
      // Сохраняем данные Telegram в localStorage
      localStorage.setItem("telegram_auth_data", JSON.stringify(tgData));

      // Отправляем данные на API
      const baseUrl = import.meta.env.VITE_BASE_URL || "https://app.mppulse.ru/api";
      const response = await axios.post(`${baseUrl}/v1/auth`, tgData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      // Получаем токен из заголовков
      const authToken =
        response.headers["Authorization"] ||
        response.headers["authorization"] ||
        response.headers["X-Auth-Token"] ||
        response.headers["x-auth-token"];

      if (authToken) {
        // Сохраняем токен в localStorage
        localStorage.setItem("authToken", authToken);
        // Создаем объект пользователя с флагом авторизации
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...tgData,
            isAuthenticated: true,
          })
        );

        // Сохраняем данные пользователя и магазины из ответа API
        if (response.data) {
          if (response.data.user) {
            localStorage.setItem(
              "userInfo",
              JSON.stringify(response.data.user)
            );
          }
          // Сохраняем магазины (даже если это пустой массив)
          const shops = response.data.shops || [];
          localStorage.setItem("shops", JSON.stringify(shops));
        } else {
          // Если данных нет, сохраняем пустой массив магазинов
          localStorage.setItem("shops", JSON.stringify([]));
        }

        setLoading(false);
      } else {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
    }
  };

  if (loading) return <Loading text={"Загрузка..."} />;

  return (
    <div className="admin-root">
      <DateRangeProvider>
        <SupportButton
          title={"Техподдержка"}
          href={"https://t.me/mppulse_support_bot"}
        />
        <Routes>
          <Route
            path="login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path="register"
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />
          <Route
            path="forgot-password"
            element={
              // <GuestRoute>
              <ForgotPasswordPage />
              // </GuestRoute>
            }
          />
          <Route
            path="linking-email"
            element={
              // <GuestRoute>
              <LinkingEmailForm />
              // </GuestRoute>
            }
          />
          <Route path="404" element={<NotFound />} />
          <Route path="terms" element={<PersonalDataProcessing />} />
          <Route path="oferta" element={<Offer />} />
          <Route path="konf" element={<PrivacyPolicy />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route
              path="other"
              element={<Navigate to="other/profile" replace />}
            />
            <Route path="other/*" element={<OtherPage />} />
            <Route
              index
              element={
                <ShopProtectedRoute>
                  <Home />
                </ShopProtectedRoute>
              }
            />
            <Route
              path="test-table"
              element={
                <ShopProtectedRoute>
                  <TestTableComponent />
                </ShopProtectedRoute>
              }
            />
            <Route
              path="rnp"
              element={
                <ShopProtectedRoute>
                  <RnpPage />
                </ShopProtectedRoute>
              }
            />
            <Route
              path="advertising"
              element={
                <ShopProtectedRoute>
                  <AdvertisingPage />
                </ShopProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={<Navigate to="settings/cost-price" replace />}
            />
            <Route
              path="settings/group-details/:id"
              element={
                <ShopProtectedRoute>
                  <GroupDetails />
                </ShopProtectedRoute>
              }
            />
            <Route
              path="settings/*"
              element={
                <ShopProtectedRoute>
                  <SettingsPage />
                </ShopProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </DateRangeProvider>
    </div>
  );
}

export default AppAdmin;
