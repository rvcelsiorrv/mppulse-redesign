import React from "react";
import ReactDOM from "react-dom/client";

import { ShopProvider } from "./admin/providers/ShopContext.jsx";
import { MessageProvider } from "./admin/providers/MessageProvider.jsx";
import { ArticlesProvider } from "./admin/providers/ArticlesContext.jsx";
// import PWAInstallPrompt from "./admin/components/PWAInstallPrompt/PWAInstallPrompt.jsx";
import App from "./App.jsx";
import { OnboardingProvider } from "./admin/providers/OnboardingContext.jsx";
// setFallbackApi will be called inside MessageProvider via context; keep import for clarity

// Регистрируем Service Worker для PWA
if ("serviceWorker" in navigator) {
  // Регистрируем при загрузке страницы
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        console.log("Service Worker зарегистрирован:", registration.scope);
      })
      .catch((registrationError) => {
        console.error("Ошибка регистрации Service Worker:", registrationError);
      });
  });

  // Также пробуем зарегистрировать сразу, если страница уже загружена
  if (document.readyState === "complete") {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch((error) => {
        console.error("Ошибка регистрации Service Worker:", error);
      });
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <ShopProvider>
    <ArticlesProvider>
      <MessageProvider>
        <OnboardingProvider>
          <App />
          {/* <PWAInstallPrompt /> */}
        </OnboardingProvider>
      </MessageProvider>
    </ArticlesProvider>
  </ShopProvider>
);
