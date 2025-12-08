import { useState, useEffect } from "react";
import { format, subDays, addMonths, isSameDay } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar } from "./Calendar";
import { Popover, PopoverTrigger, PopoverContent } from "./Popover";
import { showMessage } from "../../utils/notify";
import calendarCub from "../../assets/calendarCub.svg";
import { useViewport } from "../../hooks/use-viewport";

export function ExtendedDateRangePicker({
  date,
  setDate,
  isOpen,
  setIsOpen,
  handleDateRangeApply,
  handleDateRangeReset,
  className,
  disableFutureDates = false,
  isOperatingExpensesDatePicker = false,
}) {
  const [tempDateRange, setTempDateRange] = useState(date);
  const [activePreset, setActivePreset] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [height, _] = useViewport();

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 768);
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  // Автоматически определяем активную кнопку при изменении даты
  useEffect(() => {
    if (date?.from && date?.to) {
      const matchedPreset = getActivePreset(date);
      setActivePreset(matchedPreset);
    } else {
      setActivePreset("");
    }
  }, [date]);

  // Функция для проверки соответствия диапазона пресету
  const checkPresetMatch = (range, days) => {
    if (!range?.from || !range?.to) return false;

    const yesterday = subDays(new Date(), 1);
    const expectedFrom = subDays(yesterday, days - 1);

    // Проверяем, что диапазон соответствует пресету
    return (
      isSameDay(range.from, expectedFrom) && isSameDay(range.to, yesterday)
    );
  };

  // Определяем активную кнопку на основе текущего диапазона
  const getActivePreset = (range) => {
    if (checkPresetMatch(range, 7)) return "week";
    if (checkPresetMatch(range, 30)) return "30";
    if (checkPresetMatch(range, 90)) return "90";
    return "";
  };

  const buttonClass = (label) =>
    `w-full text-center px-3 h-[36px] rounded-[6px] text-[13px] border border-[#E5EAF3] cursor-pointer ${
      activePreset === label
        ? "bg-[#3F6BE8] text-white"
        : "bg-white text-[#1F2A44] hover:text-white hover:bg-[#3F6BE8]"
    }`;

  const applyPreset = (label, days) => {
    const to = subDays(new Date(), 1); // Вчерашний день (исключаем сегодня)
    const from = subDays(to, days - 1);
    const range = { from, to };
    setTempDateRange(range);
    setDate(range);
    setActivePreset(label);
    // Вызываем handleDateRangeApply чтобы обновить даты в родительском компоненте
    handleDateRangeApply?.(range);
    setIsOpen(false);
  };

  const formatDate = (d) => (d ? format(d, "dd.MM.yyyy", { locale: ru }) : "—");

  return (
    <div className={`relative max-[984px]:w-full ${className}`}>
      <Popover
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (open && date?.from) {
            setTempDateRange(date);
          }
        }}
      >
        <PopoverTrigger asChild>
          <div
            className={`flex items-center justify-between max-[984px]:justify-center max-[984px]:gap-2.5 cursor-pointer border !border-[#CCD6EA] rounded-[8px] bg-white px-2 min-w-[205px] max-[984px]:w-full ${
              isOperatingExpensesDatePicker
                ? "!border !border-[#DDE4F3] !rounded-[4px] !bg-[#F7F9FD] min-h-[30px]"
                : "min-h-[36px]"
            }`}
            onClick={() => setIsOpen(true)}
          >
            {date?.from ? (
              <>
                <span
                  className={`text-[14px] text-[#1F2A44] ${
                    isOperatingExpensesDatePicker
                      ? "!text-[#6C7A99] !text-[12px]"
                      : ""
                  }`}
                >
                  {formatDate(date.from)} — {formatDate(date.to)}
                </span>
                <img src={calendarCub} alt="calendar" />
              </>
            ) : (
              <>
                <span className="text-[12px] text-[#6C7A99]">Выбрать даты</span>
                <img src={calendarCub} alt="calendar" />
              </>
            )}
          </div>
        </PopoverTrigger>

        <PopoverContent
          className={`bg-white rounded-[16px] shadow-lg p-4 flex flex-col w-auto z-[9999] ${
            height < 700
              ? "max-h-[55vh] overflow-y-auto scrollbar-thin scrollbar-thumb-[#DDE4F3] scrollbar-track-transparent"
              : ""
          }`}
          side="bottom"
          align="start"
        >
          <div className="flex gap-4 max-md:flex-col max-md:items-center">
            {/* Календарь */}
            <div>
              <Calendar
                mode="range"
                numberOfMonths={isMobile ? 1 : 2}
                selected={tempDateRange}
                onSelect={(selected) => {
                  setTempDateRange(selected);
                  if (selected?.from && selected?.to) {
                    const matchedPreset = getActivePreset(selected);
                    setActivePreset(matchedPreset);
                  } else {
                    setActivePreset("");
                  }
                }}
                defaultMonth={tempDateRange?.from || new Date()}
                toMonth={addMonths(tempDateRange?.from || new Date(), 1)}
                disabled={disableFutureDates ? [{ after: new Date() }] : []}
                modifiersStyles={{
                  range_middle: {
                    backgroundColor: "#E3ECFF",
                    color: "#1F2A44",
                  },
                  range_start: {
                    backgroundColor: "#3F6BE8",
                    color: "white",
                    borderRadius: "8px 0 0 8px",
                  },
                  range_end: {
                    backgroundColor: "#3F6BE8",
                    color: "white",
                    borderRadius: "0 8px 8px 0",
                  },
                  disabled: {
                    opacity: 0.4,
                    pointerEvents: "none",
                    color: "#A0AEC0",
                  },
                }}
              />
            </div>

            {/* Пресеты справа */}
            <div className="flex flex-col gap-2 border-l border-[#E5EAF3] max-md:border-none pl-4 max-md:pl-0 min-w-[160px] max-md:w-full">
              <button
                className={buttonClass("week")}
                onClick={() => applyPreset("week", 7)}
              >
                Неделя
              </button>
              <button
                className={buttonClass("30")}
                onClick={() => applyPreset("30", 30)}
              >
                Последние 30 дней
              </button>
              <button
                className={buttonClass("90")}
                onClick={() => applyPreset("90", 90)}
              >
                Последние 90 дней
              </button>
            </div>
          </div>

          {/* Нижние кнопки */}
          <div className="flex max-md:flex-col max-md:gap-y-[10px] items-center justify-between pt-4 border-t border-[#E5EAF3] max-md:border-none">
            {/* Выбранные даты */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 border border-[#DDE4F3] rounded-[8px] px-3 h-[36px] bg-[#F7F9FD] text-[14px] text-[#1F2A44] min-w-[120px] justify-center">
                {tempDateRange?.from
                  ? format(tempDateRange.from, "dd.MM.yyyy", { locale: ru })
                  : "Дата начала"}
              </div>
              <span className="text-[#6C7A99]">—</span>
              <div className="flex items-center gap-2 border border-[#DDE4F3] rounded-[8px] px-3 h-[36px] bg-[#F7F9FD] text-[14px] text-[#1F2A44] min-w-[120px] justify-center">
                {tempDateRange?.to
                  ? format(tempDateRange.to, "dd.MM.yyyy", { locale: ru })
                  : "Дата конца"}
              </div>
            </div>

            {/* Кнопки действий */}
            <div className="text-[14px] flex justify-end gap-2 max-md:w-full">
              <button
                className="text-[#1F2A44] border border-[#DDE4F3] max-md:w-full px-4 h-[36px] rounded-[8px] hover:border-[#3F6BE8] hover:bg-[#3F6BE8] hover:text-white cursor-pointer"
                onClick={() => {
                  handleDateRangeReset?.();
                  // Устанавливаем диапазон "последняя неделя" по умолчанию
                  const to = subDays(new Date(), 1); // Вчерашний день (исключаем сегодня)
                  const from = subDays(to, 6); // 7 дней включая вчера
                  const defaultRange = { from, to };
                  setTempDateRange(defaultRange);
                  setDate(defaultRange);
                  setActivePreset("week");
                  setIsOpen(false);
                  showMessage("success", "Установлен диапазон по умолчанию");
                }}
              >
                Сбросить
              </button>
              <button
                className="bg-[#3F6BE8] text-white px-4 h-[36px] max-md:w-full rounded-[8px] hover:bg-[#2F57C8] cursor-pointer"
                onClick={() => {
                  handleDateRangeApply?.(tempDateRange);
                  setDate(tempDateRange);
                  setIsOpen(false);
                }}
              >
                Готово
              </button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
