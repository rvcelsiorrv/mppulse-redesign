import React, { useState, useMemo } from "react";
import { TariffsCard768 } from "./TariffsCards/TariffsCard768";
import { TariffsCard } from "./TariffsCards/TariffsCard";
import { PeriodToggle } from "./TariffsCards/PeriodToggle";

export const TariffsCardMain = ({ tariffsData }) => {
  const [selectedPeriod, setSelectedPeriod] = useState("1 месяц");

  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
  };

  // Преобразование данных API в формат компонентов
  const transformedTariffs = useMemo(() => {
    if (!tariffsData || !tariffsData.tariffs_by_periods) {
      return [];
    }

    // Определяем unit_amount для выбранного периода
    const unitAmount = selectedPeriod === "1 месяц" ? 1 : 3;

    // Находим период по unit_amount и duration_unit (months)
    const periodData = tariffsData.tariffs_by_periods.find(
      (p) => p.unit_amount === unitAmount && p.duration_unit === "months"
    );

    if (!periodData || !periodData.tariffs) {
      return [];
    }

    // Получаем активный тариф пользователя
    const userTariff = tariffsData.user_tariff;
    const userTariffTitle = userTariff?.title || "";
    const userTariffStatus = userTariff?.status;

    // Преобразуем тарифы в нужный формат
    return periodData.tariffs
      .map((tariff) => {
        // Преобразуем options в формат {title, description}
        const data = tariff.options
          ? tariff.options.map((opt) => {
              const parts = opt.text.split("\n");
              return {
                title: parts[0] || "",
                description: parts[1] || "",
              };
            })
          : [];

        // Определяем, является ли тариф активным
        // Тариф активен только если title совпадает И статус "active"
        const isActive =
          tariff.title === userTariffTitle && userTariffStatus === "active";

        // Проверяем is_trial на уровне тарифа (приоритет) или периода
        const isTrial =
          tariff.is_trial === true || periodData.is_trial === true;

        // Для триальных тарифов используем trial_unit_price, иначе unit_price
        const price =
          isTrial && tariff.trial_unit_price !== undefined
            ? tariff.trial_unit_price
            : tariff.unit_price || 0;

        return {
          id: tariff.id,
          title: `Тариф «${tariff.title}»`,
          description: tariff.header || "",
          data,
          price,
          badge: tariff.badge, // Передаем сам badge (может быть null или строкой)
          isTrial, // Передаем is_trial (из тарифа или периода)
          canPay: tariff.can_pay === true, // Дизейбл тарифа определяется только по can_pay
          isActive, // Передаем флаг активного тарифа
          // Данные для оплаты
          tariffId: tariff.id,
          durationUnit: periodData.duration_unit || "months",
          unitAmount: periodData.unit_amount || 1,
          originalTitle: tariff.title, // Оригинальное название без форматирования
          // Триальные данные (если тариф триальный)
          trialDurationUnit:
            isTrial && periodData.trial_duration_unit
              ? periodData.trial_duration_unit
              : null,
          trialUnitAmount:
            isTrial && periodData.trial_unit_amount !== undefined
              ? periodData.trial_unit_amount
              : null,
          trialUnitPrice:
            isTrial && tariff.trial_unit_price !== undefined
              ? tariff.trial_unit_price
              : null,
          // Оригинальные данные тарифа (для продления)
          origin: tariff.origin || null,
        };
      })
      .sort((a, b) => {
        // Сортируем в нужном порядке: Поддержка (3), Оптиум (2), Максимум (1)
        const order = { 3: 0, 2: 1, 1: 2 };
        return (order[a.id] ?? 999) - (order[b.id] ?? 999);
      });
  }, [tariffsData, selectedPeriod]);
  // Функция для рендеринга карточки тарифа
  const renderTariffCard = (tariff, index, use768 = false, device) => {
    const cardProps = {
      title: tariff.title,
      description: tariff.description,
      data: tariff.data,
      price: tariff.price,
      badge: tariff.badge, // Передаем badge (null или строка)
      isTrial: tariff.isTrial, // Передаем isTrial для определения текста кнопки
      canPay: tariff.canPay, // Передаем canPay для блокировки тарифа
      isActive: tariff.isActive, // Передаем isActive для блокировки активного тарифа
      selectedPeriod: selectedPeriod,
      // Данные для оплаты
      tariffId: tariff.tariffId,
      durationUnit: tariff.durationUnit,
      unitAmount: tariff.unitAmount,
      originalTitle: tariff.originalTitle,
      // Триальные данные
      trialDurationUnit: tariff.trialDurationUnit,
      trialUnitAmount: tariff.trialUnitAmount,
      trialUnitPrice: tariff.trialUnitPrice,
      origin: tariff.origin,
      id: index,
      device,
    };

    if (use768 && tariff.id === 1) {
      // Для тарифа "Максимум" (id: 1) в версии 768px при периоде "1 месяц" используем TariffsCard768
      return <TariffsCard768 key={tariff.id} {...cardProps} />;
    }

    return (
      <div
        key={tariff.id}
        className={`transition-all duration-700 rounded-[25px] ${
          tariff.canPay ? "hover:scale-102 hover:shadow-lg" : ""
        }`}
      >
        <TariffsCard {...cardProps} />
      </div>
    );
  };

  if (!transformedTariffs || transformedTariffs.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-gray-500">Тарифы не найдены</p>
      </div>
    );
  }

  // Фильтруем тарифы: "Поддержка" (id: 3) показываем только для периода "1 месяц"
  const tariffsToShow = transformedTariffs.filter(
    (tariff) => tariff.id !== 3 || selectedPeriod === "1 месяц"
  );

  // Разделяем тарифы: "Поддержка" отдельно, остальные вместе
  const supportTariff = tariffsToShow.find((t) => t.id === 3);
  const otherTariffs = tariffsToShow.filter((t) => t.id !== 3);

  return (
    <div>
      <div className="w-full flex justify-center">
        <PeriodToggle onPeriodChange={handlePeriodChange} />
      </div>

      {/* Мобильная и десктопная версия (min-[768px]:hidden min-[1400px]:flex) */}
      <div
        className={`mb-6 flex min-[768px]:hidden min-[1400px]:flex min-[360px]:flex-col min-[1400px]:flex-row items-center justify-center gap-[28px] min-[768px]:gap-[30px] transition-all duration-1000 delay-900`}
      >
        {supportTariff && renderTariffCard(supportTariff, 0, false, "mobile")}
        {otherTariffs.map((tariff, index) =>
          renderTariffCard(tariff, index + 1, false, "mobile")
        )}
      </div>

      {/* Версия для планшетов (hidden min-[768px]:flex min-[1400px]:hidden) */}
      <div
        className={`hidden min-[768px]:flex min-[1400px]:hidden ${
          selectedPeriod === "1 месяц"
            ? "min-[768px]:flex-col"
            : "min-[768px]:flex-row"
        } min-[1600px]:flex-row items-center justify-center gap-[38px] transition-all duration-1000 delay-900`}
      >
        <div className={`flex gap-[26.89px] transition-all duration-700`}>
          {supportTariff && renderTariffCard(supportTariff, 0, false, "pad")}
          {otherTariffs
            .filter((t) => t.id !== 1)
            .map((tariff, index) =>
              renderTariffCard(tariff, index + 1, false, "pad")
            )}
        </div>
        {otherTariffs
          .filter((t) => t.id === 1)
          .map((tariff, index) =>
            renderTariffCard(tariff, index, selectedPeriod === "1 месяц", "pad")
          )}
      </div>
    </div>
  );
};
