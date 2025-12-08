import { useEffect, useState, useRef, useCallback } from "react";
import PHONE1 from "../../assets/phone1.png";
import PHONE2 from "../../assets/phone2.png";
import ARROW_ICON from "../../assets/arrowDown.svg";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

const ModalContent = ({ variant, isAdmin }) => {
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [content, setContent] = useState({});
  const [loading, setLoading] = useState(true);

  // Функция для безопасного сохранения с полной структурой
  const saveChangesRef = useRef(
    debounce((updatedContent) => {
      axios
        .post("https://app.mppulse.ru/api/landing/upload", {
          modalContent: updatedContent,
        })
        .then((res) => console.log("Saved successfully", res.data))
        .catch((err) => console.error("Error saving:", err));
    }, 1000)
  );

  // Загрузка данных
  useEffect(() => {
    const timestamp = new Date().getTime();
    axios
      .get(`/api/static/landing_content/content_data.json?t=${timestamp}`)
      .then((res) => {
        setContent(res.data.modalContent || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading modal content:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 767);
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  // Вспомогательная функция для безопасного обновления редактора
  const safeUpdateEditor = useCallback((editor, newContent) => {
    if (editor && newContent !== undefined && newContent !== null) {
      const currentContent = editor.getHTML();
      const cleanCurrent = currentContent.replace(/\s+/g, " ").trim();
      const cleanNew = String(newContent).replace(/\s+/g, " ").trim();

      if (cleanCurrent !== cleanNew) {
        editor.commands.setContent(newContent, false);
      }
    }
  }, []);

  // Функция для обновления контента и сохранения
  const updateContent = useCallback((path, value) => {
    setContent((prev) => {
      const newContent = { ...prev };

      const pathParts = path.split(".");
      let current = newContent;

      for (let i = 0; i < pathParts.length - 1; i++) {
        if (!current[pathParts[i]]) {
          current[pathParts[i]] = {};
        }
        current = current[pathParts[i]];
      }

      current[pathParts[pathParts.length - 1]] = value;

      saveChangesRef.current(newContent);

      return newContent;
    });
  }, []);

  // Получаем данные для текущего варианта
  const currentData = content[variant] || {};
  const currentParagraphs = currentData.paragraphs || [];

  // Редакторы для заголовков
  const titleEditor = useEditor({
    extensions: [StarterKit],
    content: currentData.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newTitle = editor.getHTML();
      updateContent(`${variant}.title`, newTitle);
    },
  });

  // Редактор для подзаголовка (только для monitoring)
  const subtitleEditor = useEditor({
    extensions: [StarterKit],
    content: content.monitoring?.subtitle || "",
    editable: isAdmin && variant === "monitoring",
    onUpdate: ({ editor }) => {
      const newSubtitle = editor.getHTML();
      updateContent("monitoring.subtitle", newSubtitle);
    },
  });

  // Создаем редакторы для параграфов
  const createParagraphEditor = (index) =>
    useEditor({
      extensions: [StarterKit],
      content: currentParagraphs[index] || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        const newText = editor.getHTML();
        const updatedParagraphs = [...currentParagraphs];
        updatedParagraphs[index] = newText;
        updateContent(`${variant}.paragraphs`, updatedParagraphs);
      },
    });

  const paragraphEditor1 = createParagraphEditor(0);
  const paragraphEditor2 = createParagraphEditor(1);
  const paragraphEditor3 = createParagraphEditor(2);
  const paragraphEditor4 = createParagraphEditor(3);

  // Собираем редакторы в массив для удобного доступа
  const paragraphEditors = [
    paragraphEditor1,
    paragraphEditor2,
    paragraphEditor3,
    paragraphEditor4,
  ];

  // Редактор для кнопки
  const buttonMainEditor = useEditor({
    extensions: [StarterKit],
    content: content.button?.mainText || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newText = editor.getHTML();
      updateContent("button.mainText", newText);
    },
  });

  const buttonSubEditor = useEditor({
    extensions: [StarterKit],
    content: content.button?.subText || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newText = editor.getHTML();
      updateContent("button.subText", newText);
    },
  });

  // Обновляем редакторы при загрузке данных
  useEffect(() => {
    if (!loading && content) {
      setTimeout(() => {
        // Обновляем заголовок
        safeUpdateEditor(titleEditor, currentData.title || "");

        // Обновляем подзаголовок только для monitoring
        if (variant === "monitoring") {
          safeUpdateEditor(subtitleEditor, content.monitoring?.subtitle || "");
        }

        // Безопасно обновляем параграфы
        currentParagraphs.forEach((paragraph, index) => {
          if (paragraphEditors[index]) {
            safeUpdateEditor(paragraphEditors[index], paragraph || "");
          }
        });

        // Обновляем кнопки
        safeUpdateEditor(buttonMainEditor, content.button?.mainText || "");
        safeUpdateEditor(buttonSubEditor, content.button?.subText || "");
      }, 100);
    }
  }, [content, variant, loading, currentParagraphs]);

  const shortText =
    currentData.shortText ||
    (variant === "monitoring"
      ? "Мониторинг и диагностика отклонений обеспечивает непрерывное наблюдение за ключевыми показателями: CTR, конверсией, позициями карточек, рекомендательными полками, динамикой цен и контента... "
      : "MPpulse проводит построчный анализ ключевых запросов с учётом 86 факторов и формирует рекомендации по конкретным действиям...");

  const editorClassName = isAdmin
    ? "border border-dashed border-transparent hover:border-blue-300 rounded px-1 -mx-1 transition-colors min-h-[20px] block"
    : "";

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex justify-center px-[115px] pb-[82px] max-[1900px]:px-[40px] max-xl:pb-[40px] max-md:p-0 max-md:pb-[35px] overflow-y-auto">
      <div className="flex gap-[79px] max-[1900px]:gap-[40px] max-md:flex-col-reverse max-md:items-center max-md:gap-[20px]">
        {variant === "monitoring" ? (
          <img
            className="max-[1900px]:w-[272px] max-[1900px]:h-[548px] max-md:w-[252px] max-md:h-[516px] max-md:order-2"
            src={PHONE1}
            alt="phone"
          />
        ) : (
          <img
            className="max-[1900px]:w-[272px] max-[1900px]:h-[548px] max-md:w-[252px] max-md:h-[516px] max-md:order-2"
            src={PHONE2}
            alt="phone"
          />
        )}
        <div
          className={`flex flex-col ${
            variant === "monitoring"
              ? "gap-[18px] max-[1900px]:gap-[14px]"
              : "gap-[33px] max-[1900px]:gap-[20px]"
          } relative max-md:order-3`}
        >
          <div className="flex flex-col max-[768px]:items-center max-[768px]:justify-center gap-2.5 max-[1900px]:gap-[7px]">
            <h2
              className={`${
                variant === "monitoring"
                  ? "max-[768px]:max-w-[260px]"
                  : "max-[768px]:max-w-[240px]"
              } text-black min-[1900px]:text-[47px] min-[768px]:text-[30px] text-[25px] max-md:text-center font-bold leading-[114%] max-[1900px]:leading-[106.9%] tracking-[-1.5px] max-[1900px]:tracking-[-1px]`}
            >
              {isAdmin ? (
                <EditorContent
                  editor={titleEditor}
                  className={editorClassName}
                />
              ) : (
                <div
                  dangerouslySetInnerHTML={{ __html: currentData.title || "" }}
                />
              )}
            </h2>
            {variant === "monitoring" && (
              <span className="text-[24px] max-[1900px]:text-[14px] font-medium bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] bg-clip-text text-transparent tracking-[-0.85px] max-[1900px]:tracking-[-0.45px] max-md:text-center">
                {isAdmin ? (
                  <EditorContent
                    editor={subtitleEditor}
                    className={`${editorClassName} text-black`}
                  />
                ) : (
                  <div
                    dangerouslySetInnerHTML={{
                      __html:
                        content.monitoring?.subtitle ||
                        "Теперь у вас есть личный AI-аналитик!",
                    }}
                  />
                )}
              </span>
            )}
          </div>
          <div
            className={`flex flex-col relative gap-[22px] max-[1900px]:gap-[20px] max-md:px-[22px] max-md:text-center transition-all duration-300 ${
              isMobile && !isExpanded ? "max-h-[90px] overflow-hidden" : ""
            }`}
          >
            {/* Рендерим только параграфы для текущей модалки из JSON */}
            {currentParagraphs.map((paragraph, index) => (
              <div
                key={index}
                className="text-[18px] max-[1900px]:text-[14px] text-black leading-[135%] tracking-[-0.35px]"
              >
                {isAdmin && paragraphEditors[index] ? (
                  <EditorContent
                    editor={paragraphEditors[index]}
                    className={editorClassName}
                  />
                ) : (
                  <div dangerouslySetInnerHTML={{ __html: paragraph || "" }} />
                )}
              </div>
            ))}

            {isMobile && !isExpanded && (
              <div
                className={`absolute bottom-0 left-0 right-0 h-[80px] bg-gradient-to-t from-white to-transparent pointer-events-none`}
              ></div>
            )}
          </div>

          {isMobile && !isExpanded && (
            <button
              onClick={() => setIsExpanded((prev) => !prev)}
              className="flex gap-[6px] justify-center max-[768px]:mt-[6px]"
            >
              <span className="text-[#49BCFF] font-medium text-[14px] leading-[135%] tracking-[-0.3px] border-b border-[#49BCFF] pb-[1px]">
                Раскрыть полное описание
              </span>
              <img src={ARROW_ICON} alt="arrow" />
            </button>
          )}

          <button
            onClick={(e) => {
              if (isAdmin) {
                e.preventDefault();
                e.stopPropagation();
              } else {
                navigate("/admin");
              }
            }}
            className={`flex items-center relative justify-center gap-2.5 bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] w-[405.58px] max-[1900px]:w-[238.89px] max-[1400px]:w-[238.89px] h-[105.44px] max-[1900px]:h-[62.1px] rounded-[17.57px] max-[1900px]:rounded-[10.35px]  bg-blue-500 transition-all duration-500 hover:opacity-95 hover:shadow-lg transform hover:scale-105 max-[1900px]:left-[-3px] max-md:hidden cursor-pointer`}
          >
            <div className="w-[calc(100%-90px)] left-1/2 -translate-x-1/2 absolute bottom-0 bg-[linear-gradient(270deg,_#49BCFF_0%,_#4C3AFF_100%)] blur-xl rounded-[17.57px] translate-y-2 -z-10 h-4"></div>
            <svg
              viewBox="0 0 54 39"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="opacity-60 w-[31px] h-[22px] min-[1900px]:w-[54px] min-[1900px]:h-[39px]"
            >
              <path
                d="M7.69751 19.6824L17.3405 19.767C18.567 19.8516 19.5821 20.6975 19.9205 21.9663C21.2739 26.7455 22.881 38.1649 24.8688 38.1226C27.3642 38.0803 29.9441 15.9183 31.3398 15.9183C32.3126 15.9183 33.3276 29.41 35.2309 29.41C37.1341 29.41 38.7413 20.4014 41.4481 20.4014C44.1549 20.4014 53.5864 19.5133 53.5864 18.7943C53.5864 18.1599 46.3965 16.8065 37.8954 16.4681C36.7111 16.4258 35.6961 15.5799 35.3577 14.3534C34.1312 10.0394 33.5814 0.269531 31.0438 0.269531C27.618 0.269531 25.6724 22.5584 24.9111 22.5584C23.8961 22.5584 22.6696 5.76774 19.3706 5.76774C16.6215 5.76774 16.4101 16.4258 12.5613 16.7642C3.6373 17.5255 3.55271 19.6824 7.69751 19.6824Z"
                fill="white"
              />
              <path
                d="M2.07255 20.4831C3.07695 20.4831 3.89118 19.7257 3.89118 18.7914C3.89118 17.857 3.07695 17.0996 2.07255 17.0996C1.06814 17.0996 0.253906 17.857 0.253906 18.7914C0.253906 19.7257 1.06814 20.4831 2.07255 20.4831Z"
                fill="white"
              />
            </svg>
            <div className="flex flex-col gap-1 items-start">
              <span className="text-white text-[19.67px] font-bold leading-[105%] uppercase max-[1900px]:text-[11.59px] ">
                {isAdmin ? (
                  <EditorContent
                    editor={buttonMainEditor}
                    className={editorClassName}
                  />
                ) : (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: content.button?.mainText,
                    }}
                  />
                )}
              </span>
              <span className="text-[14.54px] font-light tracking-[0px] leading-[105%] text-white opacity-60 max-[1900px]:text-[8.56px] ">
                {isAdmin ? (
                  <EditorContent
                    editor={buttonSubEditor}
                    className={editorClassName}
                  />
                ) : (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: content.button?.subText,
                    }}
                  />
                )}
              </span>
            </div>
          </button>
        </div>

        <button
          onClick={(e) => {
            if (isAdmin) {
              e.preventDefault();
              e.stopPropagation();
            } else {
              navigate("/admin");
            }
          }}
          className="max-[768px]:mt-[-4px] flex items-center relative justify-center gap-2.5 bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] w-[272px] h-[70.78px] rounded-[11.8px] max-md:order-1 md:hidden cursor-pointer bg-blue-500 transition-all duration-500 hover:opacity-95 hover:shadow-lg transform hover:scale-105"
        >
          <div className="w-[calc(100%-90px)] left-1/2 -translate-x-1/2 absolute bottom-0 bg-[linear-gradient(270deg,_#49BCFF_0%,_#4C3AFF_100%)] blur-xl rounded-[17.57px] translate-y-2 -z-10 h-4"></div>
          <svg
            viewBox="0 0 54 39"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="opacity-60 w-[38.5px] h-[25.41px] lg:w-[54px] lg:h-[39px]"
          >
            <path
              d="M7.69751 19.6824L17.3405 19.767C18.567 19.8516 19.5821 20.6975 19.9205 21.9663C21.2739 26.7455 22.881 38.1649 24.8688 38.1226C27.3642 38.0803 29.9441 15.9183 31.3398 15.9183C32.3126 15.9183 33.3276 29.41 35.2309 29.41C37.1341 29.41 38.7413 20.4014 41.4481 20.4014C44.1549 20.4014 53.5864 19.5133 53.5864 18.7943C53.5864 18.1599 46.3965 16.8065 37.8954 16.4681C36.7111 16.4258 35.6961 15.5799 35.3577 14.3534C34.1312 10.0394 33.5814 0.269531 31.0438 0.269531C27.618 0.269531 25.6724 22.5584 24.9111 22.5584C23.8961 22.5584 22.6696 5.76774 19.3706 5.76774C16.6215 5.76774 16.4101 16.4258 12.5613 16.7642C3.6373 17.5255 3.55271 19.6824 7.69751 19.6824Z"
              fill="white"
            />
            <path
              d="M2.07255 20.4831C3.07695 20.4831 3.89118 19.7257 3.89118 18.7914C3.89118 17.857 3.07695 17.0996 2.07255 17.0996C1.06814 17.0996 0.253906 17.857 0.253906 18.7914C0.253906 19.7257 1.06814 20.4831 2.07255 20.4831Z"
              fill="white"
            />
          </svg>
          <div className="flex flex-col max-[768px]:gap-0 gap-1 items-start">
            <span className="text-white text-[19.67px] font-bold leading-[105%] uppercase max-xl:text-[13.21px]">
              <div
                dangerouslySetInnerHTML={{
                  __html: content.button?.mainText,
                }}
              />
            </span>
            <span className="text-[14.54px] font-light tracking-[0px] leading-[105%] text-white opacity-60 max-[1900px]:text-[9.76px]">
              <div
                dangerouslySetInnerHTML={{
                  __html: content.button?.subText,
                }}
              />
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};

export default ModalContent;
