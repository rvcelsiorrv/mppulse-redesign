import React from "react";

const Selected = ({
  options = [],
  value = "",
  onChange,
  width = "100%",
  height,
  placeholder = "Выберите",
  style,
  isSelectForFilter = true,
  isMainSelectNotSecondary = false,
  isGroupCreateSelect = false,
  smallPaddingsRight = false,
}) => {
  return (
    <div style={{ width: width, height: height, style }} className="relative">
      <select
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        style={{
          width: width,
          height: height,
          style,
        }}
        className={`${
          isMainSelectNotSecondary
            ? "!h-[36px] !border-[#CCD6EA] !rounded-[8px] !bg-white"
            : ""
        } ${
          isGroupCreateSelect && "truncate pr-[30px]"
        } cursor-pointer w-[100%] h-[30px] flex justify-center items-center border border-[#DDE4F3] bg-[#F7F9FD] px-[8px] 
        rounded-[4px] focus:outline-none appearance-none font-normal text-sm leading-[15px] text-[#1F2A44] tracking-[0%] align-middle
        transition-all duration-300 ease-in-out
        font-family: Geist
        font-style: Regular
        leading-trim: NONE
        ${isSelectForFilter ? "" : "!text-[12px] text-[#6C7A99]"}       
        `}
      >
        {placeholder && <option value="all">{placeholder}</option>}
        {options.map((option, index) => (
          <option
            key={index}
            value={option}
            style={{
              color: option === "+ Добавить статью" ? "#3F6BE8" : "#6C7A99",
            }}
          >
            {option}
          </option>
        ))}
      </select>

      <div
        className={`pointer-events-none absolute inset-y-0 right-0 flex items-center ${
          smallPaddingsRight ? "pr-2" : "pr-3"
        }`}
      >
        <svg
          className="h-4 w-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </div>
  );
};

export default Selected;
