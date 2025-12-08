import { Link, useNavigate } from "react-router-dom";
import LOGO from "../assets/logo.svg";
import LOGO_SM from "../assets/logoSmall.svg";
import { Drawer } from "antd";
import { useState, useEffect, useRef, useCallback } from "react";
import TG_LOGO from "../assets/Telegram_logo.svg";
import MAIL from "../assets/mail.svg";
import { useViewport } from "../hooks/use-viewport";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useContent } from "../context/ContentContext";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";

function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

const Header = ({ isAdmin }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [_, width] = useViewport();
  const navigate = useNavigate();

  const { content, updateField, loading } = useContent();

  // Локальное состояние для навигации
  const [localNavigation, setLocalNavigation] = useState([]);
  const [localDrawer, setLocalDrawer] = useState({});
  const [localButtonText, setLocalButtonText] = useState("");

  useEffect(() => {
    const body = document.body;
    if (isOpen) {
      const scrollY = window.scrollY;
      body.style.position = "fixed";
      body.style.top = `-${scrollY}px`;
      body.style.left = "0";
      body.style.right = "0";
      body.style.overflow = "hidden";
    } else {
      const scrollY = body.style.top;
      body.style.position = "";
      body.style.top = "";
      body.style.left = "";
      body.style.right = "";
      body.style.overflow = "";
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || "0") * -1);
      }
    }
  }, [isOpen]);

  // Инициализация локального состояния при загрузке контента
  useEffect(() => {
    if (content?.header) {
      if (content.header.navigation && localNavigation.length === 0) {
        setLocalNavigation(content.header.navigation);
      }
      if (content.header.drawer && Object.keys(localDrawer).length === 0) {
        setLocalDrawer(content.header.drawer);
      }
      if (content.header.buttonText && !localButtonText) {
        setLocalButtonText(content.header.buttonText);
      }
    }
  }, [content?.header]);

  // Debounced функция для обновления контекста
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 500),
    [updateField]
  );

  // ---- Обработчики изменений ----
  const handleNavigationChange = (index, field, value) => {
    setLocalNavigation((prev) => {
      const newNavigation = [...prev];
      if (!newNavigation[index]) {
        newNavigation[index] = { label: "", path: "" };
      }
      newNavigation[index] = {
        ...newNavigation[index],
        [field]: value,
      };
      return newNavigation;
    });

    debouncedUpdateField(`header.navigation[${index}].${field}`, value);
  };

  const handleDrawerChange = (field, value) => {
    setLocalDrawer((prev) => ({
      ...prev,
      [field]: value,
    }));

    debouncedUpdateField(`header.drawer.${field}`, value);
  };

  const handleButtonTextChange = (value) => {
    setLocalButtonText(value);
    debouncedUpdateField("header.buttonText", value);
  };

  // ---- Редакторы для навигации ----
  const navEditors = [0, 1, 2, 3].map((index) =>
    useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localNavigation[index]?.label || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleNavigationChange(index, "label", editor.getHTML());
      },
    })
  );

  // ---- Редактор для кнопки ----
  const buttonEditor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      Color.configure({ types: ["textStyle"] }),
    ],
    content: localButtonText || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      handleButtonTextChange(editor.getHTML());
    },
  });

  // ---- Редакторы для drawer ----
  const drawerEditors = {
    supportTitle: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.supportTitle || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("supportTitle", editor.getHTML());
      },
    }),
    telegram: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.telegram || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("telegram", editor.getHTML());
      },
    }),
    email: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.email || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("email", editor.getHTML());
      },
    }),
    privacyPolicy: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.privacyPolicy || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("privacyPolicy", editor.getHTML());
      },
    }),
    personalData: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.personalData || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("personalData", editor.getHTML());
      },
    }),
    disclaimer: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.disclaimer || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("disclaimer", editor.getHTML());
      },
    }),
    company: useEditor({
      extensions: [
        StarterKit,
        TextStyle,
        Color.configure({ types: ["textStyle"] }),
      ],
      content: localDrawer.company || "",
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        handleDrawerChange("company", editor.getHTML());
      },
    }),
  };

  // Обновляем редакторы при изменении контента
  useEffect(() => {
    if (!content?.header) return;

    // Обновляем навигацию
    navEditors.forEach((editor, index) => {
      const navItem = localNavigation[index] || {};
      if (navItem.label !== editor.getHTML()) {
        editor.commands.setContent(navItem.label || "");
      }
    });

    // Обновляем кнопку
    if (localButtonText !== buttonEditor.getHTML()) {
      buttonEditor.commands.setContent(localButtonText || "");
    }

    // Обновляем drawer редакторы
    Object.keys(drawerEditors).forEach((key) => {
      const editor = drawerEditors[key];
      const value = localDrawer[key] || "";
      if (value !== editor.getHTML()) {
        editor.commands.setContent(value);
      }
    });
  }, [localNavigation, localButtonText, localDrawer, content?.header]);

  // Функция для безопасного получения данных
  const getSafeContent = (content, defaultValue = "") => {
    if (!content) return defaultValue;
    if (
      content === "<p></p>" ||
      content === "<p><br></p>" ||
      content.trim() === ""
    )
      return defaultValue;
    return content;
  };

  const getNavData = (index) => {
    if (!localNavigation[index]) {
      return { label: "", path: "" };
    }
    return localNavigation[index];
  };

  const getDrawerData = (field, defaultValue = "") => {
    return getSafeContent(localDrawer[field], defaultValue);
  };

  const editorClassName = isAdmin
    ? "border border-dashed border-transparent hover:border-blue-300 rounded px-1 -mx-1 transition-colors"
    : "";

  const navItems = [
    { label: getNavData(0).label, path: "#func", editor: navEditors[0] },
    { label: getNavData(1).label, path: "#howItWork", editor: navEditors[1] },
    { label: getNavData(2).label, path: "#tarif", editor: navEditors[2] },
    { label: getNavData(3).label, path: "#faq", editor: navEditors[3] },
  ];

  if (loading) return;

  return (
    <header className="pt-[20px] min-[768px]:pb-[43px] min-[1600px]:py-[38px] flex items-center w-full justify-between gap-[56px] pb-[20px]">
      <div className="flex items-center gap-[56px]">
        <Link to="/">
          <img src={width < 768 ? LOGO_SM : LOGO} alt="Logo" />
        </Link>

        <nav className="hidden lg:block">
          <ul className="flex items-center w-[388px] justify-between text-[16px] font-medium">
            {navItems.map((item, index) => (
              <li key={item.path}>
                {isAdmin ? (
                  <div className={editorClassName}>
                    <EditorContent editor={item.editor} />
                  </div>
                ) : (
                  <a
                    href={item.path}
                    className="font-medium relative pb-1 text-[#5C6D86] text-sm hover:text-[#4C3AFF] transition-colors underline"
                    dangerouslySetInnerHTML={{
                      __html: getSafeContent(
                        item.label,
                        `Nav Item ${index + 1}`
                      ),
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="flex items-center min-[1600px]:gap-4 min-[768px]:gap-[29px]">
        <div
          onClick={() => navigate("/admin")}
          className="gradient-border cursor-pointer hover:scale-105 transition-all duration-300 hidden min-[768px]:flex relative min-[1600px]:w-[218px] min-[1600px]:h-[55px] min-[768px]:w-[198px] min-[768px]:h-[50px]"
        >
          <div className="inner w-full h-full rounded-[12px] bg-white flex items-center justify-center gap-2">
            <p className="cursor-pointer min-[1600px]:text-[12px] text-[10.91px] font-bold uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF]">
              Попробовать бесплатно
            </p>
          </div>
        </div>
        <div
          onClick={() => navigate("/admin")}
          className="gradient-border cursor-pointer hover:scale-105 transition-all duration-300 hidden min-[768px]:flex relative min-[1600px]:w-[120px] min-[1600px]:h-[55px] min-[768px]:w-[120px] min-[768px]:h-[50px]"
        >
          <div className="inner w-full h-full rounded-[12px] bg-white flex items-center justify-center gap-2">
            <span className="cursor-pointer min-[1600px]:text-[12px] text-[10.91px] font-bold uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF]">
              Войти
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="lg:hidden flex flex-col justify-between w-[30px] h-[22px] pb-[1px] max-md:py-[3px] max-md:pl-[6px] max-md:pr-0"
        >
          <span className="block h-0.5 w-full bg-black rounded"></span>
          <span className="block h-0.5 w-full bg-black rounded"></span>
          <span className="block h-0.5 w-full bg-black rounded"></span>
        </button>
      </div>

      <Drawer
        open={isOpen}
        width={width < 768 ? "100%" : 350}
        onClose={() => setIsOpen(false)}
        headerStyle={{ display: "none" }}
        bodyStyle={{ padding: 0 }}
      >
        <div className="max-md:bg-[#F7F7F7] pt-[30px] max-md:pt-[20px] px-[30px] max-md:px-[20px]">
          <div className="flex justify-between items-center border-b border-[#E7E7E7] pb-[24px] max-md:pb-[17px]">
            <img src={width < 768 ? LOGO_SM : LOGO} alt="Logo" />
            <button
              onClick={() => setIsOpen(false)}
              className="lg:hidden flex flex-col justify-between w-[30px] h-[22px] pb-[1px] max-md:p-[3px]"
            >
              <span className="block h-0.5 w-full bg-black rounded"></span>
              <span className="block h-0.5 w-full bg-black rounded"></span>
              <span className="block h-0.5 w-full bg-black rounded"></span>
            </button>
          </div>

          {navItems.map((item, index) => (
            <a
              key={index}
              href={item.path}
              onClick={() => setIsOpen(false)}
              // className={`block text-[21px] text-[#5C6D86] pt-[15px] pb-[19px] font-medium tracking-[-0.4px] ${
              //   index !== navItems.length - 1 ? "border-b border-[#E7E7E7]" : ""
              // }`}
              className={`block text-[21px] text-[#5C6D86] pt-[15px] pb-[19px] font-medium tracking-[-0.4px] border-b border-[#E7E7E7]`}
              style={{ color: "#5C6D86" }}
              dangerouslySetInnerHTML={{
                __html: getSafeContent(item.label, `Nav Item ${index + 1}`),
              }}
            />
          ))}
          <div
            onClick={() => navigate("/admin")}
            className={`block text-[21px] text-[#5C6D86] pt-[15px] pb-[19px] font-medium tracking-[-0.4px]`}
          >
            Войти
          </div>
        </div>

        <div className="px-[30px] max-md:px-[20px] pb-[30px] max-md:pb-[20px]">
          <div className="flex flex-col pt-[27px] gap-2">
            <span className={`text-black text-[14px] font-semibold`}>
              {isAdmin ? (
                <EditorContent editor={drawerEditors.supportTitle} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{
                    __html: getDrawerData("supportTitle", "Поддержка:"),
                  }}
                />
              )}
            </span>
            <div className="text-[#35ACE1] font-semibold flex flex-col gap-1">
              <div className="flex gap-2 items-center tracking-[-0.3px]">
                <img
                  src={TG_LOGO}
                  className="size-[20.24px] shrink-0"
                  alt="Telegram"
                />
                {isAdmin ? (
                  <EditorContent editor={drawerEditors.telegram} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{
                      __html: getDrawerData("telegram", "@mppulse_support"),
                    }}
                  />
                )}
              </div>
              <div className="flex gap-2 items-center tracking-[-0.12px] underline">
                <img src={MAIL} className="size-[19px] shrink-0" alt="Email" />
                {isAdmin ? (
                  <EditorContent editor={drawerEditors.email} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{
                      __html: getDrawerData("email", "mppulse_support@mail.ru"),
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col text-[#5C6D86] text-[12px] font-medium pt-[20px] underline tracking-tight">
            {isAdmin ? (
              <EditorContent editor={drawerEditors.privacyPolicy} />
            ) : (
              <span
                dangerouslySetInnerHTML={{
                  __html: getDrawerData(
                    "privacyPolicy",
                    "Политика конфиденциальности"
                  ),
                }}
              />
            )}
            {isAdmin ? (
              <EditorContent editor={drawerEditors.personalData} />
            ) : (
              <span
                dangerouslySetInnerHTML={{
                  __html: getDrawerData(
                    "personalData",
                    "Согласие на обработку персональных данных"
                  ),
                }}
              />
            )}
          </div>

          <p className="text-[#5C6D86] font-medium text-[12px] leading-[145%] tracking-[-0.39px] pt-[19px] opacity-50">
            {isAdmin ? (
              <EditorContent editor={drawerEditors.disclaimer} />
            ) : (
              <span
                dangerouslySetInnerHTML={{
                  __html: getDrawerData(
                    "disclaimer",
                    "Все цены указанные на сайте носят исключительно информативный характер и не являются публично офертой, определяемой ст. 437 ГК РФ"
                  ),
                }}
              />
            )}
          </p>

          <div className="text-[12px] text-[#5C6D86] pt-[20px] font-medium tracking-[-0.6px]">
            {isAdmin ? (
              <EditorContent editor={drawerEditors.company} />
            ) : (
              <span
                dangerouslySetInnerHTML={{
                  __html: getDrawerData(
                    "company",
                    "ИП Иванов И.И. ИНН 93939293"
                  ),
                }}
              />
            )}
          </div>
        </div>
      </Drawer>
    </header>
  );
};

export default Header;
