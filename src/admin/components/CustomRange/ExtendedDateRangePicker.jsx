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

  const formatDate = (d) =>
    d
      ? format(d, "dd MMM yyyy", { locale: ru }).replace(
          /\s([а-яё]{3})\./gi,
          " $1"
        )
      : "—";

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
            className={`flex items-center justify-between max-[984px]:justify-center max-[984px]:gap-2.5 cursor-pointer rounded-[8px] bg-white px-4 min-w-[205px] max-[984px]:w-full ${
              isOperatingExpensesDatePicker
                ? "!border !border-[#DDE4F3] !rounded-[4px] !bg-[#F7F9FD] min-h-[30px]"
                : "min-h-[48px]"
            }`}
            onClick={() => setIsOpen(true)}
          >
            {date?.from ? (
              <>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M17.0511 2.18182H15V1.7784C15 1.29829 14.6136 0.909088 14.1335 0.909088C13.6563 0.909088 13.2642 1.29829 13.2642 1.7784V2.18182H6.78986V1.7784C6.78986 1.29829 6.40066 0.909088 5.92055 0.909088C5.44328 0.909088 5.05124 1.29829 5.05124 1.7784V2.18182H2.95179C2.17622 2.18182 1.54553 2.81251 1.54553 3.58523V17.6818C1.54553 18.4573 2.17622 19.088 2.95179 19.088H17.0483C17.8211 19.088 18.4517 18.4573 18.4517 17.6818V3.58523C18.4546 2.81251 17.8238 2.18182 17.0511 2.18182ZM18.0113 17.784C18.0113 18.1789 17.7045 18.4999 17.3295 18.4999H2.67332C2.29548 18.4999 1.9915 18.1789 1.9915 17.784L1.9915 6.80963H18.0113L18.0113 17.784ZM18.0113 5.08527H1.9915V3.58527C1.9915 3.05687 2.42331 2.62505 2.95171 2.62505H5.05117V3.32676H4.64775C4.52275 3.32676 4.42331 3.42619 4.42331 3.54836C4.42331 3.67336 4.52559 3.76996 4.64775 3.76996H5.07957C5.17332 4.15916 5.51706 4.43472 5.92048 4.43472C6.32389 4.43472 6.67048 4.15916 6.76139 3.76996H7.19037C7.31253 3.76996 7.41197 3.67053 7.41197 3.54836C7.41197 3.42336 7.3097 3.32676 7.19037 3.32676H6.7898V2.62505H13.2671V3.32676H12.8637C12.7387 3.32676 12.6392 3.42619 12.6392 3.54836C12.6392 3.67336 12.7415 3.76996 12.8637 3.76996H13.2955C13.3892 4.15916 13.733 4.43472 14.1364 4.43472C14.5426 4.43472 14.8864 4.15916 14.9773 3.76996H15.4063C15.5284 3.76996 15.6279 3.67053 15.6279 3.54836C15.6279 3.42336 15.5256 3.32676 15.4063 3.32676H15V2.62505H17.0484C17.5768 2.62505 18.0086 3.05687 18.0086 3.58527V5.08527H18.0113Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M5.16476 10.25V11.7386C5.16476 11.8778 5.05397 11.9886 4.9176 11.9886H3.48862C3.35226 11.9886 3.24146 11.875 3.24146 11.7386V10.25C3.24146 10.1108 3.35509 10 3.48862 10H4.91476C5.05397 10 5.16476 10.1136 5.16476 10.25Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M16.7614 10.25V11.7386C16.7614 11.8778 16.6477 11.9886 16.5114 11.9886H15.0852C14.946 11.9886 14.8352 11.875 14.8352 11.7386V10.25C14.8352 10.1108 14.9488 10 15.0852 10H16.5085C16.6477 10 16.7614 10.1136 16.7614 10.25Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M8.05681 10.1675C7.99715 10.1675 7.94033 10.1902 7.90056 10.2328L6.93465 11.1987L6.44032 10.7044C6.39771 10.6618 6.34089 10.6391 6.28407 10.6391C6.22441 10.6391 6.16759 10.6618 6.12782 10.7044C6.03975 10.7925 6.03975 10.9317 6.12782 11.0198L6.77838 11.6703C6.821 11.7129 6.87782 11.7357 6.93463 11.7357C6.99429 11.7357 7.05111 11.7129 7.09088 11.6703L8.21588 10.5453C8.2585 10.5027 8.28123 10.4459 8.28123 10.3891C8.28123 10.3323 8.2585 10.2726 8.21588 10.2328C8.17327 10.1902 8.11647 10.1675 8.05681 10.1675Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M10.9404 10.1675C10.8807 10.1675 10.8239 10.1902 10.7841 10.2328L9.81822 11.1987L9.32389 10.7044C9.28127 10.6618 9.22446 10.6391 9.16764 10.6391C9.10798 10.6391 9.05116 10.6618 9.01139 10.7044C8.96877 10.747 8.94604 10.801 8.94604 10.8607C8.94604 10.9203 8.96877 10.9771 9.01139 11.0198L9.66195 11.6703C9.70457 11.7129 9.76138 11.7357 9.82104 11.7357C9.8807 11.7357 9.93752 11.7129 9.97729 11.6703L11.1023 10.5453C11.1449 10.5027 11.1676 10.4459 11.1676 10.3891C11.1676 10.3323 11.1449 10.2726 11.1023 10.2328C11.0568 10.1902 11 10.1675 10.9404 10.1675Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M13.8239 10.1675C13.7643 10.1675 13.7074 10.1902 13.6677 10.2328L12.7018 11.1987L12.2074 10.7044C12.1648 10.6618 12.108 10.6391 12.0512 10.6391C11.9915 10.6391 11.9347 10.6618 11.8949 10.7044C11.8523 10.747 11.8296 10.801 11.8296 10.8607C11.8296 10.9203 11.8523 10.9771 11.8949 11.0198L12.5455 11.6703C12.5881 11.7129 12.6449 11.7357 12.7017 11.7357C12.7614 11.7357 12.8182 11.7129 12.858 11.6703L13.983 10.5453C14.0711 10.4573 14.0711 10.3181 13.983 10.23C13.9404 10.1902 13.8836 10.1675 13.8239 10.1675Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M5.16476 13.0792V14.5707C5.16476 14.7099 5.05397 14.8178 4.9176 14.8178H3.48862C3.35226 14.8178 3.24146 14.707 3.24146 14.5707V13.0792C3.24146 12.94 3.35509 12.832 3.48862 12.832H4.91476C5.05397 12.832 5.16476 12.94 5.16476 13.0792Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M16.7614 13.0792V14.5707C16.7614 14.7099 16.6477 14.8178 16.5114 14.8178H15.0852C14.946 14.8178 14.8352 14.707 14.8352 14.5707V13.0792C14.8352 12.94 14.9488 12.832 15.0852 12.832H16.5085C16.6477 12.832 16.7614 12.94 16.7614 13.0792Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M8.05672 12.9971C7.99706 12.9971 7.94024 13.0198 7.90047 13.0624L6.93456 14.0283L6.44023 13.534C6.39762 13.4914 6.3408 13.4687 6.28398 13.4687C6.22432 13.4687 6.1675 13.4914 6.12489 13.534C6.03682 13.6221 6.03682 13.7613 6.12489 13.8493L6.77545 14.4999C6.81807 14.5425 6.87489 14.5653 6.9317 14.5653C6.99136 14.5653 7.04818 14.5425 7.08796 14.4999L8.21296 13.3749C8.25557 13.3323 8.2783 13.2755 8.2783 13.2158C8.2783 13.1562 8.25557 13.0993 8.21296 13.0596C8.17318 13.0198 8.11638 12.9971 8.05672 12.9971Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M10.9404 12.9971C10.8807 12.9971 10.8239 13.0198 10.7841 13.0624L9.81822 14.0283L9.32389 13.534C9.28127 13.4914 9.22446 13.4687 9.16764 13.4687C9.10798 13.4687 9.05116 13.4914 9.01139 13.534C8.96877 13.5766 8.94604 13.6334 8.94604 13.6903C8.94604 13.7499 8.96877 13.8067 9.01139 13.8465L9.66195 14.4971C9.70457 14.5397 9.76138 14.5624 9.82104 14.5624C9.8807 14.5624 9.93752 14.5397 9.97729 14.4971L11.1023 13.3721C11.1449 13.3295 11.1676 13.2726 11.1676 13.213C11.1676 13.1533 11.1449 13.0965 11.1023 13.0567C11.0568 13.0198 11 12.9971 10.9404 12.9971Z"
                    fill="#3F6BE8"
                  />
                  <path
                    d="M13.8239 12.9971C13.7642 12.9971 13.7074 13.0198 13.6676 13.0624L12.7017 14.0283L12.2074 13.534C12.1648 13.4914 12.108 13.4687 12.0512 13.4687C11.9915 13.4687 11.9347 13.4914 11.8949 13.534C11.8068 13.6221 11.8068 13.7613 11.8949 13.8494L12.5455 14.4999C12.5881 14.5425 12.6449 14.5653 12.7017 14.5653C12.7614 14.5653 12.8182 14.5425 12.858 14.4999L13.983 13.3749C14.071 13.2868 14.071 13.1476 13.983 13.0596C13.9404 13.0198 13.8836 12.9971 13.8239 12.9971Z"
                    fill="#3F6BE8"
                  />
                  <rect
                    x="2"
                    y="2.5"
                    width="16"
                    height="3.5"
                    rx="1"
                    fill="#6C7A99"
                  />
                </svg>
                <span
                  className={`flex items-center gap-5 text-[14px] text-[#1F2A44] ${
                    isOperatingExpensesDatePicker
                      ? "!text-[#6C7A99] !text-[12px]"
                      : ""
                  }`}
                >
                  <span>{formatDate(date.from)}</span> <span>–</span>{" "}
                  <span>{formatDate(date.to)}</span>
                </span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect width="20" height="20" rx="4" fill="#F5F8FB" />
                  <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M14.6843 7.50314C14.8552 7.67399 14.8552 7.95101 14.6843 8.12186L10.3093 12.4968C10.1385 12.6677 9.86152 12.6677 9.69066 12.4968L5.31564 8.12186C5.14479 7.95101 5.14479 7.67399 5.31564 7.50314C5.48649 7.33229 5.76351 7.33229 5.93436 7.50314L10 11.5688L14.0657 7.50314C14.2365 7.33229 14.5135 7.33229 14.6843 7.50314Z"
                    fill="#6C7A99"
                  />
                </svg>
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
