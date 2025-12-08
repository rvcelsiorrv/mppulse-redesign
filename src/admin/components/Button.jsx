const Button = ({
  name,
  width,
  height,
  isHover = false,
  isActive,
  onClick,
  fontSize = "14px",
  adaptive = false,
  className = "",
  id = "",
}) => {
  // Стили для адаптивных кнопок
  const adaptiveStyles = adaptive
    ? { width: width } // Только ширина, высота управляется CSS
    : { width: width, height: height };

  return (
    <button
      onClick={onClick}
      style={adaptiveStyles}
      className={`cursor-pointer text-[#1F2A44] rounded-[8px]
         hover:bg-[#3F6BE8] hover:text-white hover:border-none transition duration-300 ease-in-out ${
           isHover
             ? isActive
               ? "bg-[#3F6BE8] text-white"
               : "bg-white text-[#1F2A44] border border-[#E2E8F8]"
             : "bg-[#3F6BE8] text-white"
         } ${className}`}
      id={id}
    >
      <p
        style={{ fontSize: fontSize }}
        className="font-normal text-sm leading-[100%] tracking-[0%] text-center align-middle font-family: Geist
        font-style: Regular
        text-leading-trim: NONE"
      >
        {name}
      </p>
    </button>
  );
};

export default Button;
