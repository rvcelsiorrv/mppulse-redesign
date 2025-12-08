import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { showMessage } from "../../utils/notify";
import { paymentTariff } from "../../api/paymentTariff";
import { applyPromo } from "../../api/applyPromo";
import Loading from "../../components/Loading/Loading";

const PaymentPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [promoCode, setPromoCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [promoData, setPromoData] = useState(null); // Данные промокода из ответа сервера
  const [applyingPromo, setApplyingPromo] = useState(false); // Состояние загрузки при применении промокода

  // Получаем данные тарифа из state
  const tariffData = location.state;

  // Если данных нет, редиректим обратно
  useEffect(() => {
    if (!tariffData) {
      showMessage("error", "Данные тарифа не найдены");
      navigate("/other/tariffs");
    }
  }, [tariffData, navigate]);

  if (!tariffData) {
    return <Loading text="Загрузка..." />;
  }

  const {
    tariffId,
    title,
    description,
    price: regularPrice,
    isTrial,
    durationUnit,
    unitAmount,
    selectedPeriod,
    trialDurationUnit,
    trialUnitAmount,
    trialUnitPrice,
    origin,
  } = tariffData;

  // Функция для форматирования даты в формат DD.MM.YYYY
  const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  // Функция для добавления единиц времени к дате
  const addTimeUnits = (date, amount, unit) => {
    const result = new Date(date);
    if (unit === "days") {
      result.setDate(result.getDate() + amount);
    } else if (unit === "months") {
      result.setMonth(result.getMonth() + amount);
    } else if (unit === "years") {
      result.setFullYear(result.getFullYear() + amount);
    }
    return result;
  };

  // Если тариф триальный, используем триальные данные для расчета даты
  const today = new Date();
  let baseValidUntilDate; // Базовая дата окончания тарифа без промокода
  let validUntilDate; // Финальная дата (с учетом промокода, если применен)
  let renewalPrice;
  let renewalTotal; // Сумма списания с учетом выбранного периода

  // Сначала рассчитываем базовую дату окончания тарифа БЕЗ промокода
  if (
    isTrial &&
    trialDurationUnit &&
    trialUnitAmount !== null &&
    trialUnitAmount !== undefined
  ) {
    // Для триальных тарифов используем trial данные для расчета базовой даты
    baseValidUntilDate = addTimeUnits(
      today,
      trialUnitAmount,
      trialDurationUnit
    );
    // Для расчета суммы списания используем данные из origin
    renewalPrice = origin?.unit_price || regularPrice;
    const originUnitAmount = origin?.unit_amount || 1;
    const originDurationUnit = origin?.duration_unit || "months";
    // Сумма списания = цена за единицу * количество единиц из origin
    if (originDurationUnit === "months") {
      renewalTotal = renewalPrice * originUnitAmount;
    } else {
      renewalTotal = renewalPrice;
    }
  } else {
    // Для обычных тарифов используем обычные данные
    const months = unitAmount || 1;
    baseValidUntilDate = addTimeUnits(today, months, durationUnit || "months");
    renewalPrice = regularPrice;
    // Сумма списания = цена за единицу * количество единиц
    renewalTotal = renewalPrice * months;
  }

  // Если применен промокод, добавляем дни промокода к базовой дате
  if (
    promoData &&
    promoData.duration_unit &&
    promoData.unit_amount !== undefined
  ) {
    // Добавляем дни из промокода к базовой дате окончания тарифа
    validUntilDate = addTimeUnits(
      baseValidUntilDate,
      promoData.unit_amount,
      promoData.duration_unit
    );
  } else {
    // Если промокод не применен, используем базовую дату
    validUntilDate = baseValidUntilDate;
  }

  const validUntil = formatDate(validUntilDate);
  // Дата в "Срок действия до" и дата в тексте продления - одинаковые
  const autoRenewalDate = validUntil;

  // Определяем стоимость
  let monthlyCost;
  let total;
  let months;

  if (isTrial) {
    // Для триальных тарифов цена всегда 1 рубль
    monthlyCost = 1;
    // Для триальных тарифов срок берется из trial данных
    if (trialDurationUnit === "days") {
      total = 1; // Для триальных тарифов всегда 1 рубль
      months = 0; // Не показываем месяцы для дней
    } else {
      months = trialUnitAmount || 1;
      total = 1; // Для триальных тарифов всегда 1 рубль независимо от срока
    }
  } else {
    // Для обычных тарифов
    months = unitAmount || 1;
    monthlyCost = regularPrice;
    total = monthlyCost * months;
  }

  // Для отображения: isTrial работает только для 1 месяца или триальных тарифов
  const showFirstUse = isTrial;

  const handlePromoCodeApply = async () => {
    if (!promoCode.trim()) {
      showMessage("error", "Введите промокод");
      return;
    }

    try {
      setApplyingPromo(true);

      // Определяем параметры для запроса
      const requestDurationUnit =
        isTrial && trialDurationUnit
          ? trialDurationUnit
          : durationUnit || "months";
      const requestUnitAmount =
        isTrial && trialUnitAmount !== undefined
          ? trialUnitAmount
          : unitAmount || 1;

      const response = await applyPromo(
        tariffId,
        requestDurationUnit,
        requestUnitAmount,
        promoCode
      );

      // Если ответ содержит detail, это ошибка
      if (response.detail) {
        showMessage("error", response.detail);
        setPromoData(null);
        return;
      }

      // Проверяем, что ответ содержит необходимые поля для успешного применения
      if (
        response &&
        response.duration_unit &&
        response.unit_amount !== undefined
      ) {
        setPromoData(response);
        showMessage("success", "Промокод успешно применен");
      } else {
        showMessage("error", "Неверный ответ от сервера");
        setPromoData(null);
      }
    } catch (error) {
      console.error("Error applying promo code:", error);
      // Выводим сообщение об ошибке из detail или общее сообщение
      const errorMessage =
        error.message ||
        error.response?.data?.detail ||
        "Ошибка при применении промокода";
      showMessage("error", errorMessage);
      setPromoData(null);
    } finally {
      setApplyingPromo(false);
    }
  };

  const handlePayment = async () => {
    try {
      setLoading(true);

      // Определяем оригинальные данные тарифа (до применения промокода)
      // Для триальных тарифов используем trial данные, иначе обычные
      let requestDurationUnit;
      let requestUnitAmount;

      if (isTrial && trialDurationUnit && trialUnitAmount !== undefined) {
        requestDurationUnit = trialDurationUnit;
        requestUnitAmount = trialUnitAmount;
      } else {
        requestDurationUnit = durationUnit || "months";
        requestUnitAmount = unitAmount || 1;
      }

      // Промокод НЕ передаем в запрос оплаты
      const response = await paymentTariff(
        tariffId,
        requestDurationUnit,
        requestUnitAmount,
        "" // Промокод не передаем
      );

      // Если ответ содержит url (внешняя ссылка на платежную систему), открываем в новой вкладке
      if (response.url) {
        // Проверяем, является ли URL абсолютным (начинается с http:// или https://)
        let paymentUrl = response.url;

        // Если URL не начинается с http:// или https://, это не валидный URL для редиректа
        if (
          !paymentUrl.startsWith("http://") &&
          !paymentUrl.startsWith("https://")
        ) {
          console.error("Invalid payment URL format:", paymentUrl);
          showMessage("error", "Получена некорректная ссылка для оплаты");
          setLoading(false);
          return;
        }

        // Открываем абсолютный URL в новой вкладке
        window.open(paymentUrl, "_blank", "noopener,noreferrer");
        setLoading(false);
      } else if (response.detail) {
        // Если ответ содержит detail, показываем сообщение
        showMessage("error", response.detail);
        setLoading(false);
      } else {
        // Если нет ни url, ни detail, показываем общее сообщение
        showMessage("error", "Не удалось получить ссылку для оплаты");
        setLoading(false);
      }
    } catch (error) {
      console.error("Payment error:", error);
      if (error.response?.data?.detail) {
        showMessage("error", error.response.data.detail);
      } else {
        showMessage("error", "Произошла ошибка при обработке оплаты");
      }
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  // Функция для форматирования срока
  const formatDuration = () => {
    // Для поля "Срок" всегда используем оригинальные данные из origin (если есть)
    // или обычные данные тарифа
    let unit = durationUnit;
    let amount = unitAmount;

    if (origin && origin.duration_unit && origin.unit_amount !== undefined) {
      unit = origin.duration_unit;
      amount = origin.unit_amount;
    }

    if (unit === "months") {
      // Правильное склонение для месяцев
      const lastDigit = amount % 10;
      const lastTwoDigits = amount % 100;
      let monthWord = "месяц";

      if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
        monthWord = "месяцев";
      } else if (lastDigit === 1) {
        monthWord = "месяц";
      } else if (lastDigit >= 2 && lastDigit <= 4) {
        monthWord = "месяца";
      } else {
        monthWord = "месяцев";
      }

      return `${amount} ${monthWord}`;
    } else if (unit === "days") {
      // Правильное склонение для дней
      const lastDigit = amount % 10;
      const lastTwoDigits = amount % 100;
      let dayWord = "день";

      if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
        dayWord = "дней";
      } else if (lastDigit === 1) {
        dayWord = "день";
      } else if (lastDigit >= 2 && lastDigit <= 4) {
        dayWord = "дня";
      } else {
        dayWord = "дней";
      }

      return `${amount} ${dayWord}`;
    }
    // Для других единиц времени
    return `${amount} ${unit}`;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white py-8 px-4">
      <div className="w-full max-w-[500px] flex flex-col gap-6">
        {/* Кнопка "Назад" */}
        <button
          onClick={handleBack}
          className="cursor-pointer self-start flex items-center gap-2 text-[#1F2A44] hover:text-[#3F6BE8] transition-colors"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M15 18L9 12L15 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[14px]">Назад</span>
        </button>
        {/* Заголовок с тегом тестового периода */}
        <div className="flex items-center gap-3">
          <h1 className="text-[24px] font-bold text-[#1D1D1D] leading-[110%]">
            Тариф «{title}»
          </h1>
          {showFirstUse && (
            <div className="rounded-[8px] border border-[#4C3AFF] bg-[#F0F0FF] px-3 py-1">
              <span className="text-[12px] font-medium text-[#4C3AFF]">
                Тестовый период
              </span>
            </div>
          )}
        </div>

        {/* Описание */}
        <p className="text-[14px] text-[#1D1D1D] leading-[135%]">
          Оплата доступа к сервису MPpulse
        </p>

        {/* Детали */}
        <div className="flex flex-col border-t border-[#E3E8F5] pt-6 gap-4">
          <div className="flex justify-between items-center">
            <span className="text-[14px] text-[#1D1D1D]">Стоимость</span>
            <span className="text-[14px] text-[#1D1D1D]">
              {Number(monthlyCost).toLocaleString()} ₽
            </span>
          </div>

          <div className="flex justify-between items-center border-t border-[#E3E8F5] pt-4">
            <span className="text-[14px] text-[#1D1D1D]">Срок</span>
            <span className="text-[14px] text-[#1D1D1D]">
              {formatDuration()}
            </span>
          </div>

          <div className="flex justify-between items-center border-t border-[#E3E8F5] pt-4">
            <span className="text-[14px] text-[#1D1D1D]">
              Срок действия до:
            </span>
            <span className="text-[14px] text-[#1D1D1D]">{validUntil}</span>
          </div>

          {/* <div className="flex justify-between items-center border-t border-[#E3E8F5] pt-4">
            <span className="text-[14px] text-[#1D1D1D]">Почта</span>
            <span className="text-[14px] text-[#1D1D1D]">{email}</span>
          </div> */}

          <div className="flex justify-between items-center border-t border-[#E3E8F5] pt-4">
            <span className="text-[14px] font-bold text-[#1D1D1D]">Итого</span>
            <span className="text-[14px] font-bold text-[#1D1D1D]">
              {total.toLocaleString()} ₽
              {months > 1 && (
                <span className="text-[12px] font-normal text-[#6C7A99] ml-1">
                  ({monthlyCost.toLocaleString()} ₽/мес)
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Промокод */}
        <div className="flex gap-3">
          <input
            type="text"
            value={promoCode}
            onChange={(e) => {
              setPromoCode(e.target.value);
              // Сбрасываем данные промокода при изменении ввода
              if (promoData) {
                setPromoData(null);
              }
            }}
            placeholder="Введите промокод"
            disabled={applyingPromo}
            className="flex-1 bg-[#F7F9FD] border border-[#DDE4F3] rounded-[8px] px-4 h-[40px] focus:outline-none focus:ring-[1px] focus:border-[#3F6BE8] focus:ring-[#3F6BE8] placeholder:text-[#6C7A99] placeholder:text-[12px] text-[14px] text-[#1F2A44] disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={handlePromoCodeApply}
            disabled={applyingPromo || !promoCode.trim()}
            className="cursor-pointer bg-[#3F6BE8] text-white rounded-[8px] px-6 h-[40px] font-medium text-[14px] hover:bg-[#2E5BD8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {applyingPromo ? "Применение..." : "Применить"}
          </button>
        </div>
        {/* {promoData && (
          <p className="text-[12px] text-[#3DBB36] leading-[135%] text-center">
            Промокод "{promoData.code}" применен. Добавлено{" "}
            {promoData.unit_amount}{" "}
            {promoData.unit_amount === 1
              ? "день"
              : promoData.unit_amount < 5
              ? "дня"
              : "дней"}
          </p>
        )} */}

        {/* Кнопка оплаты */}
        <button
          onClick={handlePayment}
          disabled={loading}
          className="cursor-pointer w-full bg-[#3F6BE8] text-white rounded-[12px] py-4 font-bold text-[16px] uppercase hover:bg-[#2E5BD8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading
            ? "Обработка..."
            : total > 1
            ? "Купить"
            : showFirstUse
            ? "Попробовать"
            : "Подключить"}
        </button>

        {/* Предупреждение об автоматическом продлении */}
        <p className="text-[12px] text-[#6C7A99] leading-[135%] text-center">
          С {autoRenewalDate} подписка будет продлена автоматически,{" "}
          {renewalTotal.toLocaleString()} ₽ спишутся с вашей карты
        </p>
      </div>
    </div>
  );
};

export default PaymentPage;
