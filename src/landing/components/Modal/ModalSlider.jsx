import { useState, useEffect, useRef, useCallback } from "react";
import LEFT_ARROW from "../../assets/slideArrowL.svg";
import RIGHT_ARROW from "../../assets/slideArrowR.svg";
import SLIDE1 from "../../assets/slide1.png";
import SLIDE2 from "../../assets/slide2.png";
import SLIDE3 from "../../assets/slide3.png";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const images = {
  "slide1.png": SLIDE1,
  "slide2.png": SLIDE2,
  "slide3.png": SLIDE3,
};

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

// Добавляем функцию setNestedValue как в StepsAndRates
function setNestedValue(obj, path, value) {
  const keys = path.split(".");
  const newObj = JSON.parse(JSON.stringify(obj));

  let current = newObj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    const arrayMatch = key.match(/(\w+)\[(\d+)\]/);

    if (arrayMatch) {
      const arrayName = arrayMatch[1];
      const index = parseInt(arrayMatch[2]);

      if (!current[arrayName]) current[arrayName] = [];
      if (!current[arrayName][index]) current[arrayName][index] = {};
      current = current[arrayName][index];
    } else {
      if (!current[key]) current[key] = {};
      current = current[key];
    }
  }

  const lastKey = keys[keys.length - 1];
  const lastArrayMatch = lastKey.match(/(\w+)\[(\d+)\]/);

  if (lastArrayMatch) {
    const arrayName = lastArrayMatch[1];
    const index = parseInt(lastArrayMatch[2]);

    if (!current[arrayName]) current[arrayName] = [];
    current[arrayName][index] = value;
  } else {
    current[lastKey] = value;
  }

  return newObj;
}

const ModalSlider = ({ isAdmin }) => {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [content, setContent] = useState({});
  const [loading, setLoading] = useState(true);
  const loadCount = useRef(0);
  const saveEnabled = useRef(false);

  // Безопасное получение slides
  const slides = content?.modalSlider?.slides || [];

  const saveChanges = useRef(
    debounce((field, value) => {
      if (!isAdmin || !saveEnabled.current) {
        console.log("Save disabled - not admin or not enabled yet");
        return;
      }

      setContent((prevContent) => {
        if (!prevContent) return prevContent;

        // обновляем контент
        const updatedContent = setNestedValue(prevContent, field, value);

        console.log("💾 Saving to server:", field, value);

        // отправляем на сервер
        axios
          .post("https://app.mppulse.ru/api/landing/upload", updatedContent)
          .then((res) => {
            console.log("✅ Synced with server:", res.data);
            // Сохраняем в localStorage как резервную копию
            localStorage.setItem(
              "landing_content_backup",
              JSON.stringify(updatedContent)
            );
          })
          .catch((err) => {
            console.error("❌ Server sync error:", err);
            // При ошибке сохраняем только в localStorage
            localStorage.setItem(
              "landing_content_backup",
              JSON.stringify(updatedContent)
            );
          });

        return updatedContent;
      });
    }, 1000)
  ).current;

  // Загрузка данных с приоритетом на серверные данные
  useEffect(() => {
    const timestamp = new Date().getTime();

    // Сначала пробуем загрузить с сервера
    axios
      .get("https://app.mppulse.ru/api/landing/content")
      .then((res) => {
        if (res.data && Object.keys(res.data).length > 0) {
          console.log("✅ Loaded from server");
          setContent(res.data);
        } else {
          // Если сервер вернул пустые данные, загружаем из JSON
          return axios.get(
            `/api/static/landing_content/content_data.json?t=${timestamp}`
          );
        }
      })
      .then((res) => {
        if (res && res.data) {
          console.log("✅ Loaded from JSON");
          setContent(res.data);
        }
      })
      .catch((err) => {
        console.error("❌ Error loading from server, trying JSON:", err);
        // При ошибке загружаем из JSON
        return axios.get(
          `/api/static/landing_content/content_data.json?t=${timestamp}`
        );
      })
      .then((res) => {
        if (res && res.data) {
          console.log("✅ Loaded from JSON fallback");
          setContent(res.data);
        }
      })
      .catch((err) => {
        console.error("❌ Error loading content:", err);
        // Пробуем загрузить из localStorage как последний резерв
        const backup = localStorage.getItem("landing_content_backup");
        if (backup) {
          try {
            console.log("✅ Loaded from localStorage backup");
            setContent(JSON.parse(backup));
          } catch (e) {
            console.error("❌ Error parsing localStorage backup:", e);
            setContent({});
          }
        } else {
          setContent({});
        }
      })
      .finally(() => {
        setLoading(false);
        // Включаем сохранение через 2 секунды после загрузки
        setTimeout(() => {
          saveEnabled.current = true;
          console.log("💾 Save enabled");
        }, 2000);
      });
  }, []);

  // Функции навигации с useCallback
  const handleNext = useCallback(() => {
    if (isAnimating || slides.length === 0) return;
    setIsAnimating(true);
    setCurrent((prev) => (prev + 1) % slides.length);
    setTimeout(() => setIsAnimating(false), 400);
  }, [isAnimating, slides.length]);

  const handlePrev = useCallback(() => {
    if (isAnimating || slides.length === 0) return;
    setIsAnimating(true);
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
    setTimeout(() => setIsAnimating(false), 400);
  }, [isAnimating, slides.length]);

  // Навигация по клавишам ← и →
  useEffect(() => {
    const handleKey = (e) => {
      if (isAdmin) return; // Отключаем клавиши для админа
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleNext, handlePrev, isAdmin]);

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 767);
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  const simplifyHtml = (html) => {
    if (!html) return "";
    const trimmed = html.trim();
    const onlyParagraphRegex = /^<p>(.*?)<\/p>$/i;
    const match = trimmed.match(onlyParagraphRegex);

    if (match) {
      const inner = match[1].trim();
      if (!/<[a-z][\s\S]*>/i.test(inner)) {
        return inner;
      }
    }
    return trimmed;
  };

  // Создаем редакторы для каждого слайда с безопасными значениями по умолчанию
  const slide1TitleEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.slides?.[0]?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newTitle = simplifyHtml(editor.getHTML());
      saveChanges(`modalSlider.slides[0].title`, newTitle);
    },
  });

  const slide1DescriptionEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.slides?.[0]?.description || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newDescription = simplifyHtml(editor.getHTML());
      saveChanges(`modalSlider.slides[0].description`, newDescription);
    },
  });

  const slide2TitleEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.slides?.[1]?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newTitle = simplifyHtml(editor.getHTML());
      saveChanges(`modalSlider.slides[1].title`, newTitle);
    },
  });

  const slide2DescriptionEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.slides?.[1]?.description || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newDescription = simplifyHtml(editor.getHTML());
      saveChanges(`modalSlider.slides[1].description`, newDescription);
    },
  });

  const slide3TitleEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.slides?.[2]?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newTitle = simplifyHtml(editor.getHTML());
      saveChanges(`modalSlider.slides[2].title`, newTitle);
    },
  });

  const slide3DescriptionEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.slides?.[2]?.description || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newDescription = simplifyHtml(editor.getHTML());
      saveChanges(`modalSlider.slides[2].description`, newDescription);
    },
  });

  // Редактор для кнопки
  const buttonMainEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.button?.mainText || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newText = simplifyHtml(editor.getHTML());
      saveChanges("modalSlider.button.mainText", newText);
    },
  });

  const buttonSubEditor = useEditor({
    extensions: [StarterKit],
    content: content?.modalSlider?.button?.subText || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      const newText = simplifyHtml(editor.getHTML());
      saveChanges("modalSlider.button.subText", newText);
    },
  });

  const initialized = useRef(false);

  useEffect(() => {
    if (content && Object.keys(content).length > 0 && !initialized.current) {
      // Обновляем редакторы только если контент изменился
      setTimeout(() => {
        slide1TitleEditor?.commands.setContent(
          content.modalSlider?.slides?.[0]?.title || ""
        );
        slide1DescriptionEditor?.commands.setContent(
          content.modalSlider?.slides?.[0]?.description || ""
        );
        slide2TitleEditor?.commands.setContent(
          content.modalSlider?.slides?.[1]?.title || ""
        );
        slide2DescriptionEditor?.commands.setContent(
          content.modalSlider?.slides?.[1]?.description || ""
        );
        slide3TitleEditor?.commands.setContent(
          content.modalSlider?.slides?.[2]?.title || ""
        );
        slide3DescriptionEditor?.commands.setContent(
          content.modalSlider?.slides?.[2]?.description || ""
        );
        buttonMainEditor?.commands.setContent(
          content.modalSlider?.button?.mainText || ""
        );
        buttonSubEditor?.commands.setContent(
          content.modalSlider?.button?.subText || ""
        );

        initialized.current = true;
      }, 500);
    }
  }, [content]);

  const slideEditors = [
    { title: slide1TitleEditor, description: slide1DescriptionEditor },
    { title: slide2TitleEditor, description: slide2DescriptionEditor },
    { title: slide3TitleEditor, description: slide3DescriptionEditor },
  ];

  const editorClassName = isAdmin
    ? "border border-dashed border-transparent hover:border-blue-300 rounded px-1 -mx-1 transition-colors min-h-[20px] block"
    : "";

  // Показываем загрузку если данные еще не загружены
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[556px]">
        Загрузка...
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center text-center pb-[75px] max-xl:pb-[68px] max-md:pb-[125px] max-md:px-[20px] relative`}
    >
      <div className="relative w-full max-w-[1300px] max-md:max-w-[350px] max-md:w-[306px] overflow-x-hidden flex justify-center items-center min-h-[556px] max-xl:min-h-[376px] max-md:min-h-[182px] max-xl:items-start">
        {/* Слайдер контейнер */}
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{
            transform: `translateX(-${current * 100}%)`,
            width: `${slides?.length * 100}%`,
          }}
        >
          {slides?.map((slide, index) => (
            <div
              key={index}
              className="w-full flex-shrink-0 flex flex-col items-center justify-center gap-[45px] max-[1900px]:gap-[30px] max-[1900px]:justify-start max-md:gap-[22px]"
            >
              <div className="flex flex-col gap-[18px] max-xl:gap-[7px] max-md:max-w-[282px] max-md:pt-[11px] max-md:gap-[11px]">
                <h2 className="min-[1600px]:text-[47px] min-[768px]:text-[30px] text-[25px] font-bold text-black leading-[114.9%] tracking-[-1.4px] max-[1900px]:tracking-[-0.85px]">
                  {isAdmin && slideEditors[index]?.title ? (
                    <EditorContent editor={slideEditors[index].title} />
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: slide.title }} />
                  )}
                </h2>
                <p className=" text-[18px] max-2xl:text-[14px] text-black tracking-[-0.3px] max-[1900px]:tracking-[-0.3px] leading-[135%]">
                  {isAdmin && slideEditors[index]?.description ? (
                    <EditorContent editor={slideEditors[index].description} />
                  ) : (
                    <div
                      dangerouslySetInnerHTML={{ __html: slide.description }}
                    />
                  )}
                </p>
              </div>
              <div className="max-[768px]:mt-[-3px] relative w-full flex justify-center -mx-[45px]">
                <img
                  src={images[slide.image]}
                  className="w-[1292px] max-w-none max-[1900px]:w-[874px] max-md:w-[424px]"
                />
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={handlePrev}
          className={`absolute left-[100px] bottom-[40%] transition z-1 max-[1900px]:size-[42px] max-md:size-[31px] max-[1900px]:left-[31px] max-[1900px]:bottom-[42%] ${
            current === 2 ? "max-md:bottom-[26%]" : "max-md:bottom-[32%]"
          } max-md:left-[8px]`}
        >
          <img src={LEFT_ARROW} alt="prev" />
        </button>
        <button
          onClick={handleNext}
          className={`absolute right-[100px] bottom-[40%] transition z-1 max-[1900px]:size-[42px] max-md:size-[31px] max-[1900px]:right-[31px] max-[1900px]:bottom-[42%] ${
            current === 2 ? "max-md:bottom-[26%]" : "max-md:bottom-[32%]"
          } max-md:right-[8px]`}
        >
          <img src={RIGHT_ARROW} alt="next" />
        </button>
      </div>
      {/* Индикаторы */}
      {isMobile && slides?.length > 0 && (
        <div className={`flex gap-[8px] mt-[10px]`}>
          {slides.map((_, index) => (
            <div
              key={index}
              onClick={() => setCurrent(index)}
              className={`w-[10px] h-[10px] rounded-full cursor-pointer transition-all ${
                current === index ? "bg-[#49BCFF]" : "bg-[#E2F0FC]"
              }`}
            ></div>
          ))}
        </div>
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
        className="flex gap-3 justify-center absolute bottom-[58px] max-[1900px]:bottom-[62px] max-md:bottom-[33px] left-1/2 -translate-x-1/2 bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] text-white font-semibold text-[16px] w-[405px] h-[105px] max-[1900px]:w-[274.99px] max-[1900px]:h-[71.49px] max-[1900px]:w-[272.86px] max-md:h-[70.78px] rounded-[12px] min-[768px]:rounded-[17.57px] items-center shadow-lg transition   bg-blue-500 transition-all duration-500 hover:opacity-95 hover:shadow-lg transform hover:scale-105"
      >
        {/* Градиентная тень снизу */}
        <div className="w-[calc(100%-90px)] left-1/2 -translate-x-1/2 absolute bottom-0 bg-[linear-gradient(270deg,_#49BCFF_0%,_#4C3AFF_100%)] blur-[1900px] rounded-[17.57px] translate-y-2 -z-10 h-4"></div>
        <svg
          viewBox="0 0 54 39"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="opacity-60 w-[35.8px] h-[25.41px] lg:w-[54px] lg:h-[39px]"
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
          <span className="text-white text-[19.67px] font-bold leading-[105%] uppercase max-[1900px]:text-[13.21px]">
            {isAdmin ? (
              <EditorContent editor={buttonMainEditor} />
            ) : (
              content?.modalSlider?.button?.mainText || "Попробовать бесплатно"
            )}
          </span>
          <span className="text-[14.54px] font-light tracking-[0px] leading-[105%] text-white opacity-60 max-[1900px]:text-[9.76px]">
            {isAdmin ? (
              <EditorContent editor={buttonSubEditor} />
            ) : (
              content?.modalSlider?.button?.subText || "Пробный период 3 дня"
            )}
          </span>
        </div>
      </button>
    </div>
  );
};

export default ModalSlider;
