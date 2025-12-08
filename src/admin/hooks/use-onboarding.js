import { useCallback, useEffect } from "react";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useOnboardingContext } from "../providers/OnboardingContext";
import { useNavigate } from "react-router-dom";

export const useOnboarding = (steps = [], stepsKey = "") => {
  const { isStepsCompleted, markStepsCompleted } = useOnboardingContext();
  const navigate = useNavigate();

  const start = useCallback(() => {
    if (!steps.length || !stepsKey) return;
    if (isStepsCompleted(stepsKey)) return;

    const driverObj = driver({
      showProgress: true,
      progressText: "{{current}} из {{total}}",
      allowClose: false,
      animate: true,
      overlayOpacity: 0.6,
      nextBtnText: "Далее",
      prevBtnText: "Назад",
      doneBtnText: "Готово",
      steps: steps,

      onNextClick: async (el, step, { driver, state }) => {
        const currentIndex = state.activeIndex ?? 0;
        const currentStep = steps[currentIndex];
        const nextStep = steps[currentIndex + 1];

        // 🔹 redirect шаг
        if (currentStep?.redirect) {
          driver.destroy();
          markStepsCompleted(stepsKey);
          navigate(currentStep.redirect);
          return;
        }

        // 🔹 Если этот шаг открывает модалку
        if (currentStep?.element === "#add-shop-admin") {
          const target = document.querySelector(currentStep.element);
          if (target) target.click();

          if (nextStep?.element) {
            try {
              await waitForElement(nextStep.element, 6000, 0);

              const img = document.querySelector("#instruct-img");
              if (img) {
                await waitForImageLoad(img, 3500);
              }
            } catch (err) {
              console.warn(
                "⏱ Не дождались картинки или элемента, продолжаем:",
                err
              );
            }
          }
        }

        // 🔹 Завершение
        if (driver.isLastStep()) {
          markStepsCompleted(stepsKey);
          driver.destroy();
        } else {
          driver.moveNext();
        }
      },
    });

    driverObj.drive();

    const handlePopState = () => driverObj.destroy();
    window.addEventListener("popstate", handlePopState);

    return () => {
      driverObj.destroy();
      window.removeEventListener("popstate", handlePopState);
      document.querySelector(".driver-overlay")?.remove();
      document.querySelector(".driver-popover")?.remove();
    };
  }, [steps, stepsKey, isStepsCompleted, markStepsCompleted, navigate]);

  useEffect(() => {
    return () => {
      document.querySelector(".driver-overlay")?.remove();
      document.querySelector(".driver-popover")?.remove();
    };
  }, []);

  return { start };
};

// 🔸 Ждём пока элемент появится в DOM
function waitForElement(selector, timeout = 6000, delay = 200) {
  return new Promise((resolve, reject) => {
    const start = performance.now();

    const check = () => {
      const el = document.querySelector(selector);
      if (el) {
        resolve(el);
      } else if (performance.now() - start > timeout) {
        reject(new Error(`Элемент ${selector} не найден за ${timeout}мс`));
      } else {
        requestAnimationFrame(check);
      }
    };

    setTimeout(check, delay);
  });
}

function waitForImageLoad(img, timeout = 5000) {
  return new Promise((resolve, reject) => {
    if (img.complete && img.naturalHeight !== 0) {
      // уже загружена
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      img.removeEventListener("load", onLoad);
      reject(new Error(`Картинка #${img.id} не загрузилась за ${timeout}мс`));
    }, timeout);

    const onLoad = () => {
      clearTimeout(timer);
      resolve();
    };

    img.addEventListener("load", onLoad);
  });
}
