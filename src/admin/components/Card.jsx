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
    <div className="">
      <div
        className="flex flex-col p-4 rounded-[10px] bg-white border border-[#E3E8F5] gap-[6px] shadow-[0px_4px_14px_0px_#3F6BE826]
        w-full h-[114px] 
        max-[647px]:h-auto 
        "
      >
        <div className="flex items-baseline justify-between relative">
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
            <img
              // ref={refs.setReference}
              src="/info.svg"
              alt=""
              className="w-[12px] h-[12px] max-lg:mr-[2px] mt-[1px] cursor-pointer"
              // {...getReferenceProps()}
            />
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

        <p
          className="font-bold text-[20px] leading-[31.9px] tracking-[0%] align-middle
        font-style: Bold
        leading-trim: NONE"
        >
          {value}
        </p>
        <div className="flex items-center gap-[1px]">
          <div className="flex items-center gap-[3px]">
            {isUp ? (
              <svg
                width="9"
                height="10"
                viewBox="0 0 9 10"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5.04168 2.85316V9.11666H3.95834V2.85316L1.05284 5.61338L0.286926 4.88576L4.50001 0.883331L8.71309 4.88576L7.94718 5.61338L5.04168 2.85316Z"
                  fill={arrowColor}
                />
              </svg>
            ) : (
              <svg
                width="9"
                height="10"
                viewBox="0 0 9 10"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5.04168 7.14684V0.883335H3.95834V7.14684L1.05284 4.38662L0.286926 5.11424L4.50001 9.11667L8.71309 5.11424L7.94718 4.38662L5.04168 7.14684Z"
                  fill={arrowColor}
                />
              </svg>
            )}

            <p
              className="font-medium text-[12px] leading-5 tracking-[0%] align-middle
            font-style: Medium
            leading-trim: NONE"
              style={{ color: arrowColor }}
            >
              {change}
            </p>
          </div>

          <p
            className="font-normal text-[12px] leading-5 tracking-[0%] align-middle
            font-style: Regular
            leading-trim: NONE"
            style={{ color: arrowColor }}
          >
            {change !== " " ? `(${percent}%)` : `${percent}%`}
          </p>
        </div>
      </div>
      <div className="w-full h-[50px] bg-green-500"></div>
    </div>
  );
};

export default Card;
