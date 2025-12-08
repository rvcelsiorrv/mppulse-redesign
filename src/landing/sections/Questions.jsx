import React, { useState, useEffect, useRef, useCallback } from "react";
import { QuestionCard } from "../components/Questions/QuestionCard";
import BACK from "../assets/backCircle.svg";
import { useStaggeredAnimation } from "../hooks/useIntersectionObserver";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useContent } from "../context/ContentContext";
import Bold from "@tiptap/extension-bold";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { useNavigate } from "react-router-dom";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export const Questions = ({ isAdmin }) => {
  const navigate = useNavigate();
  const [openQuestion, setOpenQuestion] = useState(1);
  const [sectionRef, isSectionVisible, , questionStates] = useStaggeredAnimation({
    threshold: 0.1,
    rootMargin: "0px",
    triggerOnce: true,
    delay: 200,
    childCount: 5,
    staggerDelay: 200,
  });

  const [titleAnimation, setTitleAnimation] = useState({
    show: false,
    assemble: false,
    magnetic: false,
  });

  const { content, updateField, loading } = useContent();
  
  // Локальное состояние для вопросов
  const [localQuestions, setLocalQuestions] = useState([]);
  
  // Инициализация локального состояния при загрузке контента
  useEffect(() => {
    if (content?.questions?.questions && localQuestions.length === 0) {
      setLocalQuestions(content.questions.questions);
    }
  }, [content?.questions?.questions]);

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
    content: content?.questions?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("questions.title", editor.getHTML());
    },
  });

  const titleMobileEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.questions?.titleMobile || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("questions.titleMobile", editor.getHTML());
    },
  });

  const footEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.questions?.freeTrial?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("questions.freeTrial.title", editor.getHTML());
    },
  });

  const footDesc = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.questions?.freeTrial?.description || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("questions.freeTrial.description", editor.getHTML());
    },
  });

  const footMobileEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.questions?.freeTrial?.titleMobile || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("questions.freeTrial.titleMobile", editor.getHTML());
    },
  });

  const ButEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.questions?.freeTrial?.button || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("questions.freeTrial.button", editor.getHTML());
    },
  });

  // Обновляем редакторы при изменении контента
  useEffect(() => {
    const safeSetContent = (editor, newContent) => {
      if (!editor) return;
      // Обновляем только если редактор не в фокусе и контент отличается
      if (!editor.isFocused && editor.getHTML() !== newContent) {
        editor.commands.setContent(newContent);
      }
    };

    if (!content?.questions) return;

    // Заголовки
    safeSetContent(titleEditor, content.questions.title || "");
    safeSetContent(titleMobileEditor, content.questions.titleMobile || "");

    // Футер
    safeSetContent(footEditor, content.questions.freeTrial?.title || "");
    safeSetContent(footDesc, content.questions.freeTrial?.description || "");
    safeSetContent(footMobileEditor, content.questions.freeTrial?.titleMobile || "");

    // Кнопка
    safeSetContent(ButEditor, content.questions.freeTrial?.button || "");

  }, [content, titleEditor, titleMobileEditor, footEditor, footDesc, footMobileEditor, ButEditor]);


  // ---- Обработчики вопросов с локальным состоянием ----
  const handleQuestionChange = (questionIndex, field, value) => {
    // Обновляем локальное состояние сразу
    setLocalQuestions(prev => {
      const newQuestions = [...prev];
      if (!newQuestions[questionIndex]) {
        newQuestions[questionIndex] = { question: "", answer: "" };
      }
      newQuestions[questionIndex] = {
        ...newQuestions[questionIndex],
        [field]: value
      };
      return newQuestions;
    });
    
    // Debounced обновление в контексте
    debouncedUpdateField(`questions.questions[${questionIndex}].${field}`, value);
  };

  // Функция для безопасного получения данных вопроса
  const getQuestionData = (index) => {
    if (!localQuestions[index]) {
      return { question: "", answer: "" };
    }
    return localQuestions[index];
  };

  const handleToggle = (questionId) => {
    if (openQuestion === questionId) {
      setOpenQuestion(1);
    } else {
      setOpenQuestion(questionId);
    }
  };

  // ---- Анимация заголовка ----
  useEffect(() => {
    if (isSectionVisible) {
      const titleTimers = [
        setTimeout(() => setTitleAnimation((prev) => ({ ...prev, show: true })), 100),
        setTimeout(() => setTitleAnimation((prev) => ({ ...prev, assemble: true })), 300),
        setTimeout(() => setTitleAnimation((prev) => ({ ...prev, magnetic: true })), 500),
      ];

      return () => {
        titleTimers.forEach((timer) => clearTimeout(timer));
      };
    }
  }, [isSectionVisible]);

  return (
    <div
      ref={sectionRef}
      className="overflow-y-hidden questions-section relative bg-[#F7F7F7] pb-[130px] h-[1410px] min-[410px]:h-[1370px] min-[422px]:h-[1370px] min-[768px]:h-[1280px] min-[1400px]:h-[1410px] min-[1600px]:h-[1864px] min-[1920px]:h-[1750px] min-[2100px]:h-[1800px] min-[2300px]:h-[1760px] min-[2600px]:h-[1730px] min-[4500px]:h-[2130px]"
    >
      <div
        className={`flex flex-col w-[100%] !absolute left-1/2 -translate-x-1/2 bottom-[360px] min-[768px]:bottom-[260px] min-[1600px]:bottom-[380px] min-[1920px]:bottom-[250px] min-[2700px]:bottom-[180px] min-[4000px]:bottom-[170px] z-[9999] max-[1920px]:gap-[9px] gap-[11px] min-[1600px]:mb-[44px] min-[768px]:mb-[0px] mb-[40px] z-10 transition-all duration-1000 delay-800 ${
          isSectionVisible
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-8"
        }`}
      >
        <p className="min-[1600px]:text-[47.04px] min-[768px]:text-[35px] text-[24px]  leading-[115%] text-center">
          {isAdmin ? (
            <>
              <div className="hidden md:block">
                <EditorContent editor={footEditor} />
              </div>
              <div className="md:hidden">
                <EditorContent editor={footMobileEditor} />
              </div>
            </>
          ) : (
            <>
              <span
                className="hidden md:inline tracking-[-1.2px]"
                dangerouslySetInnerHTML={{
                  __html:
                    content?.questions?.freeTrial?.title ||
                    "Попробуйте бесплатно",
                }}
              />
              <span
                className="md:hidden tracking-[-1.2px]"
                dangerouslySetInnerHTML={{
                  __html:
                    content?.questions?.freeTrial?.titleMobile ||
                    "Попробуйте бесплатно",
                }}
              />
            </>
          )}
        </p>
        <p className="text-black opacity-50 min-[1600px]:text-[20px] min-[768px]:text-[17px] text-[15px] leading-[135%] tracking-[-0.3px] text-center max-md:px-10">
          {isAdmin ? (
            <>
              <EditorContent editor={footDesc} />
            </>
          ) : (
            <>
              <span
                dangerouslySetInnerHTML={{
                  __html:
                    content?.questions?.freeTrial?.description ||
                    "Оставьте заявку и получите бесплатный доступ на 3 дня",
                }}
              />
            </>
          )}
        </p>
      </div>
      <div className="w-full flex justify-center items-center absolute bottom-[280px] min-[768px]:bottom-[-50px] min-[1600px]:bottom-[80px] min-[1920px]:bottom-[20px] min-[2700px]:bottom-[-50px] min-[3710px]:bottom-[-60px] z-[9999]">
        <div
          onClick={(e) => {
            if (isAdmin) {
              e.preventDefault();
              e.stopPropagation();
            } else {
              navigate("/admin");
            }
          }}
          className={`flex items-center justify-center gap-[14.15px]
      bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)]
      min-[1600px]:w-[453px] min-[1600px]:h-[105px]
      min-[768px]:w-[333.71px] min-[768px]:h-[77.35px]
      w-[320.23px] h-[83.25px]
      min-[768px]:rounded-[17.57px] rounded-[13.87px]
      z-10 transition-all duration-1000 hover:scale-105 hover:shadow-lg
      min-[1600px]:mb-[120px] min-[768px]:mb-[200px] mb-[0px]
      ${
        isSectionVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-4 scale-95"
      }`}
        >
          {/* Градиентная тень снизу */}
          <div className="w-[calc(100%-120px)] left-1/2 -translate-x-1/2 absolute bottom-0 bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] blur-xl min-[768px]:rounded-[17.57px] rounded-[13.87px] translate-y-1 -z-10 h-4"></div>

          <svg
            viewBox="0 0 54 39"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="opacity-60 min-[1600px]:w-[54px] min-[1600px]:h-[39px] w-[35px] h-[27px] z-10"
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

          <div className="relative flex flex-col gap-[4px] text-white leading-[105%]">
            <p className="uppercase min-[1600px]:text-[19.67px] text-[14.49px] font-bold">
              {isAdmin ? (
                <EditorContent editor={ButEditor} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{
                    __html:
                      content?.questions?.freeTrial?.button ||
                      "Попробовать бесплатно",
                  }}
                />
              )}
            </p>
          </div>
        </div>
      </div>

      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-full min-[4500px]:h-[2500px] min-[4500px]:mt-[-800px] min-[4090px]:h-[1890px] min-[3800px]:h-[1940px] min-[3650px]:h-[2020px] min-[3300px]:h-[2100px] min-[2900px]:h-[2250px] min-[2700px]:h-[2420px] min-[2240px]:h-[2350px] min-[2100px]:h-[1710px] min-[1600px]:h-[1750px] min-[1400px]:h-[1300px] min-[768px]:h-[1228px] min-[360px]:mt-[370px] min-[370px]:mt-[360px] min-[390px]:mt-[360px] min-[400px]:mt-[330px] min-[410px]:mt-[310px] min-[422px]:mt-[320px] min-[439px]:mt-[320px] min-[600px]:mt-[320px] min-[768px]:mt-[0px] min-[2240px]:mt-[-470px] h-[687px] bg-cover bg-no-repeat bg-center z-0 pointer-events-none"
        style={{ backgroundImage: `url(${BACK})` }}
      />
      <div className="content-container min-[1600px]:px-[220px] min-[1800px]:px-[360px] px-0">
        <div
          className={`pt-[44px] min-[768px]:pt-[62px] min-[1600px]:pt-[136px] flex flex-col items-center justify-center transition-all duration-1000 ${
            isSectionVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8"
          }`}
        >
          <p
            id="faq"
            className={`min-[1600px]:text-[47.04px] min-[768px]:text-[30px] text-[24px] font-bold leading-[115%] min-[1600px]:tracking-[-1.5px] tracking-[-0.9px] min-[1600px]:mb-[56px] min-[768px]:mb-[39px] mb-[20px] text-center z-10 ${
              titleAnimation.show ? "opacity-100" : "opacity-0"
            } transition-all duration-1000 ease-out`}
          >
            <span
              className={`inline-block transition-all duration-700 ease-out ${
                titleAnimation.assemble
                  ? "opacity-100 translate-x-0 scale-100"
                  : "opacity-0 -translate-x-8 scale-75"
              } ${titleAnimation.magnetic ? "animate-pulse" : ""}`}
            >
              {isAdmin ? (
                <>
                  <div className="hidden md:block">
                    <EditorContent editor={titleEditor} />
                  </div>
                  <div className="md:hidden">
                    <EditorContent editor={titleMobileEditor} />
                  </div>
                </>
              ) : (
                <>
                  <span
                    className="hidden md:inline"
                    dangerouslySetInnerHTML={{
                      __html:
                        content?.questions?.title || "Часто задаваемые вопросы",
                    }}
                  />
                  <span
                    className="md:hidden"
                    dangerouslySetInnerHTML={{
                      __html:
                        content?.questions?.titleMobile ||
                        "Часто задаваемые вопросы",
                    }}
                  />
                </>
              )}
            </span>
          </p>
          <div
            className={`min-[360px]:px-[20px] min-[768px]:px-[4%] min-[1600px]:px-[0px] relative flex flex-col min-[4500px]:pb-[700px] min-[2100px]:pb-[400px] min-[1900px]:pb-[311px] min-[1600px]:pb-[320px] min-[768px]:pb-[233px] pb-[128px] transition-all duration-1000 delay-600 ${
              isSectionVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div className="w-full flex flex-col min-[1600px]:gap-[18.5px] min-[768px]:gap-[14.56px] gap-[9px] max-[1600px]:items-center bg-cover bg-no-repeat bg-center z-10">
              {localQuestions.map((q, index) => (
                <div
                  key={index}
                  className={`transition-all duration-700 w-[100%] hover:scale-[1.02] rounded-full hover:shadow-lg ${
                    questionStates[index]
                      ? "opacity-100 translate-y-0 scale-100"
                      : "opacity-0 translate-y-4 scale-95"
                  }`}
                >
                  <QuestionCard
                    number={index + 1}
                    question={getQuestionData(index).question}
                    answer={getQuestionData(index).answer}
                    isOpen={openQuestion === index + 1}
                    isAdmin={isAdmin}
                    questionIndex={index}
                    onQuestionChange={handleQuestionChange}
                    onToggle={() => handleToggle(index + 1)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};