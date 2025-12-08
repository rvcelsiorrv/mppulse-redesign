import React, { useState, useEffect, useRef, useCallback } from "react";
import { BigCardItemsCardMobile } from "./BigCardItemsCardMobile";
import light from "../../assets/light.svg";
import { useViewport } from "../../hooks/use-viewport";
import { CursorTooltip } from "../CursorTooltip";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useContent } from "../../context/ContentContext";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export const BigCard = ({ isAdmin }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [cardStates, setCardStates] = useState([false, false, false, false]);
  const [titleAnimation, setTitleAnimation] = useState({ magnetic: false });
  const [height, width] = useViewport();

  const { content, updateField, loading } = useContent();
  
  // Локальное состояние для карточек
  const [localCards, setLocalCards] = useState([]);
  
  // Инициализация локального состояния при загрузке контента
  useEffect(() => {
    if (content?.bigCard?.cards && localCards.length === 0) {
      setLocalCards(content.bigCard.cards);
    }
  }, [content?.bigCard?.cards]);

  // Debounced функция для обновления контекста
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 500),
    [updateField]
  );

  // ---- Редакторы ----
  const titleEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.bigCard?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("bigCard.title", editor.getHTML());
    },
  });

  const descEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.bigCard?.description || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("bigCard.description", editor.getHTML());
    },
  });

  // Создаем редакторы для карточек
  const cardEditors = [0, 1, 2, 3].map((index) => ({
    title: useEditor({
      extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
      content: localCards[index]?.title || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleCardChange(index, 'title', editor.getHTML());
      },
    }),
    text: useEditor({
      extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
      content: localCards[index]?.text || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleCardChange(index, 'text', editor.getHTML());
      },
    }),
  }));

  useEffect(() => {
    if (!titleEditor || !descEditor) return;

    // Только если контент изменился, и не совпадает с текущим
    if (content?.bigCard?.title !== titleEditor.getHTML()) {
      titleEditor.commands.setContent(content?.bigCard?.title || "");
    }

    if (content?.bigCard?.description !== descEditor.getHTML()) {
      descEditor.commands.setContent(content?.bigCard?.description || "");
    }

    cardEditors.forEach((editor, index) => {
      const card = localCards[index] || {};

      if (card.title !== editor.title.getHTML()) {
        editor.title?.commands.setContent(card.title || "");
      }

      if (card.text !== editor.text.getHTML()) {
        editor.text?.commands.setContent(card.text || "");
      }
    });
  }, [localCards, titleEditor, descEditor]);

  // ---- Обработчики карточек с локальным состоянием ----
  const handleCardChange = (cardIndex, field, value) => {
    // Обновляем локальное состояние сразу
    setLocalCards(prev => {
      const newCards = [...prev];
      if (!newCards[cardIndex]) {
        newCards[cardIndex] = { title: "", text: "" };
      }
      newCards[cardIndex] = {
        ...newCards[cardIndex],
        [field]: value
      };
      return newCards;
    });
    
    // Debounced обновление в контексте
    debouncedUpdateField(`bigCard.cards[${cardIndex}].${field}`, value);
  };

  // Функция для безопасного получения данных карточки
  const getCardData = (index) => {
    if (!localCards[index]) {
      return { title: "", text: "" };
    }
    return localCards[index];
  };

  const isIphone =
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod/.test(navigator.userAgent);

  const maskValueDesktop =
    width < 768
      ? "radial-gradient(ellipse 30px 30px at 50% 0%, transparent 100%, black 100%)"
      : width < 1400
      ? "radial-gradient(ellipse 30px 30px at 50% 0%, transparent 100%, black 100%)"
      : "radial-gradient(ellipse 50px 50px at 50% 0%, transparent 100%, black 100%)";

  const maskValueIphone =
    width < 768
      ? "radial-gradient(ellipse 50px 50px at 50% 0%, transparent 0%, black 100%)"
      : width < 1400
      ? "radial-gradient(ellipse 50px 50px at 50% 0%, transparent 0%, black 100%)"
      : "radial-gradient(ellipse 50px 50px at 50% 0%, transparent 0%, black 100%)";

  const maskImageValue = isIphone ? maskValueIphone : maskValueDesktop;

  const getOrangeLinePosition = () => {
    if (width >= 1600) return `${120 + 10 * 120 - 24}px`;
    if (width >= 1400) return `${50 + 10 * 120 - 24}px`;
    if (width >= 768) return `${34 + 6 * 106 - 16}px`;
    if (width >= 360) return `${24 + 8 * 40 - 12}px`;
    return `${60 + 10 * 60 - 12}px`;
  };

  const getTimeLabelPosition = (index) => {
    if (width >= 1600) return `${120 + index * 120}px`;
    if (width >= 1400) return `${50 + index * 120}px`;
    if (width >= 768) return `${47 + index * 104}px`;
    if (width >= 440) return `${60 + index * 40}px`;
    if (width >= 420) return `${52 + index * 39.5}px`;
    if (width >= 410) return `${46 + index * 39.5}px`;
    if (width >= 390) return `${36 + index * 50}px`;
    if (width >= 360) return `${27 + index * 38}px`;
    return `${60 + index * 60}px`;
  };

  const getOrangeTimeLabelPosition = () => {
    if (width >= 1600) return `${120 + 10 * 120 - 24}px`;
    if (width >= 1400) return `${50 + 10 * 120 - 24}px`;
    if (width >= 768) return `${36 + 6 * 106 - 16}px`;
    if (width >= 360) return `${26 + 8 * 40 - 12}px`;
    return `${60 + 10 * 60 - 12}px`;
  };

  const getCirclePosition = () => {
    if (width >= 1600) return `${120 + 10 * 120 - 31}px`;
    if (width >= 1400) return `${50 + 10 * 120 - 31}px`;
    if (width >= 768) return `${32 + 6 * 106 - 21}px`;
    if (width >= 360) return `${23 + 8 * 40 - 16}px`;
    return `${60 + 10 * 60 - 16}px`;
  };

  const getStripeCount = () => {
    if (width >= 1600) return 11;
    if (width >= 1400) return 11;
    if (width >= 768) return 7;
    if (width >= 360) return 9;
    return 11;
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 200);
    const titleTimer = setTimeout(
      () => setTitleAnimation({ magnetic: true }),
      1000
    );
    const cardDelays = [800, 1000, 1200, 1400];

    cardDelays.forEach((delay, index) => {
      setTimeout(() => {
        setCardStates((prev) => {
          const newStates = [...prev];
          newStates[index] = true;
          return newStates;
        });
      }, delay);
    });

    return () => {
      clearTimeout(timer);
      clearTimeout(titleTimer);
    };
  }, []);

  return (
    <div
      className={`w-full relative flex flex-col items-center justify-center transition-all duration-1000 ${
        isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-8 scale-95"
      }`}
    >
      <div
        className={`text-blue-500 rounded-full w-[38px] min-[1400px]:w-[75px] h-[37px] min-[1400px]:h-[55px] absolute top-[-18px] min-[1400px]:top-[-24px] left-1/2 -translate-x-1/2 z-30 ${
          isIphone
            ? "bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] border border-[#4b96ff] top-[-25px] w-[50px] h-[50px]"
            : ""
        }`}
      >
        <img
          src={light}
          alt="icon"
          className={`w-[38px] min-[1400px]:w-[75px] h-[37px] min-[1400px]:h-[52px] rounded-full ${
            isIphone ? "w-[38px] h-[49px] ms-[5px]" : ""
          }`}
        />
      </div>
      <div
        className="w-full z-20 min-[768px]:pt-[70px] min-[1400px]:pt-[120px] shadow-xl min-[768px]:h-[605px] min-[1400px]:h-[646px] min-[768px]:rounded-[25px] bg-white flex flex-col items-center min-[768px]:px-[34px] min-[1400px]:px-[120px] max-[768px]:py-[52px] py-[44px] gap-2 min-[768px]:gap-[10px] min-[1400px]:gap-[20px] relative"
        style={
          isIphone
            ? {
                WebkitMaskImage: maskImageValue,
                WebkitMaskSize: "100% 100%",
                WebkitMaskRepeat: "no-repeat",
                WebkitMaskComposite: "source-out",
              }
            : {
                maskImage: maskImageValue,
                maskSize: "100% 100%",
                maskRepeat: "no-repeat",
              }
        }
      >
        {/* Полоски фона */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          {Array.from({ length: getStripeCount() }, (_, i) => (
            <div
              key={i}
              className="absolute top-0 w-[1px] h-full"
              style={{
                left: getTimeLabelPosition(i),
                background:
                  "linear-gradient(to bottom, #F7F7F7 0%, #EAEAEA 50%, #F7F7F7 100%)",
                zIndex: -1,
              }}
            ></div>
          ))}
        </div>

        {/* Оранжевая статичная полоска */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div
            className="absolute top-0 w-[3px] h-full bg-[#F30000]"
            style={{
              left: getOrangeLinePosition(),
              zIndex: -1,
            }}
          ></div>
        </div>

        {/* Временные метки */}
        <div className="absolute bottom-0 left-0 w-full h-full pointer-events-none">
          {/* 09:00 - под первой полоской */}
          <div
            className="absolute bottom-2 min-[768px]:bottom-7 px-[5px] min-[768px]:px-[7px] py-[3px] min-[768px]:py-[4px] rounded-[18.67px] text-[12.06px] min-[768px]:text-[14.73px] min-[1400px]:text-[17px] font-semibold leading-[135%] tracking-[-0.3px] bg-[#DFE3ED] text-white"
            style={{
              left: getTimeLabelPosition(0),
              transform: "translateX(-50%)",
              zIndex: 10,
            }}
          >
            09:00
          </div>

          {/* 12:00 - по центру */}
          <div
            className="absolute bottom-2 min-[768px]:bottom-7 px-[5px] min-[768px]:px-[7px] py-[3px] min-[768px]:py-[4px] rounded-[18.67px] text-[12.06px] min-[768px]:text-[14.73px] min-[1400px]:text-[17px] font-semibold leading-[135%] tracking-[-0.3px] bg-[#DFE3ED] text-white"
            style={{
              left: getTimeLabelPosition(
                width >= 768 && width < 1400
                  ? 3
                  : width >= 420 && width < 768
                  ? 4
                  : width >= 410 && width < 420
                  ? 4
                  : width >= 390 && width < 410
                  ? 3
                  : width >= 360 && width < 390
                  ? 4
                  : 5
              ),
              transform: "translateX(-50%)",
              zIndex: 10,
            }}
          >
            12:00
          </div>

          {/* 14:55 - на оранжевой полоске */}
          <div
            className="absolute bottom-2 min-[768px]:bottom-7 px-[5px] min-[768px]:px-[7px] py-[3px] min-[768px]:py-[4px] rounded-[18.67px] text-[12.06px] min-[768px]:text-[14.73px] min-[1400px]:text-[17px] font-semibold leading-[135%] tracking-[-0.3px] bg-[#F30000] text-white"
            style={{
              left: getOrangeTimeLabelPosition(),
              transform: "translateX(-50%)",
              zIndex: 10,
            }}
          >
            14:55
          </div>
        </div>
        <div
          className={`text-[21px] min-[768px]:text-[35px] min-[1400px]:text-[47.04px] min-[360px]:w-full min-[768px]:w-[500px] min-[1400px]:w-[677px] w-[677px] tracking-[-1.3px] text-center transition-all duration-1000 delay-300 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <p
            className={`leading-[115%] max-[768px]:w-[260px] mx-auto ${
              titleAnimation.magnetic ? "animate-pulse" : ""
            }`}
          >
            {isAdmin ? (
              <EditorContent editor={titleEditor} />
            ) : (
              <span
                dangerouslySetInnerHTML={{ __html: content?.bigCard?.title || "Заголовок BigCard" }}
              />
            )}
          </p>
        </div>
        <div
          className={`max-[768px]:max-w-[255px] flex flex-col gap-[19.5px] transition-all duration-1000 delay-500 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <p className="text-black opacity-50 text-[15px] max-[768px]:max-w-[290px] min-[768px]:text-[17.39px] min-[1400px]:text-[20px] leading-[135%] tracking-[-0.3px] text-center">
            {isAdmin ? (
              <EditorContent editor={descEditor} />
            ) : (
              <span
                dangerouslySetInnerHTML={{
                  __html: content?.bigCard?.description || "Описание BigCard",
                }}
              />
            )}
          </p>
        </div>
        <div
          className={`hidden min-[768px]:flex min-[360px]:flex-col min-[1400px]:flex-row min-[768px]:gap-[10px] min-[1400px]:gap-0 items-center min-[768px]:mt-[29px] min-[1400px]:mt-[16px] transition-all duration-1000 delay-600 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div className="min-[768px]:mr-[92px] min-[1400px]:mr-0 flex min-[360px]:flex-col min-[768px]:flex-row gap-3 min-[1400px]:gap-0">
            <CursorTooltip>
              <div
                style={{
                  background:
                    "linear-gradient(90deg, #4C3AFF 0%, #49BCFF 499.17%)",
                }}
                className={`relative flex flex-col min-[768px]:gap-2 min-[1400px]:gap-[10px] min-[768px]:p-[22px] min-[1400px]:p-[26px] rounded-[20px] w-[154.45px] min-[768px]:w-[210px] min-[1400px]:w-[241px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
                  cardStates[0]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                {/* Градиентная тень */}
                <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#4C3AFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
                <div className="flex items-center min-[768px]:gap-[10px] min-[1400px]:gap-[15px] gap-[15px] pl-2">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="size-[28px] min-[1400px]:size-[32px]"
                  >
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="#4C42FF"
                    />
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="white"
                    />
                  </svg>

                  <p className="min-[768px]:text-[28.55px] min-[1400px]:text-[32.83px] font-bold leading-[115%]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[0].title} />
                    ) : (
                      <>
                        <div
                          dangerouslySetInnerHTML={{
                            __html: getCardData(0).title,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <hr />
                <div>
                  <p className="min-[768px]:text-[14.78px] min-[1400px]:text-[17px] text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[0].text} />
                    ) : (
                      <>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: getCardData(0).text,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <div className="rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
                <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
              </div>
            </CursorTooltip>
            <CursorTooltip>
              <div
                style={{
                  background:
                    "linear-gradient(90deg, #4C3AFF -229.58%, #49BCFF 104.86%)",
                }}
                className={`relative flex flex-col min-[768px]:gap-2 min-[1400px]:gap-[10px] min-[768px]:p-[22px] min-[1400px]:p-[26px] rounded-[20px] w-[230px] min-[768px]:w-[313px] min-[1400px]:w-[360px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
                  cardStates[1]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                {/* Градиентная тень */}
                <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#49BCFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
                <div className="flex items-center min-[768px]:gap-[10px] min-[1400px]:gap-[15px] gap-[15px] pl-2">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="size-[28px] min-[1400px]:size-[32px]"
                  >
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="#49BCFF"
                    />
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="white"
                    />
                  </svg>

                  <p className="min-[768px]:text-[28.55px] min-[1400px]:text-[32.83px] font-bold leading-[115%]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[1].title} />
                    ) : (
                      <>
                        <div
                          dangerouslySetInnerHTML={{
                            __html: getCardData(1).title,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <hr />
                <div>
                  <p className="min-[768px]:text-[14.78px] min-[1400px]:text-[17px] text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[1].text} />
                    ) : (
                      <>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: getCardData(1).text,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <div className="min-[1400px]:hidden z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
                <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
              </div>
            </CursorTooltip>
          </div>
          <div className="min-[768px]:ml-[110px] min-[1400px]:ml-0 flex min-[360px]:flex-col min-[768px]:flex-row gap-3 min-[1400px]:gap-0">
            <CursorTooltip>
              <div
                style={{
                  background:
                    "linear-gradient(90deg, #4C3AFF 0%, #49BCFF 499.17%)",
                }}
                className={`relative flex flex-col min-[768px]:gap-2 min-[1400px]:gap-[10px] min-[768px]:p-[22px] min-[1400px]:p-[26px] rounded-[20px] w-[154.45px] min-[768px]:w-[210px] min-[1400px]:w-[241px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
                  cardStates[2]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                {/* Градиентная тень */}
                <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#4C3AFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
                <div className="flex items-center min-[768px]:gap-[10px] min-[1400px]:gap-[15px] gap-[15px] pl-2">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="size-[28px] min-[1400px]:size-[32px]"
                  >
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="#4C42FF"
                    />
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="white"
                    />
                  </svg>

                  <p className="min-[768px]:text-[28.55px] min-[1400px]:text-[32.83px] font-bold leading-[115%]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[2].title} />
                    ) : (
                      <>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: getCardData(2).title,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <hr />
                <div>
                  <p className="min-[768px]:text-[14.78px] min-[1400px]:text-[17px] text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[2].text} />
                    ) : (
                      <>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: getCardData(2).text,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <div className="min-[1400px]:hidden z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
                <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
              </div>
            </CursorTooltip>
            <CursorTooltip>
              <div
                style={{
                  background:
                    "linear-gradient(90deg, #4C3AFF -229.58%, #49BCFF 104.86%)",
                }}
                className={`relative flex flex-col min-[768px]:gap-2 min-[1400px]:gap-[10px] min-[768px]:p-[22px] min-[1400px]:p-[26px] rounded-[20px] w-[230px] min-[768px]:w-[313px] min-[1400px]:w-[360px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
                  cardStates[3]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                {/* Градиентная тень */}
                <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#49BCFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
                <div className="flex items-center min-[768px]:gap-[10px] min-[1400px]:gap-[15px] gap-[15px] pl-2">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="size-[28px] min-[1400px]:size-[32px]"
                  >
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="#49BCFF"
                    />
                    <path
                      d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                      fill="white"
                    />
                  </svg>

                  <p className="min-[768px]:text-[28.55px] min-[1400px]:text-[32.83px] font-bold leading-[115%]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[3].title} />
                    ) : (
                      <>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: getCardData(3).title,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <hr />
                <div>
                  <p className="min-[768px]:text-[14.78px] min-[1400px]:text-[17px] text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
                    {isAdmin ? (
                      <EditorContent editor={cardEditors[3].text} />
                    ) : (
                      <>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: getCardData(3).text,
                          }}
                        />
                      </>
                    )}
                  </p>
                </div>
                <div className="min-[1400px]:hidden z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
                <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
              </div>
            </CursorTooltip>
          </div>
        </div>

        <BigCardItemsCardMobile
          cardStates={cardStates}
          cards={localCards}
          isAdmin={isAdmin}
          onCardChange={handleCardChange}
        />
      </div>

      {/* Кружок - вне маскированного контейнера */}
      <div
        className="absolute size-[13px] min-[768px]:size-[18px] bg-[#F30000] rounded-full pointer-events-none"
        style={{
          left: getCirclePosition(),
          top: `-6.2px`,
          zIndex: 100,
        }}
      ></div>

      <div className="max-[768px]:hidden shadow-xl z-10 absolute top-0 right-1/2 translate-x-1/2 w-[calc(100%-60px)] min-[1400px]:w-[calc(100%-120px)] h-[calc(100%-25px)] rounded-[25px] bg-white opacity-50 mt-[50px]"></div>
      {/* Большая тень под блоком */}
      <div className="absolute top-0 min-[768px]:top-20 min-[1400px]:top-0 left-1/2 -translate-x-1/2 w-[calc(100%+0px)] min-[768px]:w-[calc(100%+40px)] min-[1400px]:w-[calc(100%+80px)] h-[calc(100%-100px)] min-[1400px]:h-full bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] opacity-35 min-[1400px]:opacity-15 blur-3xl rounded-[60px]"></div>
    </div>
  );
};