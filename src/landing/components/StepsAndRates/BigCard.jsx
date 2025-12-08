import React, { useState, useEffect, useRef, useCallback } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useContent } from "../../context/ContentContext";
import { useViewport } from "../../hooks/use-viewport";

import wbicon from "../../assets/wbIconV2.svg";
import settingsicon from "../../assets/settingsIconV2.svg";
import eyeicon from "../../assets/eyeiconV2.svg";
import steam from "../../assets/staem.svg";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export const BigCard = ({ isAdmin }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [stepStates, setStepStates] = useState([false, false, false]);
  const [arrowStates, setArrowStates] = useState([false, false]);
  const [titleAnimation, setTitleAnimation] = useState({ magnetic: false });
  const [height, width] = useViewport();

  const { content, updateField, loading } = useContent();
  
  // Локальное состояние для шагов
  const [localSteps, setLocalSteps] = useState([]);
  
  // Инициализация локального состояния при загрузке контента
  useEffect(() => {
    if (content?.connectSteps?.steps && localSteps.length === 0) {
      setLocalSteps(content.connectSteps.steps);
    }
  }, [content?.connectSteps?.steps]);

  // Debounced функция для обновления контекста
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 500),
    [updateField]
  );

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
    width < 1400
      ? "radial-gradient(ellipse 50px 50px at 50% 0%, transparent 0%, black 100%)"
      : "radial-gradient(ellipse 50px 50px at 50% 0%, transparent 0%, black 100%)";

  const maskImageValue = isIphone ? maskValueIphone : maskValueDesktop;

  // Анимации появления
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 200);
    const titleTimer = setTimeout(
      () => setTitleAnimation((prev) => ({ ...prev, magnetic: true })),
      1000
    );

    const stepDelays = [600, 900, 1200];
    const arrowDelays = [750, 1050];

    stepDelays.forEach((delay, i) =>
      setTimeout(() => setStepStates((prev) => {
        const newStates = [...prev];
        newStates[i] = true;
        return newStates;
      }), delay)
    );

    arrowDelays.forEach((delay, i) =>
      setTimeout(() => setArrowStates((prev) => {
        const newStates = [...prev];
        newStates[i] = true;
        return newStates;
      }), delay)
    );

    return () => {
      clearTimeout(timer);
      clearTimeout(titleTimer);
    };
  }, []);

  // ---- Редакторы ----
  const titleEditor = useEditor({
    extensions: [StarterKit],
    content: content?.connectSteps?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("connectSteps.title", editor.getHTML());
    },
  });

  const subtitleEditor = useEditor({
    extensions: [StarterKit],
    content: content?.connectSteps?.subtitle || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("connectSteps.subtitle", editor.getHTML());
    },
  });

  // Флаги для предотвращения циклических обновлений
  const isInitializing = useRef(true);
  const updateFlags = useRef({
    title: false,
    subtitle: false
  });

  // Обновляем редакторы при изменении контента, но только если контент действительно изменился
  useEffect(() => {
    if (isInitializing.current) {
      // Первоначальная инициализация
      if (content?.connectSteps && titleEditor) {
        titleEditor.commands.setContent(content.connectSteps.title || "");
        subtitleEditor?.commands.setContent(content.connectSteps.subtitle || "");
      }
      isInitializing.current = false;
      return;
    }

    // Последующие обновления - только если контент действительно изменился
    if (content?.connectSteps && titleEditor && !updateFlags.current.title) {
      const currentTitle = titleEditor.getHTML();
      const newTitle = content.connectSteps.title || "";
      
      if (currentTitle !== newTitle) {
        titleEditor.commands.setContent(newTitle);
      }
    }

    if (content?.connectSteps && subtitleEditor && !updateFlags.current.subtitle) {
      const currentSubtitle = subtitleEditor.getHTML();
      const newSubtitle = content.connectSteps.subtitle || "";
      
      if (currentSubtitle !== newSubtitle) {
        subtitleEditor.commands.setContent(newSubtitle);
      }
    }
  }, [content?.connectSteps, titleEditor, subtitleEditor]);

  // Обновляем обработчики onUpdate с флагами
  useEffect(() => {
    if (titleEditor) {
      const originalOnUpdate = titleEditor.options.onUpdate;
      titleEditor.options.onUpdate = ({ editor }) => {
        updateFlags.current.title = true;
        if (originalOnUpdate) {
          originalOnUpdate({ editor });
        }
        // Сбрасываем флаг через короткое время
        setTimeout(() => {
          updateFlags.current.title = false;
        }, 100);
      };
    }

    if (subtitleEditor) {
      const originalOnUpdate = subtitleEditor.options.onUpdate;
      subtitleEditor.options.onUpdate = ({ editor }) => {
        updateFlags.current.subtitle = true;
        if (originalOnUpdate) {
          originalOnUpdate({ editor });
        }
        // Сбрасываем флаг через короткое время
        setTimeout(() => {
          updateFlags.current.subtitle = false;
        }, 100);
      };
    }

    return () => {
      // Восстанавливаем оригинальные обработчики при размонтировании
      if (titleEditor && titleEditor.options.onUpdate) {
        titleEditor.options.onUpdate = titleEditor.options._originalOnUpdate;
      }
      if (subtitleEditor && subtitleEditor.options.onUpdate) {
        subtitleEditor.options.onUpdate = subtitleEditor.options._originalOnUpdate;
      }
    };
  }, [titleEditor, subtitleEditor]);

  // ---- Обработчики шагов с локальным состоянием ----
  const handleStepChange = (stepIndex, field, value) => {
    // Обновляем локальное состояние сразу
    setLocalSteps(prev => {
      const newSteps = [...prev];
      if (!newSteps[stepIndex]) {
        newSteps[stepIndex] = { title: "", description: "" };
      }
      newSteps[stepIndex] = {
        ...newSteps[stepIndex],
        [field]: value
      };
      return newSteps;
    });
    
    // Debounced обновление в контексте
    debouncedUpdateField(`connectSteps.steps[${stepIndex}].${field}`, value);
  };

  // Создаем редакторы для шагов
  const stepsEditors = [0, 1, 2].map((index) => ({
    title: useEditor({
      extensions: [StarterKit],
      content: localSteps[index]?.title || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleStepChange(index, 'title', editor.getHTML());
      },
    }),
    description: useEditor({
      extensions: [StarterKit],
      content: localSteps[index]?.description || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleStepChange(index, 'description', editor.getHTML());
      },
    }),
  }));

  // Обновляем редакторы шагов при изменении локального состояния
  useEffect(() => {
    stepsEditors.forEach((editor, index) => {
      const step = localSteps[index] || {};

      if (editor.title && editor.title.getHTML() !== (step.title || "")) {
        editor.title.commands.setContent(step.title || "", {
          preserveWhitespace: true,
          preserveCursor: true, // ✅ сохраняем позицию курсора
        });
      }

      if (editor.description && editor.description.getHTML() !== (step.description || "")) {
        editor.description.commands.setContent(step.description || "", {
          preserveWhitespace: true,
          preserveCursor: true, // ✅ сохраняем позицию курсора
        });
      }
    });
  }, [localSteps, stepsEditors]);

  // Функция для безопасного получения данных шага
  const getStepData = (index) => {
    if (!localSteps[index]) {
      return { title: "", description: "" };
    }
    return localSteps[index];
  };

  if (loading) return <p>Загрузка...</p>;

  return (
    <div
      className={`relative flex flex-col items-center justify-center transition-all duration-1000 ${
        isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-8 scale-95"
      }`}
    >
      <div
        className={`text-blue-500 rounded-full w-[38px] min-[1400px]:w-[55px] h-[38px] min-[1400px]:h-[55px] absolute top-[-20px] min-[1400px]:top-[-30px] left-1/2 -translate-x-1/2 z-30 ${
          isIphone
            ? "bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] border border-[#4b96ff] top-[-32px] w-[50px] h-[50px]"
            : ""
        }`}
      >
        <img
          src={steam}
          alt="icon"
          className={`w-[38px] min-[1400px]:w-[58px] h-[38px] min-[1400px]:h-[58px] ${
            isIphone ? "w-[38px] h-[49px] ms-[5px] pb-[1px]" : ""
          }`}
        />
      </div>
      <div
        id="howItWork"
        className="w-full z-20 min-[768px]:pt-[62px] min-[1400px]:pt-[120px] min-[768px]:rounded-[25px] bg-white flex flex-col items-center min-[768px]:px-[40px] min-[1600px]:px-[120px] py-[44px_44px] min-[768px]:py-[44px_42px] min-[1400px]:py-[44px_118px] gap-[10px] min-[768px]:gap-[8px] min-[1400px]:gap-[10px]"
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
        <div
          className={`text-[24px] min-[768px]:text-[30px] min-[1400px]:text-[47.04px] tracking-[-1.3px] text-center transition-all duration-1000 delay-300 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <p
            className={`text-[#1D1D1D] leading-[115%] tracking-[-1px] max-[768px]:mx-4 max-[768px]:px-10 max-[768px]:pt-[6px] ${
              titleAnimation.magnetic ? "animate-pulse" : ""
            }`}
          >
            {isAdmin ? (
              <EditorContent editor={titleEditor} />
            ) : (
              <p
                dangerouslySetInnerHTML={{
                  __html: content?.connectSteps?.title || "Как это работает",
                }}
              />
            )}
          </p>
        </div>
        <div
          className={`flex flex-col gap-[19.5px] transition-all duration-1000 delay-500 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <p className="max-[768px]:px-20 text-black opacity-50 text-[15px] min-[768px]:text-[17.39px] min-[1400px]:text-[20px] leading-[135%] tracking-[-0.3px] text-center">
            {isAdmin ? (
              <EditorContent editor={subtitleEditor} />
            ) : (
              <p
                dangerouslySetInnerHTML={{
                  __html: content?.connectSteps?.subtitle || "Описание процесса",
                }}
              />
            )}
          </p>
        </div>
        <div
          className={`hidden min-[1400px]:flex z-[999] max-[768px]:flex-col items-center gap-[10px] min-[768px]:gap-[3px] min-[1400px]:gap-[36px] min-[768px]:mt-[6px] min-[1400px]:mt-[58px] transition-all duration-1000 delay-600 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div
            className={`flex min-[768px]:flex-col min-[1400px]:flex-row items-center gap-[26.11px] min-[768px]:w-[171.66px] min-[1400px]:w-[297.58px] transition-all duration-700 ${
              stepStates[0]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            <img
              className="max-[768px]:size-[80px] size-[106px] transition-all duration-500"
              src={wbicon}
              alt=""
            />
            <div className="flex flex-col gap-[5.42px] text-black">
              <p className="min-[768px]:text-[20px] min-[1400px]:text-[25.06px] leading-[110%] font-bold tracking-[-0.6px]">
                {isAdmin ? (
                  <EditorContent editor={stepsEditors[0].title} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: getStepData(0).title,
                      }}
                    />
                  </>
                )}
              </p>
              <p className="max-[1400px]:max-w-[182px] min-[768px]:text-[15px] min-[1400px]:text-[18.8px] leading-[135%] opacity-50 tracking-[-0.3px]">
                {isAdmin ? (
                  <EditorContent editor={stepsEditors[0].description} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: getStepData(0).description,
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
          <div
            className={`transition-all duration-500 ${
              arrowStates[0] ? "opacity-100 scale-100" : "opacity-0 scale-75"
            }`}
          >
            <svg
              width="28"
              height="48"
              viewBox="0 0 28 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="max-[768px]:hidden"
            >
              <path
                d="M23 24L25.1724 26.069L27.1429 24L25.1724 21.931L23 24ZM5.17241 0.931034C4.02975 -0.268757 2.13082 -0.315071 0.931032 0.827587C-0.268759 1.97025 -0.315074 3.86918 0.827585 5.06897L3 3L5.17241 0.931034ZM3 45L5.17241 47.069L25.1724 26.069L23 24L20.8276 21.931L0.827586 42.931L3 45ZM23 24L25.1724 21.931L5.17241 0.931034L3 3L0.827585 5.06897L20.8276 26.069L23 24Z"
                fill="#DEE6F0"
              />
            </svg>
          </div>
          <div
            className={`flex min-[768px]:flex-col min-[1400px]:flex-row items-center gap-[26.11px] min-[768px]:w-[171.66px] min-[1400px]:w-[343.57px] transition-all duration-700 ${
              stepStates[1]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            <img
              className="max-[768px]:size-[80px] size-[106px] transition-all duration-500"
              src={settingsicon}
              alt="settingsicon"
            />
            <div className="flex flex-col gap-[5.42px] text-black">
              <p className="min-[768px]:text-[20px] min-[1400px]:text-[25.06px] leading-[110%] font-bold tracking-[-0.6px]">
                {isAdmin ? (
                  <EditorContent editor={stepsEditors[1].title} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: getStepData(1).title,
                      }}
                    />
                  </>
                )}
              </p>
              <p className="max-[1400px]:max-w-[182px] min-[768px]:text-[15px] min-[1400px]:text-[18.8px] leading-[135%] opacity-50 tracking-[-0.3px]">
                {isAdmin ? (
                  <EditorContent editor={stepsEditors[1].description} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: getStepData(1).description,
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
          <div
            className={`transition-all duration-500 ${
              arrowStates[1] ? "opacity-100 scale-100" : "opacity-0 scale-75"
            }`}
          >
            <svg
              width="28"
              height="48"
              viewBox="0 0 28 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="max-[768px]:hidden"
            >
              <path
                d="M23 24L25.1724 26.069L27.1429 24L25.1724 21.931L23 24ZM5.17241 0.931034C4.02975 -0.268757 2.13082 -0.315071 0.931032 0.827587C-0.268759 1.97025 -0.315074 3.86918 0.827585 5.06897L3 3L5.17241 0.931034ZM3 45L5.17241 47.069L25.1724 26.069L23 24L20.8276 21.931L0.827586 42.931L3 45ZM23 24L25.1724 21.931L5.17241 0.931034L3 3L0.827585 5.06897L20.8276 26.069L23 24Z"
                fill="#DEE6F0"
              />
            </svg>
          </div>
          <div
            className={`flex min-[768px]:flex-col min-[1400px]:flex-row items-center gap-[26.11px] min-[768px]:w-[171.66px] min-[1400px]:w-[357.14px] transition-all duration-700 ${
              stepStates[2]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            <img
              className="max-[768px]:size-[80px] size-[106px] transition-all duration-500"
              src={eyeicon}
              alt="eyeicon"
            />
            <div className="flex flex-col gap-[5.42px] text-black">
              <p className="min-[768px]:text-[20px] min-[1400px]:text-[25.06px] leading-[110%] font-bold tracking-[-0.6px]">
                {isAdmin ? (
                  <EditorContent editor={stepsEditors[2].title} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: getStepData(2).title,
                      }}
                    />
                  </>
                )}
              </p>
              <p className="max-[1400px]:max-w-[182px] min-[768px]:text-[15px] min-[1400px]:text-[18.8px] leading-[135%] opacity-50 tracking-[-0.3px]">
                {isAdmin ? (
                  <EditorContent editor={stepsEditors[2].description} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: getStepData(2).description,
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
        <div
          className={`z-[999] max-[1400px]:flex hidden max-[768px]:flex-col items-center min-[768px]:items-start min-[1400px]:items-center gap-[10px] min-[768px]:gap-[21px] min-[1400px]:gap-[36px] max-[768px]:pl-6 mt-[20px] min-[768px]:mt-[20px] min-[1400px]:mt-[58px] transition-all duration-1000 delay-600 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div
            className={`flex min-[768px]:flex-col min-[1400px]:flex-row items-center gap-[26.11px] min-[768px]:w-[134px] min-[1400px]:w-[297.58px] transition-all duration-700 ${
              stepStates[0]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            <img
              className="max-[768px]:size-[80px] max-[1400px]:size-[96.85px] transition-all duration-500"
              src={wbicon}
              alt="wbicon"
            />
            <div className="flex flex-col gap-[5.42px] text-black min-[768px]:text-center min-[1400px]:text-left">
              <p className="text-[19.16px] min-[768px]:text-[20px] min-[1400px]:text-[25.06px] leading-[110%] font-bold tracking-[-0.6px]">
                {isAdmin ? (
                  <div>
                    <EditorContent
                      key={window.innerWidth}
                      editor={stepsEditors[0].title}
                    />
                  </div>
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.connectSteps?.steps[0].title,
                      }}
                    />
                  </>
                )}
              </p>
              <p className="max-[1400px]:max-w-[182px] text-[14.3px] min-[768px]:text-[15px] min-[1400px]:text-[18.8px] leading-[135%] opacity-50 tracking-[-0.3px]">
                {isAdmin ? (
                  <div>
                    <EditorContent
                      key={window.innerWidth}
                      editor={stepsEditors[0].description}
                    />
                  </div>
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.connectSteps?.steps[0].description,
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
          <div
            className={`transition-all duration-500 ${
              arrowStates[0] ? "opacity-100 scale-100" : "opacity-0 scale-75"
            }`}
          >
            <svg
              width="28"
              height="48"
              viewBox="0 0 28 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="max-[768px]:hidden max-[1400px]:h-[44px] max-[1400px]:mt-[28px]"
            >
              <path
                d="M23 24L25.1724 26.069L27.1429 24L25.1724 21.931L23 24ZM5.17241 0.931034C4.02975 -0.268757 2.13082 -0.315071 0.931032 0.827587C-0.268759 1.97025 -0.315074 3.86918 0.827585 5.06897L3 3L5.17241 0.931034ZM3 45L5.17241 47.069L25.1724 26.069L23 24L20.8276 21.931L0.827586 42.931L3 45ZM23 24L25.1724 21.931L5.17241 0.931034L3 3L0.827585 5.06897L20.8276 26.069L23 24Z"
                fill="#DEE6F0"
              />
            </svg>
          </div>
          <div
            className={`flex min-[768px]:flex-col min-[1400px]:flex-row items-center gap-[26.11px] min-[768px]:w-[171.66px] min-[1400px]:w-[343.57px] transition-all duration-700 ${
              stepStates[1]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            <img
              className="max-[768px]:size-[80px] max-[1400px]:size-[96.85px] transition-all duration-500"
              src={settingsicon}
              alt="settingsicon"
            />
            <div className="flex flex-col gap-[5.42px] text-black min-[768px]:text-center min-[1400px]:text-left">
              <p className="text-[19.16px] min-[768px]:text-[20px] min-[1400px]:text-[25.06px] leading-[110%] font-bold tracking-[-0.6px]">
                {isAdmin ? (
                  <div>
                    <EditorContent
                      key={window.innerWidth}
                      editor={stepsEditors[1].title}
                    />
                  </div>
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.connectSteps?.steps[1].title,
                      }}
                    />
                  </>
                )}
              </p>
              <p className="max-[1400px]:max-w-[182px] text-[14.3px] min-[768px]:text-[15px] min-[1400px]:text-[18.8px] leading-[135%] opacity-50 tracking-[-0.3px]">
                {isAdmin ? (
                  <div>
                    <EditorContent
                      key={window.innerWidth}
                      editor={stepsEditors[1].description}
                    />
                  </div>
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.connectSteps?.steps[1].description,
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
          <div
            className={`transition-all duration-500 ${
              arrowStates[1] ? "opacity-100 scale-100" : "opacity-0 scale-75"
            }`}
          >
            <svg
              width="28"
              height="48"
              viewBox="0 0 28 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="max-[768px]:hidden max-[1400px]:h-[44px] max-[1400px]:mt-[28px]"
            >
              <path
                d="M23 24L25.1724 26.069L27.1429 24L25.1724 21.931L23 24ZM5.17241 0.931034C4.02975 -0.268757 2.13082 -0.315071 0.931032 0.827587C-0.268759 1.97025 -0.315074 3.86918 0.827585 5.06897L3 3L5.17241 0.931034ZM3 45L5.17241 47.069L25.1724 26.069L23 24L20.8276 21.931L0.827586 42.931L3 45ZM23 24L25.1724 21.931L5.17241 0.931034L3 3L0.827585 5.06897L20.8276 26.069L23 24Z"
                fill="#DEE6F0"
              />
            </svg>
          </div>
          <div
            className={`flex min-[768px]:flex-col min-[1400px]:flex-row items-center gap-[26.11px] min-[768px]:w-[182.66px] min-[1400px]:w-[357.14px] transition-all duration-700 ${
              stepStates[2]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            <img
              className="max-[768px]:size-[80px] max-[1400px]:size-[96.85px] transition-all duration-500"
              src={eyeicon}
              alt="eyeicon"
            />
            <div className="flex flex-col gap-[5.42px] text-black min-[768px]:text-center min-[1400px]:text-left">
              <p className="text-[19.16px] min-[768px]:text-[20px] min-[1400px]:text-[25.06px] leading-[110%] font-bold tracking-[-0.6px]">
                {isAdmin ? (
                  <div>
                    <EditorContent
                      key={window.innerWidth}
                      editor={stepsEditors[2].title}
                    />
                  </div>
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.connectSteps?.steps[2].title,
                      }}
                    />
                  </>
                )}
              </p>
              <p className="max-[1400px]:max-w-[182px] text-[14.3px] min-[768px]:text-[15px] min-[1400px]:text-[18.8px] leading-[135%] opacity-50 tracking-[-0.3px]">
                {isAdmin ? (
                  <div>
                    <EditorContent
                      key={window.innerWidth}
                      editor={stepsEditors[2].description}
                    />
                  </div>
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.connectSteps?.steps[2].description,
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="hidden min-[768px]:block shadow-xl -z-10 absolute top-0 right-1/2 translate-x-1/2 w-[calc(100%-60px)] min-[768px]:w-[calc(100%-40px)] min-[1400px]:w-[calc(100%-120px)] h-[calc(100%-25px)] min-[768px]:h-[calc(100%-35px)] min-[1400px]:h-[calc(100%-25px)] rounded-[25px] bg-white opacity-50 mt-[50px]"></div>
      {/* Большая тень под блоком */}
      <div className="absolute top-0 min-[768px]:top-4 min-[1400px]:top-0 left-1/2 -translate-x-1/2 w-[calc(100%+0px)] min-[768px]:w-[calc(100%+40px)] min-[1400px]:w-[calc(100%+80px)] h-[calc(100%-100px)] min-[1400px]:h-full bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] opacity-35 min-[1400px]:opacity-15 blur-3xl rounded-[60px]"></div>
    </div>
  );
};
