import { useRef, useEffect, useState } from "react";

export const SmoothExpand = ({ isExpanded, children }) => {
  const contentRef = useRef(null);
  const [height, setHeight] = useState("0px");

  useEffect(() => {
    if (contentRef.current) {
      if (isExpanded) {
        // Вычисляем естественную высоту контента
        const scrollHeight = contentRef.current.scrollHeight;
        setHeight(`${scrollHeight}px`);
      } else {
        setHeight("0px");
      }
    }
  }, [isExpanded, children]);

  // После окончания анимации — ставим auto, чтобы контент мог меняться по высоте
  const handleTransitionEnd = () => {
    if (isExpanded) {
      setHeight("auto");
    }
  };

  return (
    <div
      ref={contentRef}
      style={{
        maxHeight: height,
        overflow: "hidden",
        transition: "max-height 0.4s ease, opacity 0.3s ease",
        opacity: isExpanded ? 1 : 0,
      }}
      onTransitionEnd={handleTransitionEnd}
    >
      {children}
    </div>
  );
};
