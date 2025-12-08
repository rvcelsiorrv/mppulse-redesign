import { useState, useEffect, useCallback } from "react";

const WIDGET_CONFIG_KEY = "widget-config";

// Дефолтная конфигурация виджетов
const defaultWidgetConfig = [
  { id: "clear_profit", title: "Чистая прибыль", visible: true, order: 0 },
  { id: "profitability", title: "Маржинальность, %", visible: true, order: 1 },
  { id: "total_sales", title: "Выручка", visible: true, order: 2 },
  { id: "orders_sum", title: "Сумма заказов", visible: true, order: 3 },
  {
    id: "wb_commission",
    title: "Комиссия маркетплейса",
    visible: true,
    order: 4,
  },
  {
    id: "acceptance_total",
    title: "Расходы на приёмку",
    visible: true,
    order: 5,
  },
  {
    id: "logistic_total",
    title: "Расходы на логистику",
    visible: true,
    order: 6,
  },
  { id: "advert_total", title: "Расходы на рекламу", visible: true, order: 7 },
  {
    id: "storage_total",
    title: "Расходы на хранение",
    visible: true,
    order: 8,
  },
  { id: "cogs_total", title: "Себестоимость", visible: true, order: 9 },
  { id: "roi", title: "Окупаемость инвестиций, %", visible: true, order: 10 },
  { id: "total_for_pay", title: "Итог к выплате", visible: true, order: 11 },
  { id: "tax", title: "Налоговая нагрузка", visible: true, order: 12 },
  { id: "additional_payment", title: "Доплаты", visible: true, order: 13 },
  { id: "penalty_total", title: "Штрафы", visible: true, order: 14 },
  { id: "hold_total", title: "Удержания", visible: true, order: 15 },
  {
    id: "for_pay",
    title: "Начислено к выплате до вычетов",
    visible: true,
    order: 16,
  },
  { id: "return_qty", title: "Суммарные возвраты", visible: true, order: 17 },
  { id: "sell_qty", title: "Суммарные продажи", visible: true, order: 18 },
  { id: "drr", title: "Доля рекламных расходов, %", visible: true, order: 19 },
  {
    id: "advert_camp_sum",
    title: "Расходы на кампании",
    visible: true,
    order: 20,
  },
  { id: "sell_sum", title: "Выручка", visible: true, order: 21 },
  { id: "advert_sum", title: "Реклама", visible: true, order: 22 },
];

export const useWidgetConfig = () => {
  const [widgetConfig, setWidgetConfig] = useState(defaultWidgetConfig);

  // Загружаем конфигурацию из localStorage при инициализации
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(WIDGET_CONFIG_KEY);
      if (savedConfig) {
        const parsedConfig = JSON.parse(savedConfig);
        setWidgetConfig(parsedConfig);
      }
    } catch (error) {}
  }, []);

  // Сохраняем конфигурацию в localStorage при изменении
  const saveWidgetConfig = (newConfig) => {
    try {
      localStorage.setItem(WIDGET_CONFIG_KEY, JSON.stringify(newConfig));
      setWidgetConfig(newConfig);
    } catch (error) {}
  };

  // Получаем только видимые виджеты, отсортированные по порядку
  const getVisibleWidgets = useCallback(() => {
    return widgetConfig
      .filter((widget) => widget.visible)
      .sort((a, b) => a.order - b.order);
  }, [widgetConfig]);

  // Получаем все виджеты для настроек (включая скрытые)
  const getAllWidgets = useCallback(() => {
    return [...widgetConfig].sort((a, b) => a.order - b.order);
  }, [widgetConfig]);

  return {
    widgetConfig,
    saveWidgetConfig,
    getVisibleWidgets,
    getAllWidgets,
  };
};
