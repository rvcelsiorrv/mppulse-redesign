import React, { useState, useEffect } from "react";
import Modal from "../Modal";
import { Switch } from "antd";
import { useMediaQuery } from "react-responsive";
import "../ColumnSettings/ColumnSettings.css";

const MetricSettings = ({
  isOpen,
  onClose,
  metrics = [],
  onMetricSettingsChange,
  initialSettings = {},
}) => {
  const smScreen = useMediaQuery({ query: "(max-width: 768px)" });
  const [metricSettings, setMetricSettings] = useState({});

  // Инициализация настроек метрик
  useEffect(() => {
    if (isOpen && metrics.length > 0) {
      const settings = {};
      metrics.forEach((metric) => {
        const key = metric.key || metric;
        const title =
          typeof metric === "string" ? metric : metric.title || metric.key;
        settings[key] = {
          visible: initialSettings[key]?.visible !== false,
          title: String(title),
        };
      });
      setMetricSettings(settings);
    }
  }, [isOpen, metrics, initialSettings]);

  // Обработка изменения видимости метрики
  const handleVisibilityChange = (metricKey) => {
    setMetricSettings((prev) => {
      const newSettings = {
        ...prev,
        [metricKey]: {
          ...prev[metricKey],
          visible: !prev[metricKey].visible,
        },
      };

      // Проверяем, что хотя бы одна метрика остается видимой
      const visibleCount = Object.values(newSettings).filter(
        (s) => s.visible
      ).length;

      if (visibleCount === 0) {
        // Если все метрики скрыты, не применяем изменение
        return prev;
      }

      return newSettings;
    });
  };

  // Применение настроек
  const handleApply = () => {
    onMetricSettingsChange({
      settings: metricSettings,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Настройка метрик"
      isTableChange={true}
    >
      <div className="column-settings">
        {/* Список метрик */}
        <div className="!overflow-x-hidden column-settings-list mt-5">
          <div className="border-b border-[#E3E8F5] flex items-center justify-center px-5 py-2 gap-3 text-[14px] font-medium">
            <div className="flex flex-1 items-center justify-start">
              Метрика
            </div>
            <div className="min-w-[50px] min-[768px]:min-w-[90px] flex items-center justify-center">
              {smScreen ? (
                <svg
                  width="24px"
                  height="24px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M15.0007 12C15.0007 13.6569 13.6576 15 12.0007 15C10.3439 15 9.00073 13.6569 9.00073 12C9.00073 10.3431 10.3439 9 12.0007 9C13.6576 9 15.0007 10.3431 15.0007 12Z"
                    stroke="#000000"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12.0012 5C7.52354 5 3.73326 7.94288 2.45898 12C3.73324 16.0571 7.52354 19 12.0012 19C16.4788 19 20.2691 16.0571 21.5434 12C20.2691 7.94291 16.4788 5 12.0012 5Z"
                    stroke="#000000"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <p>Показать</p>
              )}
            </div>
          </div>
          {Object.entries(metricSettings).map(([metricKey, settings]) => {
            if (!settings) return null;
            return (
              <div key={metricKey} className="column-settings-item">
                <div className="column-settings-item-content">
                  <div className="column-settings-item-info">
                    <span className="ml-[10px] column-settings-item-title !text-[14px] truncate">
                      {settings.title}
                    </span>
                  </div>

                  <div className="column-settings-item-controls">
                    <div className="column-settings-toggles !flex !flex-row">
                      <div className="min-w-[50px] min-[768px]:min-w-[90px] flex items-center justify-center">
                        <Switch
                          className="custom-switch-admin"
                          checked={settings.visible}
                          onChange={() => handleVisibilityChange(metricKey)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Кнопки управления */}
        <div className="column-settings-actions">
          <div className="flex gap-4 w-full">
            <button
              onClick={handleApply}
              className="flex-1 bg-blue-600 text-white py-2 px-2 rounded-lg transition-colors cursor-pointer hover:bg-blue-700"
            >
              Применить
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-white text-[#1F2A44] py-2 px-2 rounded-lg border border-[#CCD6EA] cursor-pointer hover:border-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
            >
              Отмена
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default MetricSettings;
