import { useState } from "react";
import {
  useFloating,
  autoUpdate,
  offset,
  flip,
  shift,
  useHover,
  useFocus,
  useDismiss,
  useRole,
  useInteractions,
} from "@floating-ui/react";
import { Tooltip } from "antd";

const Card = ({ title, value, change, isUp, percent, info, color }) => {
  const [isOpen, setIsOpen] = useState(false);
  const arrowColor = color ? color : "#6C7A99";

  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    placement: "top-right", // Сверху справа по умолчанию
    middleware: [
      offset(8),
      flip({
        fallbackPlacements: [
          "top-start",
          "bottom-end",
          "bottom-start",
          "left",
          "right",
        ],
      }),
      shift({ padding: 8 }),
    ],
    whileElementsMounted: autoUpdate,
  });

  const hover = useHover(context, { move: false });
  const focus = useFocus(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "tooltip" });

  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
    role,
  ]);

  return (
    <div
      className={`${
        color === "green"
          ? "bg-[#E9FAF4]"
          : color === "red"
          ? "bg-[#FFF6F6]"
          : "bg-[#EAF5FF]"
      } rounded-[10px]`}
    >
      <div
        className="flex flex-col p-4 rounded-[10px] bg-white gap-[18px]
        w-full h-[104px] 
        max-[647px]:h-auto 
        "
      >
        <div className="flex items-center justify-between relative">
          <p
            className="font-normal text-[14px] text-[#6C7A99] leading-[17.4px] tracking-[0%] align-middle
        font-style: Regular
        leading-trim: NONE"
          >
            {title}
          </p>
          <Tooltip
            arrow={false}
            color="white"
            overlayInnerStyle={{
              borderRadius: "2px",
              backgroundColor: "white",
              border: "1px solid #E3E8F5",
              padding: "10px 8px",
              boxShadow: "0px 4px 14px 0px rgba(63, 107, 232, 0.15)",
            }}
            title={
              <div className="text-[12px] text-[#6C7A99] leading-[14px] tracking-[0%] text-center">
                {info}
              </div>
            }
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M9.99998 9.16667C9.49998 9.16667 9.16665 9.50001 9.16665 10V12.5C9.16665 13 9.49998 13.3333 9.99998 13.3333C10.5 13.3333 10.8333 13 10.8333 12.5V10C10.8333 9.50001 10.5 9.16667 9.99998 9.16667ZM9.99998 6.66667C9.49998 6.66667 9.16665 7.00001 9.16665 7.50001C9.16665 8.00001 9.49998 8.33334 9.99998 8.33334C10.5 8.33334 10.8333 8.00001 10.8333 7.50001C10.8333 7.00001 10.5 6.66667 9.99998 6.66667ZM9.99998 1.66667C5.41665 1.66667 1.66665 5.41667 1.66665 10C1.66665 11.9167 2.33331 13.75 3.58331 15.25L1.91665 16.9167C1.66665 17.1667 1.58331 17.5 1.74998 17.8333C1.83331 18.1667 2.16665 18.3333 2.49998 18.3333H9.99998C14.5833 18.3333 18.3333 14.5833 18.3333 10C18.3333 5.41667 14.5833 1.66667 9.99998 1.66667ZM9.99998 16.6667H4.49998L5.24998 15.9167C5.41665 15.75 5.49998 15.5833 5.49998 15.3333C5.49998 15.0833 5.41665 14.9167 5.24998 14.75C2.66665 12.1667 2.66665 7.91667 5.24998 5.33334C7.83331 2.75001 12.0833 2.75001 14.6666 5.33334C17.25 7.91667 17.25 12.1667 14.6666 14.75C13.5 16 11.75 16.6667 9.99998 16.6667Z"
                fill="#6C7A99"
              />
            </svg>
          </Tooltip>
          {isOpen && (
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="z-[100] px-3 py-3 text-center rounded-md bg-white border border-gray-200 shadow-lg"
              {...getFloatingProps()}
            >
              <p
                className="text-[#6C7A99] font-normal 
              text-[12px] leading-[15px] tracking-[0%]
              leading-trim: CAP_HEIGHT
             
              "
              >
                {info}
              </p>
            </div>
          )}
        </div>

        <p className="font-semibold text-[22px] leading-[31.9px] tracking-[0%] align-middle">
          {value}
        </p>
      </div>
      <div className={`h-[41px] rounded-[12px]`}>
        <div className="flex items-center justify-between h-full gap-[1px] px-[24px]">
          <div className="flex items-center gap-[4px]">
            {isUp ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2.80026 5.71683L6.41693 2.10016V13.3002C6.41693 13.621 6.67943 13.8835 7.00026 13.8835C7.32109 13.8835 7.58359 13.621 7.58359 13.3002V2.10016L11.2294 5.746C11.3461 5.86266 11.4919 5.921 11.6378 5.921C11.7836 5.921 11.9294 5.86266 12.0461 5.746C12.2794 5.51266 12.2794 5.16266 12.0461 4.92933L7.40859 0.320996C7.29193 0.204329 7.14609 0.145996 7.00026 0.145996C6.85443 0.145996 6.70859 0.204329 6.59193 0.320996L1.98359 4.92933C1.75026 5.16266 1.75026 5.51266 1.98359 5.746C2.21693 5.95016 2.56693 5.95016 2.80026 5.71683Z"
                  fill={
                    arrowColor === "green"
                      ? "#3FA967"
                      : arrowColor === "red"
                      ? "#EA4C4C"
                      : "#6C7A99"
                  }
                />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2.80002 8.28332L6.41668 11.9V0.69999C6.41668 0.379157 6.67918 0.116657 7.00002 0.116657C7.32085 0.116657 7.58335 0.379157 7.58335 0.69999V11.9L11.2292 8.25416C11.3458 8.13749 11.4917 8.07916 11.6375 8.07916C11.7833 8.07916 11.9292 8.13749 12.0458 8.25416C12.2792 8.48749 12.2792 8.83749 12.0458 9.07082L7.40835 13.6792C7.29168 13.7958 7.14585 13.8542 7.00002 13.8542C6.85418 13.8542 6.70835 13.7958 6.59168 13.6792L1.98335 9.07082C1.75002 8.83749 1.75002 8.48749 1.98335 8.25416C2.21668 8.04999 2.56668 8.04999 2.80002 8.28332Z"
                  fill={
                    arrowColor === "green"
                      ? "#3FA967"
                      : arrowColor === "red"
                      ? "#EA4C4C"
                      : "#6C7A99"
                  }
                />
              </svg>
            )}

            <p
              className={`${
                color === "green"
                  ? "text-[#3FA967]"
                  : color === "red"
                  ? "text-[#EA4C4C]"
                  : "text-[#6C7A99]"
              } font-medium text-[14px] leading-[20px] tracking-[0%] align-middle`}
              // style={{ color: arrowColor }}
            >
              {change}
            </p>
          </div>

          <p
            className="font-normal text-[14px] text-[#6C7A99] leading-5 tracking-[0%] align-middle"
            // style={{ color: arrowColor }}
          >
            {change !== " " ? `${percent}%` : `${percent}%`}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Card;
