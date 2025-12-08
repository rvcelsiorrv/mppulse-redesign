import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "../../Modal";
import { DatePicker, Radio } from "antd";
import dayjs from "dayjs";
import locale from "antd/es/date-picker/locale/ru_RU";
import { showMessage } from "../../../utils/notify";
import axios from "axios";

export default function CostPriceDatesModal({
  pairs,
  importResult,
  onCancel,
  onComplete,
}) {
  const initialDates = useMemo(
    () => Array.from({ length: pairs.length }, () => null),
    [pairs]
  );

  const [dateValues, setDateValues] = useState(initialDates);
  const [openPickerIndex, setOpenPickerIndex] = useState(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [defaultDateIndex, setDefaultDateIndex] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const skipNextRadioChangeRef = useRef(false);
  const closingPickerRef = useRef(false);

  useEffect(() => {
    setDateValues(initialDates);
    setSubmitAttempted(false);
    setDefaultDateIndex(null);
  }, [initialDates]);

  const handleDateChange = (index, value) => {
    const normalizedValue =
      value && dayjs.isDayjs(value) ? value.startOf("day") : null;
    setDateValues((prev) =>
      prev.map((existingValue, idx) =>
        idx === index ? normalizedValue : existingValue
      )
    );
  };

  const isSaveDisabled = pairs.length === 0 || !importResult;

  const handleSave = async () => {
    if (isSubmitting) {
      return;
    }

    setSubmitAttempted(true);

    const hasMissingDates = dateValues.some(
      (value) => !(value && dayjs.isDayjs(value) && value.isValid())
    );

    if (hasMissingDates) {
      showMessage("error", "Необходимо указать дату для всех значений");
      return;
    }

    const dateArray = pairs.map(({ cost, fulfillment }, index) => {
      const entry = {};
      const pickedDate = dateValues[index];
      const formattedDate =
        pickedDate && dayjs.isDayjs(pickedDate) && pickedDate.isValid()
          ? pickedDate.format("YYYY-MM-DD")
          : "0";

      if (cost) {
        entry[cost.key] = formattedDate;
      }

      if (fulfillment) {
        entry[fulfillment.key] = formattedDate;
      }

      if (defaultDateIndex === index) {
        entry.is_default = true;
      }

      return entry;
    });

    if (!importResult) {
      console.warn(
        "Результаты импорта недоступны. Проверьте, был ли завершён мастер импорта."
      );
      console.log("Даты:", JSON.stringify({ date: dateArray }, null, 2));
      if (onComplete) {
        onComplete({ dateArray, combinedPayload: null });
      }
      return;
    }

    const {
      all = [],
      invalidData = [],
      validData = [],
      ...restResult
    } = importResult;

    console.log("Результаты импорта:", { all, invalidData, validData });

    if (Object.keys(restResult).length > 0) {
      console.log("Дополнительные данные импорта:", restResult);
    }

    const sanitizedItems = validData.map(({ __index, ...item }) => {
      const normalized = { ...item };

      Object.keys(normalized).forEach((key) => {
        if (
          (key.startsWith("cost_price") || key.startsWith("ff")) &&
          (normalized[key] === undefined ||
            normalized[key] === null ||
            normalized[key] === "")
        ) {
          normalized[key] = "0";
        }
      });

      return normalized;
    });

    const combinedPayload = {
      items: sanitizedItems,
      dates: dateArray,
    };

    console.log("Итоговый JSON:", JSON.stringify(combinedPayload, null, 2));

    const userInfoRaw = localStorage.getItem("userInfo");
    let userId = null;

    try {
      userId = userInfoRaw ? JSON.parse(userInfoRaw)?.id : null;
    } catch (error) {
      console.error("Не удалось распарсить userInfo из localStorage:", error);
    }

    const shopId = localStorage.getItem("selectedShop");

    if (!userId || !shopId) {
      showMessage("error", "Ошибка");
      return;
    }

    const token = localStorage.getItem("authToken");
    const baseUrl = import.meta.env.VITE_BASE_URL;

    setIsSubmitting(true);

    try {
      const response = await axios.post(
        `${baseUrl}/v1/cost_prices/batch`,
        combinedPayload,
        {
          params: {
            user_id: userId,
            shop_id: shopId,
          },
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: token } : {}),
          },
        }
      );

      showMessage("success", "Данные отправлены");

      if (onComplete) {
        onComplete({
          combinedPayload,
          dateArray,
          sanitizedItems,
          all,
          invalidData,
          validData,
          restResult,
          responseData: response?.data ?? null,
        });
      }
    } catch (error) {
      console.error("Ошибка при отправке данных о себестоимости:", error);

      const errorMessage =
        error?.response?.data?.message ??
        error?.response?.data?.error ??
        error?.message ??
        "Не удалось отправить данные";

      showMessage("error", errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onCancel}
      title="Укажите даты для себестоимости и фулфилмента"
      className="max-w-[520px] w-full"
    >
      <div className="flex flex-col gap-4 pt-4">
        {pairs.length === 0 ? (
          <p className="text-[12px] text-[#6C7A99]">
            Для текущей конфигурации нет полей себестоимости или фулфилмента.
          </p>
        ) : (
          <p className="text-[12px] text-[#6C7A99]">
            Выберите дату, которая будет применена к каждому полю себестоимости
            и фулфилмента
          </p>
        )}

        <div className="grid gap-3 max-h-[340px] overflow-y-auto pr-1">
          {pairs.map(({ id, cost, fulfillment }, index) => (
            <div
              key={id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <span className="text-[12px] font-medium text-[#1F2433]">
                    {cost?.label ?? ""}
                    {cost && fulfillment ? " / " : ""}
                    {fulfillment?.label ?? ""}
                  </span>
                  <div className="flex items-center gap-2">
                    <Radio
                      checked={defaultDateIndex === index}
                      onClick={(event) => {
                        if (defaultDateIndex === index) {
                          event.preventDefault();
                          skipNextRadioChangeRef.current = true;
                          setDefaultDateIndex(null);
                        }
                      }}
                      onChange={() => {
                        if (skipNextRadioChangeRef.current) {
                          skipNextRadioChangeRef.current = false;
                          return;
                        }
                        setDefaultDateIndex(index);
                      }}
                    >
                      <span className="text-[12px] text-[#1F2433]">
                        Использовать по умолчанию
                      </span>
                    </Radio>
                  </div>
                </div>
                <DatePicker
                  open={openPickerIndex === index}
                  onOpenChange={(isOpen) => {
                    if (isOpen) {
                      if (closingPickerRef.current) {
                        setOpenPickerIndex(null);
                        return;
                      }
                      setOpenPickerIndex(index);
                    } else {
                      setOpenPickerIndex(null);
                    }
                  }}
                  value={dateValues[index]}
                  onChange={(value) => {
                    handleDateChange(index, value);
                    closingPickerRef.current = true;
                    setOpenPickerIndex(null);
                    window.requestAnimationFrame(() => {
                      closingPickerRef.current = false;
                      setOpenPickerIndex(null);
                    });
                  }}
                  locale={locale}
                  format="DD.MM.YYYY"
                  allowClear
                  placeholder="Выберите дату"
                  className="w-full"
                  inputReadOnly
                  status={
                    submitAttempted &&
                    !(
                      dateValues[index] &&
                      dayjs.isDayjs(dateValues[index]) &&
                      dateValues[index].isValid()
                    )
                      ? "error"
                      : ""
                  }
                  getPopupContainer={(trigger) =>
                    trigger?.parentElement ?? document.body
                  }
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          {/* <button
            type="button"
            onClick={onCancel}
            className="flex h-9 items-center justify-center rounded-[8px] border border-[#CBD5E1] px-4 text-[14px] text-[#1F2433] transition hover:border-[#3F6BE8] hover:text-[#3F6BE8]"
          >
            Отмена
          </button> */}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaveDisabled || isSubmitting}
            className={`flex h-9 items-center justify-center rounded-[8px] px-4 text-[14px] text-white transition ${
              isSaveDisabled || isSubmitting
                ? "cursor-not-allowed bg-[#A0AEC0]"
                : "bg-[#3F6BE8] hover:bg-[#2E58D4]"
            }`}
          >
            {isSubmitting ? "Загрузка..." : "Импортировать"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
