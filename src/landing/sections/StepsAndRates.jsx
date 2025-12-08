import React, { useState, useEffect, useRef, useCallback } from "react";
import { BigCard } from "../components/StepsAndRates/BigCard";
import { RateCard } from "../components/StepsAndRates/RateCard";
import { PeriodToggle } from "../components/StepsAndRates/PeriodToggle";
import { RateCard768 } from "../components/StepsAndRates/RateCard768";
import { useStaggeredAnimation } from "../hooks/useIntersectionObserver";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useContent } from "../context/ContentContext";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export const StepsAndRates = ({ isAdmin }) => {
  const [selectedPeriod, setSelectedPeriod] = useState("1 месяц");
  const [isRerendering, setIsRerendering] = useState(false);
  const [rerenderCardStates, setRerenderCardStates] = useState([
    false,
    false,
    false,
  ]);
  const [titleAnimation, setTitleAnimation] = useState({
    show: false,
    assemble: false,
    magnetic: false,
  });

  const { content, updateField, loading } = useContent();

  // Локальное состояние для тарифов
  const [localTariffs, setLocalTariffs] = useState([]);

  // Инициализация локального состояния при загрузке контента
  useEffect(() => {
    if (content?.tariffs?.rates && localTariffs.length === 0) {
      setLocalTariffs(content.tariffs.rates);
    }
  }, [content?.tariffs?.rates]);

  // Debounced функция для обновления контекста
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 500),
    [updateField]
  );

  // Используем Intersection Observer для анимации секции
  const [sectionRef, isSectionVisible, , cardStates] = useStaggeredAnimation({
    threshold: 0.1,
    rootMargin: "0px",
    triggerOnce: true,
    delay: 300,
    childCount: 3, // Количество карточек
    staggerDelay: 200,
  });

  // Функция для расчета цены в зависимости от периода
  const calculatePrice = (basePrice, period) => {
    // if (period === "3 месяца") {
    //   return Math.round(basePrice * 0.75);
    // }
    return basePrice;
  };

  const handlePeriodChange = (period) => {
    if (period === selectedPeriod) return;

    setIsRerendering(true);
    setRerenderCardStates([false, false, false]);

    setTimeout(() => {
      setSelectedPeriod(period);
      setIsRerendering(false);

      const cardDelays = [100, 200, 300];
      cardDelays.forEach((delay, index) => {
        setTimeout(() => {
          setRerenderCardStates((prev) => {
            const newStates = [...prev];
            newStates[index] = true;
            return newStates;
          });
        }, delay);
      });
    }, 300);
  };

  // Запускаем анимацию заголовка когда секция становится видимой
  useEffect(() => {
    if (isSectionVisible) {
      // Анимация заголовка с эффектом сборки
      const titleTimers = [
        setTimeout(
          () => setTitleAnimation((prev) => ({ ...prev, show: true })),
          100
        ),
        setTimeout(
          () => setTitleAnimation((prev) => ({ ...prev, assemble: true })),
          300
        ),
        setTimeout(
          () => setTitleAnimation((prev) => ({ ...prev, magnetic: true })),
          500
        ),
      ];

      return () => {
        titleTimers.forEach((timer) => clearTimeout(timer));
      };
    }
  }, [isSectionVisible]);

  // ---- Редактор заголовка ----
  const titleEditor = useEditor({
    extensions: [StarterKit],
    content: content?.tariffs?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("tariffs.title", editor.getHTML());
    },
  });

  // Обновляем редактор при изменении контента
  useEffect(() => {
    if (!titleEditor || !content?.tariffs?.title) return;

    const safeSetContent = (editor, newContent) => {
      // Обновляем только если редактор не в фокусе и контент отличается
      if (!editor.isFocused && editor.getHTML() !== newContent) {
        editor.commands.setContent(newContent);
      }
    };

    safeSetContent(titleEditor, content.tariffs.title);
  }, [content?.tariffs?.title, titleEditor]);

  // ---- Обработчики тарифов с локальным состоянием ----
  const handleTariffChange = (tariffIndex, field, value) => {
    // Обновляем локальное состояние сразу
    setLocalTariffs((prev) => {
      const newTariffs = [...prev];
      if (!newTariffs[tariffIndex]) {
        newTariffs[tariffIndex] = {
          name: "",
          description: "",
          basePrice: 0,
          basePeriod: "1 месяц",
          features: [],
          discount: false,
          halfYearPrice: 0,
        };
      }
      newTariffs[tariffIndex] = {
        ...newTariffs[tariffIndex],
        [field]: value,
      };
      return newTariffs;
    });

    // Debounced обновление в контексте
    debouncedUpdateField(`tariffs.rates[${tariffIndex}].${field}`, value);
  };

  // Обработчики изменений для тарифов
  const handleTariffNameChange = (tariffIndex, newName) => {
    handleTariffChange(tariffIndex, "name", newName);
  };

  const handleTariffDescriptionChange = (tariffIndex, newDescription) => {
    handleTariffChange(tariffIndex, "description", newDescription);
  };

  const handleTariffPriceChange = (tariffIndex, newPrice) => {
    handleTariffChange(tariffIndex, "basePrice", parseInt(newPrice));
  };

  const handleBasePeriodChange = (tariffIndex, newPeriod) => {
    handleTariffChange(tariffIndex, "basePeriod", newPeriod);
  };

  const handleHalfYearPriceChange = (tariffIndex, newPrice) => {
    handleTariffChange(tariffIndex, "halfYearPrice", parseInt(newPrice));
  };

  const handleDiscountChange = (newDiscount) => {
    debouncedUpdateField("tariffs.discountText", newDiscount);
  };

  const handleFeatureChange = (tariffIndex, featureIndex, field, value) => {
    // Обновляем локальное состояние сразу
    setLocalTariffs((prev) => {
      const newTariffs = [...prev];
      if (!newTariffs[tariffIndex]) return newTariffs;

      const newFeatures = [...(newTariffs[tariffIndex].features || [])];
      if (!newFeatures[featureIndex]) {
        newFeatures[featureIndex] = { title: "", description: "" };
      }
      newFeatures[featureIndex] = {
        ...newFeatures[featureIndex],
        [field]: value,
      };

      newTariffs[tariffIndex] = {
        ...newTariffs[tariffIndex],
        features: newFeatures,
      };

      return newTariffs;
    });

    // Debounced обновление в контексте
    debouncedUpdateField(
      `tariffs.rates[${tariffIndex}].features[${featureIndex}].${field}`,
      value
    );
  };

  // Функция для безопасного получения данных тарифа
  const getTariffData = (index) => {
    if (!localTariffs[index]) {
      return {
        name: "",
        description: "",
        basePrice: 0,
        basePeriod: "1 месяц",
        features: [],
        discount: false,
        halfYearPrice: 0,
      };
    }
    return localTariffs[index];
  };

  return (
    <div
      ref={sectionRef}
      className="steps-and-rates-section relative h-[2052px] min-[768px]:h-[1396px] min-[1400px]:h-[1270px] min-[1600px]:h-[1370px]"
    >
      <div className="content-container min-[360px]:px-[20px] min-[768px]:px-[4%] min-[1600px]:px-[18.7%]">
        <div className="max-[768px]:w-full min-[1400px]:max-[1600px]:w-[1300px] absolute -top-[57px] min-[768px]:-top-[122px] min-[1600px]:-top-[128px] left-1/2 -translate-x-1/2 z-20">
          <BigCard isAdmin={isAdmin} />
        </div>
        <div
          className={`pt-[493px] min-[768px]:pt-[342px] min-[1400px]:pt-[490px] flex flex-col items-center justify-center transition-all duration-1000 ${
            isSectionVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8"
          }`}
        >
          <p
            id="tarif"
            className={`text-[28px] min-[768px]:text-[47.04px] font-bold leading-[115%] tracking-[-1.5px] mb-[17px] min-[768px]:mb-[26px] min-[1600px]:mb-[38px] text-center text-white ${
              titleAnimation.show ? "opacity-100" : "opacity-0"
            } transition-all duration-1000 ease-out`}
          >
            {isAdmin ? (
              <EditorContent editor={titleEditor} />
            ) : (
              <span
                className={`inline-block transition-all duration-700 ease-out ${
                  titleAnimation.assemble
                    ? "opacity-100 translate-x-0 scale-100"
                    : "opacity-0 -translate-x-8 scale-75"
                } ${titleAnimation.magnetic ? "animate-pulse" : ""}`}
                dangerouslySetInnerHTML={{
                  __html: content?.tariffs?.title || "Тарифы",
                }}
              />
            )}
          </p>
          <PeriodToggle
            isAdmin={isAdmin}
            onPeriodChange={handlePeriodChange}
            discountText={content?.tariffs?.discountText || "33% скидка"}
            onDiscountChange={handleDiscountChange}
          />
          <div
            className={`flex min-[768px]:hidden min-[1400px]:flex min-[360px]:flex-col min-[1400px]:flex-row items-center justify-center gap-[28px] min-[768px]:gap-[30px] transition-all duration-1000 delay-900 ${
              isSectionVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div
              className={`${
                selectedPeriod === "3 месяца"
                  ? "opacity-40"
                  : "hover:scale-105 hover:shadow-lg"
              } transition-all duration-700 rounded-full ${
                isRerendering
                  ? rerenderCardStates[0]
                    ? "translate-y-0 scale-100"
                    : "translate-y-4 scale-95"
                  : cardStates[0]
                  ? "translate-y-0 scale-100"
                  : "translate-y-4 scale-95"
              }`}
            >
              <RateCard
                discount
                title={getTariffData(0).name}
                description={getTariffData(0).description}
                data={getTariffData(0).features}
                price={calculatePrice(
                  getTariffData(0).basePrice,
                  selectedPeriod
                )}
                halfYearPrice={calculatePrice(
                  getTariffData(0).halfYearPrice,
                  selectedPeriod
                )}
                selectedPeriod={selectedPeriod}
                basePeriod={getTariffData(0).basePeriod}
                onBasePeriodChange={handleBasePeriodChange}
                isAdmin={isAdmin}
                tariffIndex={0}
                onTitleChange={handleTariffNameChange}
                onDescriptionChange={handleTariffDescriptionChange}
                onPriceChange={handleTariffPriceChange}
                onFeatureChange={handleFeatureChange}
                onHalfYearPriceChange={handleHalfYearPriceChange}
              />
            </div>
            <div
              className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                isRerendering
                  ? rerenderCardStates[1]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                  : cardStates[1]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <RateCard
                discount={getTariffData(1).discount}
                title={getTariffData(1).name}
                description={getTariffData(1).description}
                data={getTariffData(1).features}
                price={calculatePrice(
                  getTariffData(1).basePrice,
                  selectedPeriod
                )}
                halfYearPrice={calculatePrice(
                  getTariffData(1).halfYearPrice,
                  selectedPeriod
                )}
                selectedPeriod={selectedPeriod}
                basePeriod={getTariffData(1).basePeriod}
                onBasePeriodChange={handleBasePeriodChange}
                isAdmin={isAdmin}
                tariffIndex={1}
                onTitleChange={handleTariffNameChange}
                onDescriptionChange={handleTariffDescriptionChange}
                onPriceChange={handleTariffPriceChange}
                onFeatureChange={handleFeatureChange}
                onHalfYearPriceChange={handleHalfYearPriceChange}
              />
            </div>
            <div
              className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                isRerendering
                  ? rerenderCardStates[2]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                  : cardStates[2]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <RateCard
                discount={getTariffData(2).discount}
                title={getTariffData(2).name}
                description={getTariffData(2).description}
                data={getTariffData(2).features}
                price={calculatePrice(
                  getTariffData(2).basePrice,
                  selectedPeriod
                )}
                halfYearPrice={calculatePrice(
                  getTariffData(2).halfYearPrice,
                  selectedPeriod
                )}
                selectedPeriod={selectedPeriod}
                basePeriod={getTariffData(2).basePeriod}
                onBasePeriodChange={handleBasePeriodChange}
                isAdmin={isAdmin}
                tariffIndex={2}
                onTitleChange={handleTariffNameChange}
                onDescriptionChange={handleTariffDescriptionChange}
                onPriceChange={handleTariffPriceChange}
                onFeatureChange={handleFeatureChange}
                onHalfYearPriceChange={handleHalfYearPriceChange}
              />
            </div>
          </div>
          <div
            className={`hidden min-[768px]:flex min-[1400px]:hidden min-[768px]:flex-col min-[1600px]:flex-row items-center justify-center gap-[38px] transition-all duration-1000 delay-900 ${
              isSectionVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div
              className={`flex gap-[26.89px] transition-all duration-700 ${
                isRerendering
                  ? rerenderCardStates[0]
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                  : cardStates[0]
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <div
                className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                  isRerendering
                    ? rerenderCardStates[0]
                      ? "opacity-100 translate-y-0 scale-100"
                      : "opacity-0 translate-y-4 scale-95"
                    : cardStates[0]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                <RateCard
                  discount
                  title={getTariffData(0).name}
                  description={getTariffData(0).description}
                  data={getTariffData(0).features}
                  price={calculatePrice(
                    getTariffData(0).basePrice,
                    selectedPeriod
                  )}
                  halfYearPrice={calculatePrice(
                    getTariffData(0).halfYearPrice,
                    selectedPeriod
                  )}
                  selectedPeriod={selectedPeriod}
                  basePeriod={getTariffData(0).basePeriod}
                  onBasePeriodChange={handleBasePeriodChange}
                  isAdmin={isAdmin}
                  tariffIndex={0}
                  onTitleChange={handleTariffNameChange}
                  onDescriptionChange={handleTariffDescriptionChange}
                  onPriceChange={handleTariffPriceChange}
                  onFeatureChange={handleFeatureChange}
                  onHalfYearPriceChange={handleHalfYearPriceChange}
                />
              </div>
              <div
                className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                  isRerendering
                    ? rerenderCardStates[1]
                      ? "opacity-100 translate-y-0 scale-100"
                      : "opacity-0 translate-y-4 scale-95"
                    : cardStates[1]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                <RateCard
                  discount={getTariffData(1).discount}
                  title={getTariffData(1).name}
                  description={getTariffData(1).description}
                  data={getTariffData(1).features}
                  price={calculatePrice(
                    getTariffData(1).basePrice,
                    selectedPeriod
                  )}
                  halfYearPrice={calculatePrice(
                    getTariffData(1).halfYearPrice,
                    selectedPeriod
                  )}
                  selectedPeriod={selectedPeriod}
                  basePeriod={getTariffData(1).basePeriod}
                  onBasePeriodChange={handleBasePeriodChange}
                  isAdmin={isAdmin}
                  tariffIndex={1}
                  onTitleChange={handleTariffNameChange}
                  onDescriptionChange={handleTariffDescriptionChange}
                  onPriceChange={handleTariffPriceChange}
                  onFeatureChange={handleFeatureChange}
                  onHalfYearPriceChange={handleHalfYearPriceChange}
                />
              </div>
            </div>
            <div
              className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                isRerendering
                  ? rerenderCardStates[2]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                  : cardStates[2]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <RateCard768
                title={getTariffData(2).name}
                description={getTariffData(2).description}
                data={getTariffData(2).features}
                price={calculatePrice(
                  getTariffData(2).basePrice,
                  selectedPeriod
                )}
                halfYearPrice={calculatePrice(
                  getTariffData(2).halfYearPrice,
                  selectedPeriod
                )}
                selectedPeriod={selectedPeriod}
                basePeriod={getTariffData(2).basePeriod}
                onBasePeriodChange={handleBasePeriodChange}
                isAdmin={isAdmin}
                tariffIndex={2}
                onTitleChange={handleTariffNameChange}
                onDescriptionChange={handleTariffDescriptionChange}
                onPriceChange={handleTariffPriceChange}
                onFeatureChange={handleFeatureChange}
                onHalfYearPriceChange={handleHalfYearPriceChange}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
