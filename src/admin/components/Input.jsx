import { cn } from "../utils/helpers";

const Input = ({
  placeholder,
  className,
  onClick,
  onKeyDown,
  disabled = false,
  value,
  type = "text",
  onChange,
  onBlur,
  onFocus,
  quarterShow = false,
  quarter,
  id = "",
}) => {
  return (
    <div className="relative w-full" id={id}>
      <input
        type={type}
        placeholder={placeholder}
        onClick={onClick}
        onChange={onChange}
        onKeyDown={onKeyDown}
        value={value}
        onFocus={onFocus}
        disabled={disabled}
        onBlur={onBlur}
        className={cn(
          "bg-[#F7F9FD] border border-[#DDE4F3] text-[#1F2A44] rounded-[4px] px-2 h-[30px] focus:outline-none focus:ring-[1px] focus:border-[#3F6BE8] focus:ring-[#3F6BE8] placeholder:text-[#6C7A99] placeholder:text-[12px] text-[12px] w-full",
          quarterShow && "text-end pl-10",
          className
        )}
      />
      {quarterShow && (
        <span className="absolute left-3 top-[7px] text-[12px] text-[#1F2A44]">
          {quarter}
        </span>
      )}
    </div>
  );
};

export default Input;
