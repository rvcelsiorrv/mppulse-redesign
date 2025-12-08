import { Switch } from "antd";
import { useState, useEffect, useRef, useCallback } from "react";
import HeroImg from "../assets/hero-img-new.png";
import HeroImg768 from "../assets/hero-img-768-new.png";
import HeroImg360 from "../assets/hero-img-360-new.png";
import Header from "../components/Header";
import { useStaggeredAnimation } from "../hooks/useIntersectionObserver";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useContent } from "../context/ContentContext";
import { useNavigate } from "react-router-dom";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export const Hero = ({ isAdmin }) => {
  const { content, updateField, loading, loadContent } = useContent();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  // Используем Intersection Observer для анимации секции
  const [heroRef, isHeroVisible] = useStaggeredAnimation({
    threshold: 0.1,
    rootMargin: "0px",
    triggerOnce: true,
    delay: 100,
    childCount: 4, // Количество свитчей
    staggerDelay: 200,
  });

  // Состояние для свитчей
  const [switchStates, setSwitchStates] = useState([
    false,
    false,
    false,
    false,
  ]);

  // Флаги для предотвращения циклических обновлений
  const isInitializing = useRef(true);
  const updateFlags = useRef({
    place: false,
    switch1: false,
    switch2: false,
    switch3: false,
    switch4: false,
    mainText: false,
    subText: false,
    subPlace: false,
  });

  // Запускаем анимацию свитчей когда секция становится видимой
  useEffect(() => {
    if (isHeroVisible) {
      const switchDelays = [800, 1000, 1200, 1400]; // Задержки для каждого свитча

      switchDelays.forEach((delay, index) => {
        setTimeout(() => {
          setSwitchStates((prev) => {
            const newStates = [...prev];
            newStates[index] = true;
            return newStates;
          });
        }, delay);
      });
    }
  }, [isHeroVisible]);

  // Загружаем контент при монтировании компонента
  useEffect(() => {
    if (!content) {
      loadContent();
    }
  }, [content, loadContent]);

  // Функция для обработки пустого контента
  const getSafeContent = (content, defaultValue = "") => {
    if (!content) return defaultValue;
    if (content === "<p></p>" || content === "<p><br></p>") return defaultValue;
    return content;
  };

  // Debounced функция для обновления контекста
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 500),
    [updateField]
  );

  // Функция для обновления свитчей
  const updateSwitch = (index, value) => {
    if (content?.switches) {
      const updatedSwitches = content.switches.map((sw, i) =>
        i === index ? value : sw
      );
      updateField("switches", updatedSwitches);
    }
  };

  // Создание редакторов с улучшенной логикой
  const createEditor = (field, defaultValue = "", fieldType = "main") => {
    const editor = useEditor({
      extensions: [StarterKit],
      content: getSafeContent(
        fieldType === "switch"
          ? content?.switches?.[field]
          : fieldType === "button"
          ? content?.button?.[field]
          : content?.[field],
        defaultValue
      ),
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        if (isInitializing.current) return;

        const html = editor.getHTML();
        updateFlags.current[field] = true;

        if (fieldType === "switch") {
          const indexMap = { switch1: 0, switch2: 1, switch3: 2, switch4: 3 };
          updateSwitch(indexMap[field], html);
        } else if (fieldType === "button") {
          updateField(`button.${field}`, html);
        } else {
          updateField(field, html);
        }
      },
    });

    // Обновление редактора только при изменении контента извне
    useEffect(() => {
      if (editor && content && !updateFlags.current[field]) {
        const currentContent = editor.getHTML();
        let newContent = "";

        if (fieldType === "switch") {
          const indexMap = { switch1: 0, switch2: 1, switch3: 2, switch4: 3 };
          newContent = content.switches?.[indexMap[field]] || "";
        } else if (fieldType === "button") {
          newContent = content.button?.[field] || "";
        } else {
          newContent = content[field] || "";
        }

        newContent = getSafeContent(newContent, defaultValue);

        if (currentContent !== newContent) {
          isInitializing.current = true;
          editor.commands.setContent(newContent);
          setTimeout(() => {
            isInitializing.current = false;
          }, 50);
        }
      }
    }, [content, editor, field, defaultValue, fieldType]);

    return editor;
  };

  // Создаем редакторы с указанием типа поля
  const placeEditor = createEditor("place", "Введите текст...", "main");
  const switch1 = createEditor("switch1", "Оцифровка кабинета", "switch");
  const switch2 = createEditor("switch2", "Анализ всех конверсий", "switch");
  const switch3 = createEditor("switch3", "Оптимизация рекламы", "switch");
  const switch4 = createEditor("switch4", "Поиск причин и решений", "switch");
  const button = createEditor("mainText", "Посмотреть демо", "button");
  const buttonSub = createEditor(
    "subText",
    "Оставьте заявку и получите бесплатный доступ на 3 дня",
    "button"
  );
  const buttonPlace = createEditor(
    "subPlace",
    "И получите бесплатный доступ на 3 дня",
    "button"
  );

  // Сбрасываем флаг инициализации после загрузки
  useEffect(() => {
    if (!loading && content) {
      setTimeout(() => {
        isInitializing.current = false;
        // Сбрасываем все флаги обновления
        Object.keys(updateFlags.current).forEach((key) => {
          updateFlags.current[key] = false;
        });
      }, 1000);
    }
  }, [loading, content]);

  return (
    <div ref={heroRef} className="hero-section relative pb-[274.4px]">
      <div className="content-container min-[360px]:px-[20px] min-[768px]:px-[4%] min-[1600px]:px-[18.7%] min-[2100px]:px-[16%] min-[2300px]:px-[14%] min-[2600px]:px-[7%]">
        <Header isAdmin={isAdmin} />
        <div
          className={`flex max-[1400px]:mx-auto flex-col min-[768px]:max-w-[1000px] min-[1600px]:max-w-[780.93px] mt-1 transition-all duration-1000 ${
            isHeroVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8"
          }`}
        >
          <p
            className={`text-[30.06px] min-[768px]:text-[47.04px] leading-[114%] mb-[15px] min-[768px]:mb-[24.15px] tracking-[-0.6px] transition-all duration-1000 delay-200 ${
              isHeroVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            {/* {isAdmin ? 
            <><EditorContent editor={titleEditor} /></> 
            : <> <p dangerouslySetInnerHTML={{ __html: content?.title }} /> </>} */}
            Ваш личный{" "}
            <span className="font-semibold relative">
              <span className="pr-5">AI</span>{" "}
              <span className="absolute top-1 min-[768px]:top-2 left-9 min-[410px]:left-7 min-[768px]:left-12">
                <svg
                  width="40"
                  height="39"
                  viewBox="0 0 40 39"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="max-[768px]:size-[24.74px] size-[38.72px]"
                >
                  <path
                    d="M32.7339 23.3523C23.7615 26.3166 20.7737 29.305 17.8093 38.2769C17.5654 39.0145 16.5224 39.0145 16.2786 38.2769C13.3143 29.3045 10.3259 26.3167 1.35398 23.3523C0.616381 23.1084 0.616381 22.0654 1.35398 21.8216C10.3264 18.8573 13.3142 15.8689 16.2786 6.89695C16.5225 6.15935 17.5655 6.15935 17.8093 6.89695C20.7736 15.8694 23.762 18.8571 32.7339 21.8216C33.4715 22.0655 33.4715 23.1084 32.7339 23.3523Z"
                    fill="#4B84FF"
                  />
                  <path
                    d="M39.2421 8.61857C34.7569 10.0998 33.262 11.5948 31.7787 16.0819C31.6578 16.4507 31.1363 16.4507 31.0134 16.0819C29.5322 11.5967 28.0371 10.1018 23.55 8.61857C23.1812 8.49762 23.1812 7.97615 23.55 7.85321C28.0352 6.37201 29.5301 4.87696 31.0134 0.389886C31.1343 0.0210798 31.6558 0.0210798 31.7787 0.389886C33.2599 4.87504 34.755 6.36998 39.2421 7.85321C39.6109 7.97416 39.6109 8.49563 39.2421 8.61857Z"
                    fill="#4B84FF"
                  />
                </svg>
              </span>
              <span className="min-[768px]:pl-5">менеджер-аналитик,</span>
            </span>{" "}
            который работает 24/7
          </p>
          <div
            className={`flex items-start gap-[10px] min-[768px]:gap-[17.57px] mb-[18px] min-[768px]:mb-[32.71px] transition-all duration-1000 delay-400 ${
              isHeroVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 15 15"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`size-[12px] min-[768px]:size-[15px] mt-[5px] transition-all duration-500 delay-600 ${
                isHeroVisible ? "opacity-100 scale-100" : "opacity-0 scale-75"
              }`}
            >
              <path
                opacity="0.2"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M13.7253 12.5906L11.0103 9.87558C11.8511 8.63487 12.1991 7.12528 11.9865 5.64169C11.7738 4.15809 11.0157 2.80705 9.86029 1.85248C8.70484 0.897898 7.23503 0.408345 5.73796 0.479443C4.24089 0.550541 2.82409 1.17718 1.76431 2.23696C0.704525 3.29675 0.0778844 4.71355 0.00678667 6.21062C-0.0643111 7.70769 0.425241 9.1775 1.37982 10.3329C2.3344 11.4884 3.68543 12.2465 5.16903 12.4591C6.65263 12.6718 8.16221 12.3237 9.40292 11.4829L12.1179 14.1979C12.331 14.4111 12.6201 14.5308 12.9216 14.5308C13.223 14.5308 13.5121 14.4111 13.7253 14.1979C13.9384 13.9848 14.0582 13.6957 14.0582 13.3942C14.0582 13.0928 13.9384 12.8037 13.7253 12.5906ZM6.02213 10.5148C5.22661 10.5151 4.44887 10.2794 3.78729 9.83767C3.12571 9.39589 2.61001 8.76783 2.30544 8.03292C2.00086 7.29802 1.92109 6.48929 2.07621 5.70904C2.23133 4.92879 2.61438 4.21207 3.1769 3.64955C3.73942 3.08704 4.45613 2.70399 5.23638 2.54887C6.01663 2.39374 6.82536 2.47352 7.56027 2.77809C8.29517 3.08267 8.92323 3.59836 9.36501 4.25994C9.80678 4.92152 10.0424 5.69926 10.0421 6.49478C10.0421 7.56095 9.61858 8.58345 8.86469 9.33734C8.11079 10.0912 7.08829 10.5148 6.02213 10.5148Z"
                fill="black"
              />
            </svg>
            <p className="max-[370px]:w-[254px] min-[1400px]:max-w-[700px] text-[15px] min-[768px]:text-[19.67px] leading-[135%] opacity-50 tracking-[-0.4px]">
              {isAdmin ? (
                <EditorContent editor={placeEditor} />
              ) : (
                <>
                  <>
                    {" "}
                    <p
                      dangerouslySetInnerHTML={{ __html: content?.place }}
                    />{" "}
                  </>
                </>
              )}
            </p>
          </div>
          <div
            className={`flex flex-wrap max-w-[651.6px] gap-[7px] min-[768px]:gap-[13.27px] mb-[21px] min-[768px]:mb-[35.28px] transition-all duration-1000 delay-600 ${
              isHeroVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div
              className={`bg-white flex items-center pl-[13.6px] min-[768px]:pl-[17.92px] gap-[9.38px] min-[768px]:gap-[13.27px] rounded-[16.59px] h-[55.27px] min-[768px]:h-[60.38px] transition-all duration-500 ${
                switchStates[0]
                  ? "scale-100 opacity-100 "
                  : "scale-95 opacity-70"
              }`}
              style={{
                width:
                  "clamp(156.12px, 156.12px + (100vw - 360px) * (311.2 - 156.12) / (768 - 360), 311.2px)",
              }}
            >
              <Switch checked={switchStates[0]} className="custom-switch" />
              <p className="text-[13.58px] min-[768px]:text-[19.67px] font-semibold tracking-[-0.6px] max-[768px]:leading-[110%]">
                {isAdmin ? (
                  <EditorContent editor={switch1} className="min-h-1" />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.switches?.[0],
                      }}
                    />
                  </>
                )}
              </p>
            </div>
            <div
              className={`bg-white flex items-center pl-[13.6px] min-[768px]:pl-[17.92px] gap-[9.38px] min-[768px]:gap-[13.27px] rounded-[16.59px] h-[55.27px] min-[768px]:h-[60.38px] transition-all duration-500 ${
                switchStates[1]
                  ? "scale-100 opacity-100 "
                  : "scale-95 opacity-70"
              }`}
              style={{
                width:
                  "clamp(156.12px, 156.12px + (100vw - 360px) * (327.12 - 156.12) / (768 - 360), 327.12px)",
              }}
            >
              <Switch checked={switchStates[1]} className="custom-switch" />
              <p className="text-[13.58px] min-[768px]:text-[19.67px] font-semibold tracking-[-0.6px] max-[768px]:leading-[110%]">
                {isAdmin ? (
                  <EditorContent editor={switch2} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.switches?.[1],
                      }}
                    />
                  </>
                )}
              </p>
            </div>
            <div
              className={`bg-white flex items-center pl-[13.6px] min-[768px]:pl-[17.92px] gap-[9.38px] min-[768px]:gap-[13.27px] rounded-[16.59px] h-[55.27px] min-[768px]:h-[60.38px] transition-all duration-500 ${
                switchStates[2]
                  ? "scale-100 opacity-100"
                  : "scale-95 opacity-70"
              }`}
              style={{
                width:
                  "clamp(156.12px, 156.12px + (100vw - 360px) * (311.2 - 156.12) / (768 - 360), 311.2px)",
              }}
            >
              <Switch checked={switchStates[2]} className="custom-switch" />
              <p className="text-[13.58px] min-[768px]:text-[19.67px] font-semibold tracking-[-0.6px] max-[768px]:leading-[110%]">
                {isAdmin ? (
                  <EditorContent editor={switch3} />
                ) : (
                  <>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.switches?.[2],
                      }}
                    />
                  </>
                )}
              </p>
            </div>
            <div
              className={`bg-white flex items-center pl-[13.6px] min-[768px]:pl-[17.92px] gap-[9.38px] min-[768px]:gap-[13.27px] rounded-[16.59px] h-[55.27px] min-[768px]:h-[60.38px] transition-all duration-500 ${
                switchStates[3]
                  ? "scale-100 opacity-100 "
                  : "scale-95 opacity-70"
              }`}
              style={{
                width:
                  "clamp(156.12px, 156.12px + (100vw - 360px) * (327.12 - 156.12) / (768 - 360), 327.12px)",
              }}
            >
              <Switch checked={switchStates[3]} className="custom-switch" />
              <p className="text-[13.58px] min-[768px]:text-[19.67px] font-semibold tracking-[-0.6px] max-[768px]:leading-[110%]">
                {isAdmin ? (
                  <EditorContent editor={switch4} />
                ) : (
                  <>
                    <p
                      dangerouslySetInnerHTML={{
                        __html: content?.switches?.[3],
                      }}
                    />
                  </>
                )}
              </p>
            </div>
          </div>
          <div
            className={`relative min-[768px]:ml-[5px] transition-all duration-1000 delay-800 ${
              isHeroVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div
              onClick={(e) => {
                if (isAdmin) {
                  e.preventDefault();
                  e.stopPropagation();
                } else {
                  navigate("/admin");
                }
              }}
              className="relative z-20 flex items-center justify-center gap-[10px] min-[768px]:gap-[14.15px] bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] w-full min-[768px]:w-[405.58px] h-[83px] min-[768px]:h-[105.44px] rounded-[17.57px] hover:scale-105 transition-transform duration-300 cursor-pointer"
            >
              {/* Градиентная тень */}
              <div className="w-[calc(100%-100px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[linear-gradient(270deg,_#49BCFF_0%,_#4C3AFF_100%)] blur-xl rounded-[17.57px] translate-y-4 opacity-60 -z-10"></div>
              <svg
                width="54"
                height="39"
                viewBox="0 0 54 39"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="opacity-60 min-[768px]:w-[54px] min-[768px]:h-[39px] w-[42px] h-[30px]"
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
              <div className="flex flex-col gap-[0px] min-[768px]:gap-[4px] text-white leading-[105%]">
                <p className="uppercase text-[15.53px] min-[768px]:text-[19.67px] font-bold">
                  {isAdmin ? (
                    <EditorContent editor={button} />
                  ) : (
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.button?.mainText,
                      }}
                    />
                  )}
                </p>
                <p className="text-[11.48px] min-[768px]:text-[14.54px] opacity-60 tracking-[-0.1px]">
                  {isAdmin ? (
                    <EditorContent editor={buttonSub} />
                  ) : (
                    <span
                      dangerouslySetInnerHTML={{
                        __html: content?.button?.subText,
                      }}
                    />
                  )}
                </p>
              </div>
            </div>
            <div
              onClick={() => setIsOpen(true)}
              className="hidden min-[768px]:flex ml-[10px] z-10 absolute items-center justify-end top-1/2 -translate-y-1/2 left-0 min-[1600px]:w-[561.96px] w-[636px] h-[91.52px] rounded-[17.57px] border border-[#4ABCFF]"
            >
              <p className="min-[1600px]:max-w-[140.28px] max-w-[220px] text-[#335873] text-[12px] font-medium min-[1600px]:pr-[7.7px] pr-[20px] leading-[125%] tracking-[-0.3px]">
                {isAdmin ? (
                  <EditorContent editor={buttonPlace} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{
                      __html: content?.button?.subPlace,
                    }}
                  />
                )}
              </p>
            </div>
            <div
              onClick={() => setIsOpen(true)}
              className="flex min-[768px]:hidden z-10 absolute items-end justify-center top-0 left-1/2 -translate-x-1/2 w-[calc(100%-38px)] h-[calc(100%+61px)] rounded-[17.57px] border border-[#4ABCFF]"
            >
              <p className="max-w-[247px] text-center text-[#335873] text-[12px] font-medium pb-[18px] leading-[125%] tracking-[-0.3px]">
                <span
                  dangerouslySetInnerHTML={{
                    __html: content?.button?.subPlace,
                  }}
                />
              </p>
            </div>
          </div>
        </div>
      </div>
      <img
        className="z-[30] min-[1400px]:max-w-[740px] min-[1800px]:max-w-[820px] min-[1400px]:max-h-[524px] min-[1800px]:max-h-[543.41px] absolute top-[105px] min-[1400px]:-right-0 min-[1600px]:-right-10 min-[1800px]:right-[calc(50%-960px+100px)] max-[1400px]:hidden min-[1920px]:right-[calc(50%-960px+100px)] min-[2100px]:right-[calc(50%-920px+100px)] min-[2300px]:right-[calc(50%-940px+100px)] min-[2600px]:right-[calc(50%-920px+100px)]"
        src={HeroImg}
        alt="hero"
      />
      <img
        className="max-w-[820px] max-h-[543.41px] min-[360px]:hidden min-[768px]:block min-[1400px]:hidden z-[30] absolute top-10 min-[768px]:top-148 left-1/2 -translate-x-1/2"
        src={HeroImg768}
        alt="hero"
      />
      <img
        className="max-w-[399px] max-h-[264.42px] min-[360px]:block min-[768px]:hidden z-[30] absolute -bottom-8 left-1/2 -translate-x-1/2"
        src={HeroImg360}
        alt="hero"
      />
    </div>
  );
};
