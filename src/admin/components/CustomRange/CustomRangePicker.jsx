import { format, addMonths } from "date-fns";
import { useState, useEffect } from "react";
import { ru } from "date-fns/locale";
import { Calendar } from "./Calendar";
import { Popover, PopoverTrigger, PopoverContent } from "./Popover";
import calendarCub from "../../assets/calendarCub.svg";
import Button from "../Button";
import plus from "../../assets/ic_baseline-plus.svg";
import { showMessage } from "../../utils/notify";

export function CustomDateRangePicker({
  date,
  setDate,
  tempDateRange,
  setTempDateRange,
  fromTime,
  setFromTime,
  toTime,
  setToTime,
  isOpen,
  setIsOpen,
  handleDateRangeApply,
  handleDateRangeReset,
  onSingleDateSelect,
  labelText,
  iconOnly = false,
  customTrigger,
  singleMode,
  expired = true,
  singleRange,
  isDatePickerForFilter = true,
  singleModeForOperatingExpenses,
  isMainDatePickerNotSecondary = false,
  isExpensesRangePicker = false,
  isSebeDatePicker = false,
}) {
  const [active, setActive] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const ButtonName = (
    <h3 className="flex items-center px-[21px] gap-2">
      Добавить <img src={plus} alt="+" />
    </h3>
  );

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  // Обработчик клика вне календаря
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isOpen) {
        // Проверяем, что клик не по самому календарю и его содержимому
        const calendarElement = document.querySelector(
          '[data-slot="popover-content"]'
        );
        const triggerElement = document.querySelector(
          '[data-slot="popover-trigger"]'
        );

        if (calendarElement && triggerElement) {
          const isClickInsideCalendar = calendarElement.contains(event.target);
          const isClickOnTrigger = triggerElement.contains(event.target);

          if (!isClickInsideCalendar && !isClickOnTrigger) {
            setIsOpen(false);
          }
        }
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen, setIsOpen]);

  const buttonClass = (label) =>
    `btn btn-sm w- justify-center min-h-[40px] text-[13px] text-[#4B5675] ${
      active === label ? "text-primary bg-white" : "text-[#4B5675] bg-white"
    }`;

  return (
    <div className="relative max-[711px]:w-[100%]">
      {/* {!iconOnly && (
        <label
          className={`absolute top-[-10px] px-1 left-1 z-10 text-sm font-medium text-gray-900 before:content-[''] before:absolute before:top-1/2 before:left-0 before:w-full before:h-1/2 ${expired ? "before:bg-transparent" : "before:bg-[#FCFCFC]"} before:z-[-1]`}
          style={{ color: "#99A1B7", fontSize: "11px", zIndex: 49 }}
        >
          <div className="absolute inset-0 rounded top-[8px] px-1 w-full h-[2px] -z-10 bg-[#FCFCFC]"></div>
          {labelText}
        </label>
      )} */}

      <Popover
        open={isOpen}
        className={`${singleMode == true ? "" : ""}`}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (open && date?.from) {
            setTempDateRange({
              from: date.from,
              to: date.to,
            });
          }
        }}
      >
        <PopoverTrigger asChild>
          {!singleMode ? (
            singleRange ? (
              <div onClick={() => setIsOpen(true)}>
                <Button
                  key={"add"}
                  name={ButtonName}
                  width={133}
                  height={36}
                  isHover={true}
                  isActive={true}
                />
              </div>
            ) : (
              <div
                className={`${
                  isMainDatePickerNotSecondary
                    ? "!min-h-[36px] !border-[#CCD6EA] !rounded-[8px] !bg-white"
                    : ""
                } ${
                  singleModeForOperatingExpenses
                    ? "!min-h-[30px] flex items-center !text-[12px] text-[#6C7A99]"
                    : ""
                } xl:flex md:flex justify-between gap-2 input items-center cursor-pointer text-[14px] border border-[#DDE4F3] bg-[#F7F9FD] rounded-[4px] max-h-[30px] ps-[8px] py-[8px] leading-0 pe-[10px] ${
                  expired ? "expired" : ""
                }`}
                onClick={() => setIsOpen(true)}
              >
                {date?.from ? (
                  date.to ? (
                    <>
                      <div className="flex w-full justify-between gap-1">
                        <div className="flex md:flex gap-1 leading-[14px]">
                          <p className="text-[12px] font-[400]">
                            {format(date.from, "dd/MM/yyyy", { locale: ru })}
                          </p>
                          <span className="xl:block md:block hidden"> — </span>
                          <p className="text-[12px] font-[400]">
                            {format(date.to, "dd/MM/yyyy", { locale: ru })}
                          </p>
                        </div>
                        <img src={calendarCub} alt="#" />
                      </div>
                    </>
                  ) : (
                    <>
                      {format(date.from, "dd.MM.yyyy", { locale: ru })}
                      <img src={calendarCub} alt="#" />
                    </>
                  )
                ) : singleModeForOperatingExpenses ? (
                  date?.from ? (
                    <div className="flex items-center w-full gap-[6px] justify-start">
                      <img src={calendarCub} alt="#" />
                      <span
                        className={`!min-h-[30px] leading-[12px] text-[#1F2A44] ${
                          isDatePickerForFilter
                            ? ""
                            : "!text-[12px] text-[#6C7A99]"
                        }`}
                      >
                        {format(date.from, "dd.MM.yyyy", { locale: ru })}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center w-full gap-[6px] justify-between">
                      <span
                        className={`leading-[12px] text-[#1F2A44] ${
                          isDatePickerForFilter
                            ? ""
                            : "!text-[12px] text-[#6C7A99]"
                        }`}
                      >
                        Выбрать дату
                      </span>
                      <img src={calendarCub} alt="#" />
                    </div>
                  )
                ) : (
                  <div className="flex items-center w-full gap-2 justify-between">
                    <span
                      className={`leading-[12px] text-[#1F2A44] ${
                        isDatePickerForFilter
                          ? ""
                          : "!text-[12px] text-[#6C7A99]"
                      }`}
                    >
                      Выбрать дату
                    </span>
                    <img src={calendarCub} alt="#" />
                  </div>
                )}
              </div>
            )
          ) : isSebeDatePicker ? (
            <div onClick={() => setIsOpen(true)}>
              <Button
                key={"add"}
                name={ButtonName}
                width={133}
                height={36}
                isHover={true}
                isActive={true}
              />
            </div>
          ) : (
            <div
              className={`w-full flex justify-between gap-2 input items-center cursor-pointer text-[14px] ${
                expired ? "expired" : ""
              }`}
              onClick={() => setIsOpen(true)}
            >
              <button
                className={`w-full flex items-center gap-[6px] ${
                  isExpensesRangePicker
                    ? "bg-[#F7F9FD] border border-[#DDE4F3] rounded-[4px] h-[30px] flex-row-reverse justify-between px-2 min-w-[1px]"
                    : "bg-white border border-[#CCD6EA] rounded-[8px] h-[36px] flex-row justify-center min-w-[138px]"
                }
            `}
              >
                <img
                  src="/calendarIcon.svg"
                  alt=""
                  className="w-[11px] h-[11px]"
                />
                <p
                  className={`${
                    isExpensesRangePicker
                      ? "text-[12px] text-[#6C7A99]"
                      : "text-[14px]"
                  } font-normal text-sm leading-[100%] tracking-[0%] align-middle
              font-style: Regular
              leading-trim: CAP_HEIGHT`}
                >
                  {singleMode || singleModeForOperatingExpenses ? (
                    date?.from ? (
                      format(date.from, "dd/MM/yyyy", { locale: ru })
                    ) : (
                      <span>{isExpensesRangePicker ? "Выбрать дату" : ""}</span>
                    )
                  ) : date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "dd.MM.yyyy", { locale: ru })} —{" "}
                        {format(date.to, "dd.MM.yyyy", { locale: ru })}
                      </>
                    ) : (
                      format(date.from, "dd.MM.yyyy", { locale: ru })
                    )
                  ) : (
                    <span>Выбрать дату</span>
                  )}
                </p>
              </button>
            </div>
          )}
        </PopoverTrigger>

        <PopoverContent
          className={`bg-white rounded-[16px] shadow-md z-[9999] ${
            singleMode === true ? "w-[281px]" : ""
          }`}
          side="bottom"
          align="start"
        >
          <div className="bg-white">
            <Calendar
              mode={
                singleMode || singleModeForOperatingExpenses
                  ? "single"
                  : "range"
              }
              numberOfMonths={
                singleMode || singleModeForOperatingExpenses
                  ? 1
                  : isMobile || singleRange === true
                  ? 1
                  : 2
              }
              selected={
                singleMode || singleModeForOperatingExpenses
                  ? tempDateRange?.from
                  : tempDateRange
              }
              onSelect={(selectedDate) => {
                if (singleMode || singleModeForOperatingExpenses) {
                  if (onSingleDateSelect) {
                    onSingleDateSelect(selectedDate);
                    // show notification that date selected
                    if (!isSebeDatePicker) {
                      try {
                        showMessage("success", `Дата изменена`);
                      } catch (e) {}
                    }
                  } else {
                    setTempDateRange({ from: selectedDate, to: selectedDate });
                    setDate({ from: selectedDate, to: selectedDate });
                    setIsOpen(false);
                    // show notification that date selected
                    if (!isSebeDatePicker) {
                      try {
                        showMessage("success", `Дата изменена`);
                      } catch (e) {}
                    }
                  }
                } else {
                  setTempDateRange(selectedDate);
                  // если выбран диапазон целиком (есть from и to), показать уведомление
                  if (selectedDate?.from && !selectedDate?.to) return;

                  if (
                    selectedDate?.from &&
                    selectedDate?.to &&
                    selectedDate?.from !== selectedDate?.to
                  ) {
                    setDate(selectedDate);
                  }
                  if (selectedDate?.from && selectedDate?.to) {
                    if (!isSebeDatePicker) {
                      try {
                        showMessage("success", `Дата изменена`);
                      } catch (e) {}
                    }
                  }
                }
              }}
              defaultMonth={
                tempDateRange?.from instanceof Date
                  ? tempDateRange.from
                  : tempDateRange?.from?.toDate?.() || new Date()
              }
              toMonth={
                singleMode || singleModeForOperatingExpenses
                  ? undefined
                  : addMonths(tempDateRange?.from || new Date(), 1)
              }
              className={"ps-1"}
            />
            {singleMode === true ||
            singleRange ||
            singleModeForOperatingExpenses ? (
              <div className="w-full flex justify-center gap-2 mt-2">
                <button
                  className="w-full bg-[#3F6BE8] text-white text-[14px] font-[400] px-[23px] py-[5px] rounded-[8px]"
                  onClick={() => {
                    const today = new Date();
                    if (onSingleDateSelect) {
                      onSingleDateSelect(today);
                      if (!isSebeDatePicker) {
                        try {
                          showMessage("success", `Дата изменена`);
                        } catch (e) {}
                      }
                    } else {
                      setTempDateRange({ from: today, to: today });
                      setDate({ from: today, to: today });
                      setIsOpen(false);
                      if (!isSebeDatePicker) {
                        try {
                          showMessage("success", `Дата изменена`);
                        } catch (e) {}
                      }
                    }
                  }}
                >
                  Сегодня
                </button>
                <button
                  className="w-full bg-white text-[#1F2A44] border border-[#E2E8F8] text-[14px] hover:border-[#3F6BE8] hover:bg-[#3F6BE8] hover:text-white font-[400] px-[23px] py-[5px] rounded-[8px]  transition-colors"
                  onClick={() => {
                    if (handleDateRangeReset) {
                      handleDateRangeReset();
                    } else {
                      setTempDateRange({ from: null, to: null });
                      setDate({ from: null, to: null });
                      // Для сингл календарей также вызываем onSingleDateSelect с null
                      if (onSingleDateSelect) {
                        onSingleDateSelect(null);
                      }
                    }
                    setIsOpen(false);
                    try {
                      showMessage("success", `Дата сброшена`);
                    } catch (e) {}
                  }}
                >
                  Сбросить
                </button>
              </div>
            ) : (
              <div className="w-full flex justify-center gap-2 mt-2">
                <button
                  className="w-full bg-[#3F6BE8] text-white border border-[#E2E8F8] text-[14px] font-[400] px-[23px] py-[5px] rounded-[8px]"
                  onClick={() => {
                    const today = new Date();
                    setTempDateRange({ from: today, to: today });
                    setDate({ from: today, to: today });
                    setIsOpen(false);
                    if (!isSebeDatePicker) {
                      try {
                        showMessage("success", `Дата изменена`);
                      } catch (e) {}
                    }
                  }}
                >
                  Сегодня
                </button>
                <button
                  className="w-full bg-[white] text-[#1F2A44] text-[14px] font-[400] px-[23px] py-[5px] rounded-[8px] hover:border-[#3F6BE8] hover:bg-[#3F6BE8] hover:text-white transition-colors"
                  onClick={() => {
                    if (handleDateRangeReset) {
                      handleDateRangeReset();
                    } else {
                      setTempDateRange({ from: null, to: null });
                      setDate({ from: null, to: null });
                    }
                    setIsOpen(false);
                    try {
                      showMessage("success", `Дата сброшена`);
                    } catch (e) {}
                  }}
                >
                  Сбросить
                </button>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
