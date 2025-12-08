import React, { useEffect, useState, useCallback } from "react";
import LOGO from "../assets/logo.svg";
import TG_LOGO from "../assets/Telegram_logo.svg";
import MAIL from "../assets/mail.svg";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { useContent } from "../context/ContentContext";

// ---- debounce ----
function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export const Footer = ({ isAdmin }) => {
  const { content, updateField, loading } = useContent();
  const [localFooter, setLocalFooter] = useState(null);

  // ---- инициализация локального состояния ----
  useEffect(() => {
    if (content?.footer && !localFooter) {
      setLocalFooter(content.footer);
    }
  }, [content?.footer]);

  // ---- debounced update ----
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 600),
    [updateField]
  );

  // ---- безопасный контент ----
  const getSafeContent = (html, fallback = "") => {
    if (!html || html === "<p></p>" || html === "<p><br></p>") return fallback;
    return html;
  };

  // ---- обновление локального состояния ----
  const handleFooterChange = (path, value) => {
    setLocalFooter((prev) => {
      if (!prev) return prev;
      const newFooter = structuredClone(prev);
      const keys = path.split(".");
      let current = newFooter;
      keys.slice(0, -1).forEach((k) => {
        if (!current[k]) current[k] = {};
        current = current[k];
      });
      current[keys[keys.length - 1]] = value;
      return newFooter;
    });
    debouncedUpdateField(`footer.${path}`, value);
  };

  // ---- редакторы ----
  const companyEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: getSafeContent(localFooter?.company?.name, ""),
    editable: isAdmin,
    onUpdate: ({ editor }) => handleFooterChange("company.name", editor.getHTML()),
  });

  const supportTitleEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: getSafeContent(localFooter?.support?.title, "Поддержка"),
    editable: isAdmin,
    onUpdate: ({ editor }) => handleFooterChange("support.title", editor.getHTML()),
  });

  const telegramEditor = useEditor({
    extensions: [StarterKit],
    content: getSafeContent(localFooter?.support?.telegram?.text, "@mppulse_support"),
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      handleFooterChange("support.telegram.text", editor.getHTML()),
  });

  const emailEditor = useEditor({
    extensions: [StarterKit],
    content: getSafeContent(localFooter?.support?.email?.text, "mppulse_support@mail.ru"),
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      handleFooterChange("support.email.text", editor.getHTML()),
  });

  const privacyPolicyEditor = useEditor({
    extensions: [StarterKit],
    content: getSafeContent(localFooter?.legal?.privacyPolicy, ""),
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      handleFooterChange("legal.privacyPolicy", editor.getHTML()),
  });

  const personalDataEditor = useEditor({
    extensions: [StarterKit],
    content: getSafeContent(localFooter?.legal?.personalData, ""),
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      handleFooterChange("legal.personalData", editor.getHTML()),
  });

  const disclaimerEditor = useEditor({
    extensions: [StarterKit],
    content: getSafeContent(localFooter?.legal?.disclaimer, ""),
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      handleFooterChange("legal.disclaimer", editor.getHTML()),
  });

  // ---- обновляем редакторы при изменении контента ----
  useEffect(() => {
    if (!localFooter) return;
    const updateIfChanged = (editor, newHTML) => {
      if (!editor) return;
      const current = editor.getHTML().trim();
      const target = newHTML?.trim() ?? "";
      if (current !== target) editor.commands.setContent(target);
    };

    updateIfChanged(companyEditor, localFooter.company?.name);
    updateIfChanged(supportTitleEditor, localFooter.support?.title);
    updateIfChanged(telegramEditor, localFooter.support?.telegram?.text);
    updateIfChanged(emailEditor, localFooter.support?.email?.text);
    updateIfChanged(privacyPolicyEditor, localFooter.legal?.privacyPolicy);
    updateIfChanged(personalDataEditor, localFooter.legal?.personalData);
    updateIfChanged(disclaimerEditor, localFooter.legal?.disclaimer);
  }, [localFooter]);

  // ---- разметка ----
  return (
    <footer
      className="mt-[-182px] min-[768px]:mt-[-64px] min-[1600px]:mt-[0px] bg-white z-[30] min-h-[50px] flex flex-col md:flex-row py-8 justify-between w-full
                 pl-5 min-[768px]:pl-[30px] pr-[30px] 2xl:pl-[360px] 2xl:pr-[327px] gap-5 min-[768px]:gap-6 md:gap-0"
    >
      {/* Левая часть */}
      <div className="flex pt-1 flex-col justify-between pr-0 min-[768px]:pr-12 min-[1600px]:pr-16 order-1">
        <img src={LOGO} className="w-[155px] md:min-w-[174px]" />
        <p className="text-[12px] text-[#5C6D86] font-medium hidden md:block tracking-[-0.3px]">
          {isAdmin ? (
            <EditorContent editor={companyEditor} />
          ) : (
            <div
              dangerouslySetInnerHTML={{
                __html: localFooter?.company?.name || "",
              }}
            />
          )}
        </p>
      </div>

      {/* Центр */}
      <div className="flex flex-col justify-between md:text-[14px] lg:text-[16px] tracking-tight pr-0 min-[768px]:pr-1 min-[1024px]:pr-2 order-2 md:order-3 gap-2 min-[768px]:gap-4 md:gap-0">
        <p className="text-[#000000] font-semibold leading-5 max-[768px]:text-[14px]">
          {isAdmin ? (
            <EditorContent editor={supportTitleEditor} />
          ) : (
            <div
              dangerouslySetInnerHTML={{
                __html: localFooter?.support?.title || "",
              }}
            />
          )}
        </p>

        <div className="text-[#35ACE1] font-semibold flex flex-col gap-[6px] min-[768px]:gap-2">
          {/* Telegram */}
          <div className="flex gap-2 max-[768px]:text-[14px]">
            <img
              src={TG_LOGO}
              className="w-[20px] min-[768px]:w-[23px] h-[20px] min-[768px]:h-[23px]"
            />
            <p className="max-[768px]:tracking-[0px]">
              {isAdmin ? (
                <EditorContent editor={telegramEditor} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{
                    __html: localFooter?.support?.telegram?.text || "",
                  }}
                />
              )}
            </p>
          </div>

          {/* Email */}
          <div className="flex gap-2 items-center max-[768px]:text-[14px]">
            <img
              src={MAIL}
              className="w-[20px] min-[768px]:w-[23px] h-[14px] min-[768px]:h-[15px]"
            />
            <p className="max-[768px]:tracking-[0px] underline">
              {isAdmin ? (
                <EditorContent editor={emailEditor} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{
                    __html: localFooter?.support?.email?.text || "",
                  }}
                />
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Правая часть */}
      <div className="flex flex-1 flex-col justify-between gap-4 md:gap-3 lg:gap-5.5 pr-0 md:pr-6 order-3 md:order-2">
        <div className="text-[12px] md:text-[12px] lg:text-[14px] text-[#5C6D86] font-medium underline leading-5 tracking-tight">
          {isAdmin ? (
            <div className="flex flex-col gap-1 [&_.tiptap]:outline-none [&_.tiptap]:p-0">
              <EditorContent editor={privacyPolicyEditor} />
              <EditorContent editor={personalDataEditor} />
            </div>
          ) : (
            <>
              <div
                dangerouslySetInnerHTML={{
                  __html: localFooter?.legal?.privacyPolicy || "",
                }}
              />
              <div
                dangerouslySetInnerHTML={{
                  __html: localFooter?.legal?.personalData || "",
                }}
              />
            </>
          )}
        </div>

        <div className="text-[12px] md:text-[10px] lg:text-[12px] text-[#5C6D86] font-medium opacity-50 lg:w-[397px] tracking-tight">
          {isAdmin ? (
            <EditorContent editor={disclaimerEditor} />
          ) : (
            <div
              dangerouslySetInnerHTML={{
                __html: localFooter?.legal?.disclaimer || "",
              }}
            />
          )}
        </div>
      </div>

      {/* Mobile company text */}
      <p className="text-[12px] text-[#5C6D86] font-medium md:hidden order-4 tracking-[-0.3px]">
        {isAdmin ? (
          <EditorContent editor={companyEditor} />
        ) : (
          <div
            dangerouslySetInnerHTML={{
              __html: localFooter?.company?.name || "",
            }}
          />
        )}
      </p>
    </footer>
  );
};
