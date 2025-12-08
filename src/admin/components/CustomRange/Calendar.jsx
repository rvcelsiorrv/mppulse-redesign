import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "./utils";
import { ru } from "date-fns/locale";
import { format } from "date-fns";

function Calendar({ className, classNames, showOutsideDays = true, ...props }) {
  const mode = props.mode || "single";

  const modeSpecific =
    mode === "single"
      ? {
          selected: "!bg-[#3F6BE8] text-white rounded-[3px] z-[999]",
        }
      : {
          range_start: "!bg-[#3F6BE8] text-white rounded-[3px] z-[999]",
          range_end: "!bg-[#3F6BE8] text-white rounded-[3px] z-[999]",
          range_middle: "!bg-[#3F6BE8] text-white rounded-[3px] z-[999]",
        };
  const isSunday = (date) => {
    return date.getDay() === 0; // 0 = воскресенье
  };

  // Функция для скрытия воскресений
  // const isDayHidden = (date) => {
  //   return isSunday(date);
  // };

  const { fromMonth, toMonth, ...rest } = props;

  return (
    <DayPicker
      locale={ru}
      showOutsideDays={showOutsideDays}
      fixedWeeks={true}
      className={cn("", className)}
      classNames={{
        ...modeSpecific,
        months: "relative flex flex-col sm:flex-row gap-[30px]",
        month: "w-full",
        month_caption:
          "relative mx-10 mb-1 flex h-8 items-center justify-center z-20",
        caption_label:
          "leading-[14px] font-medium text-[#071437] first-letter:uppercase text-[17.62px] font-[500]",
        nav: "absolute top-0 flex w-full justify-between z-10",
        button_previous: cn(
          "h-[22px] w-[22px] text-muted-foreground/80 !text-[#78829D] border border-[#E3E8F5] rounded-[4px] hover:text-foreground p-0 mt-1 ps-[2px] bg-[#F7F9FD] [&>svg]:text-[#78829D] [&>svg]:min-h-[15px] [&>svg]:min-w-[15px]"
        ),
        button_next: cn(
          "h-[22px] w-[22px] text-muted-foreground/80 !text-[#78829D] border border-[#E3E8F5] rounded-[4px] hover:text-foreground p-0 mt-1 ps-[2px] bg-[#F7F9FD] [&>svg]:text-[#78829D] [&>svg]:min-h-[15px] [&>svg]:min-w-[15px]"
        ),
        weekday: "pt-3 p-0 pb-3 text-[12px] text-[#6C7A99] font-medium",
        day_button:
          "cursor-pointer relative flex h-[30px] w-[30px] items-center justify-center whitespace-nowrap  p-0 text-foreground transition-200",
        day: "group size-8 py-[3px] text-[13px] px-[2.8px] ",
        range_middle: "",
        today:
          "*:after:pointer-events-none *:after:absolute *:after:bottom-1 *:after:start-1/2 ...",
        outside: "text-muted-foreground opacity-20",
        hidden: "invisible",
        week_number: "size-8 p-0 text-xs font-medium text-muted-foreground/80",
        ...classNames,
      }}
      components={{
        Chevron: (props) =>
          props.orientation === "left" ? (
            <ChevronLeft className="h-[10px] w-[10px] rtl:rotate-180 bg-[#F7F9FD]" />
          ) : (
            <ChevronRight className="h-[10px] w-[10px] rtl:rotate-180 bg-[#F7F9FD]" />
          ),
      }}
      formatters={{
        formatCaption: (date, options) => {
          return format(date, "LLLL", { locale: ru });
        },
      }}
      // Скрываем воскресенья
      // modifiers={{
      //   hidden: isDayHidden,
      // }}
      modifierClassNames={{
        hidden: "hidden",
      }}
      {...rest}
    />
  );
}

export { Calendar };
