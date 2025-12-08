import React from "react";
import { useViewport } from "../../hooks/use-viewport";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";

export const MonitoringCard = ({   
  title, 
  description, 
  data, 
  numb, 
  isAdmin,
  onTitleChange,
  onDescriptionChange,
  onDataChange,
  cardIndex,
  onDemoClick,
  button  }) => {
    
    const [height, width] = useViewport();
    const numEditor = useEditor({
      extensions: [StarterKit],
      content: numb,
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        if (onDescriptionChange) {
          onDescriptionChange(cardIndex, editor.getHTML());
        }
      }
    });

    // Редактор для заголовка
    const titleEditor = useEditor({
      extensions: [StarterKit],
      content: title,
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        if (onTitleChange) {
          onTitleChange(cardIndex, editor.getHTML());
        }
      }
    });

    // Редактор для описания
    const descriptionEditor = useEditor({
      extensions: [StarterKit],
      content: description,
      editable: isAdmin,
      onUpdate: ({ editor }) => {
        if (onDescriptionChange) {
          onDescriptionChange(cardIndex, editor.getHTML());
        }
      }
    });

  const dataEditor = useEditor({
    extensions: [StarterKit],
    content: Array.isArray(data) ? data.map(item => `<p style="margin-bottom: 12px; padding-left: 20px; position: relative;">• ${item}</p>`).join('') : '',
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      if (onDataChange) {
        const html = editor.getHTML();
        // Извлекаем текст из каждого параграфа и убираем стили
        const paragraphs = html.split('</p>').filter(item => item.includes('<p>'));
        const dataArray = paragraphs.map(p => {
          // Убираем теги <p>, стили и точку, получаем чистый текст
          return p
            .replace(/<p[^>]*>/, '') // Убираем открывающий тег <p> со стилями
            .replace('</p>', '')
            .replace(/^•\s*/, '') // Убираем точку в начале
            .trim();
        }).filter(item => item !== '');
        
        onDataChange(cardIndex, dataArray);
      }
    },
  });

    useEffect(() => {
      const timeout = setTimeout(() => {
        const editors = [
          { editor: numEditor, value: numb },
          { editor: titleEditor, value: title },
          { editor: descriptionEditor, value: description },
          { editor: dataEditor, value: data },
        ];
  
        editors.forEach(({ editor, value }) => {
          if (editor && value !== undefined && value !== null) {
            editor.commands.setContent(value);
          }
        });
  
        if (dataEditor && Array.isArray(data)) {
          const content = data
            .map(item => `<p style="margin-bottom: 12px; padding-left: 20px; position: relative;">• ${item}</p>`)
            .join('');
          dataEditor.commands.setContent(content);
        }
      }, 800);
  
      return () => clearTimeout(timeout);
    }, [numEditor, title, description]);

  // Динамическое значение maskImage в зависимости от размера экрана
  const maskImageValue =
    width < 768
      ? "radial-gradient(ellipse 30px 20px at 68px 0%, transparent 100%, black 100%)"
      : width < 1600
      ? "radial-gradient(ellipse 32px 24px at 70px 0%, transparent 100%, black 100%)"
      : "radial-gradient(ellipse 36px 26px at 79px 0%, transparent 100%, black 100%)";
  return (
    <div className="mt-[44px] relative flex flex-col items-center justify-center">
      <div className="bg-white rounded-full w-[50px] h-[50px] min-[768px]:w-[53px] min-[768px]:h-[53px] min-[1600px]:w-[60px] min-[1600px]:h-[60px] absolute top-[-38px] min-[768px]:top-[-38px] min-[1600px]:top-[-42px] left-[42px] min-[768px]:left-[44px] min-[1600px]:left-[48px] z-30 text-center">
        <h3 className="text-[20px] min-[768px]:text-[21.50px] min-[1600px]:text-[24px] pt-[22%] font-bold bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] bg-clip-text text-transparent">
           {isAdmin ? (
            <EditorContent editor={numEditor} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: numb }} />
            )}
        </h3>
      </div>
      <div
        className="min-h-[415px] z-20 shadow-xl rounded-[25px] bg-white flex flex-col min-[768px]:px-[38px] min-[1600px]:px-[44px] min-[768px]:py-[44px_36px] min-[1600px]:py-[44px_44px]"
        style={{
        maskImage: maskImageValue,
        maskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskImage: maskImageValue,
        WebkitMaskSize: "100% 100%",
        WebkitMaskRepeat: "no-repeat",
        }}
      >
        <div className="flex flex-col min-[768px]:gap-[9.95px] min-[1600px]:gap-[13px] min-[768px]:mb-[26.84px] min-[1600px]:mb-[30px]">
          <p className="text-[#1D1D1D] min-[768px]:text-[21.51px] min-[1600px]:text-[24px] font-bold leading-[110%] tracking-[-0.6px]">
            {/* {title} */}
            {isAdmin ? (
            <EditorContent editor={titleEditor} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: title }} />
            )}
          </p>
          <p className="text-black opacity-50 min-[768px]:text-[12.55px] min-[1600px]:text-[14px] leading-[135%] tracking-[-0.3px]">
            {isAdmin ? (
            <EditorContent editor={descriptionEditor} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: description }} />
            )}
            {/* {description} */}
          </p>
        </div>

        {/* Двухколоночный макет для средних экранов */}
        <div className="flex-1 min-[768px]:grid min-[768px]:grid-cols-2 min-[768px]:gap-x-[30px] min-[1600px]:hidden">
          {/* Левая колонка - 5 пунктов */}
          <div className="flex flex-col min-[768px]:gap-[17.46px]">
            {isAdmin ? (
              // Режим редактирования
              <div className="border border-gray-300 rounded p-3 bg-white">
                <EditorContent 
                  editor={dataEditor} 
                  className="min-h-[120px] editor-list"
                />
                <div className="text-xs text-gray-500 mt-2">
                  Каждый пункт с новой строки.
                </div>
              </div>
            ) : (
              // Режим просмотра
              data?.slice(0, 5).map((item, index) => (
                <div key={index} className="flex items-start gap-2 relative pl-1">
                  <div className="absolute top-2 -left-[10px] !size-[6px] rounded-full bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF]"></div>
                    <p className="min-[768px]:text-[13.44px] leading-[135%] text-[#1D1D1D]">
                      {item}
                    </p>
              </div>
              ))
            )}
          </div>

          {/* Правая колонка - 3 пункта + кнопка */}
          <div className="ml-8 flex flex-col min-[768px]:gap-[17.46px]">
            {data.slice(5, 8).map((item, index) => (
              <div key={index} className="flex items-start gap-2 relative pl-1">
                <div className="absolute top-2 -left-[10px] !size-[6px] rounded-full bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF]"></div>
                <p className="min-[768px]:text-[13.44px] leading-[135%] text-[#1D1D1D]">
                  {item}
                </p>
              </div>
            ))}
            {/* Кнопка в конце правой колонки */}
            <div className="flex items-start gap-2 relative pl-1 mt-[8px]">
              <button
                onClick={onDemoClick}
                className="cursor-pointer w-full min-[768px]:h-[62px] min-[1600px]:h-[70px] rounded-[18.81px] bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] flex items-center justify-center min-[768px]:gap-[7.51px] min-[1600px]:gap-2 p-[1.8px]"
              >
                <div className="w-full h-full rounded-[16px] bg-white flex items-center justify-center gap-2">
                  <p className="min-w-[142px] min-[768px]:text-[14.01px] min-[1600px]:text-[15.63px] font-bold bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] bg-clip-text text-transparent leading-[105%] uppercase">
                    Посмотреть демо
                  </p>
                  <svg
                    width="33"
                    height="23"
                    viewBox="0 0 33 23"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M4.58924 11.6479L10.3751 11.6987C11.1111 11.7494 11.7201 12.257 11.9231 13.0183C12.7352 15.8859 13.6995 22.7376 14.8922 22.7122C16.3894 22.6868 17.9374 9.38941 18.7749 9.38941C19.3585 9.38941 19.9676 17.4846 21.1095 17.4846C22.2515 17.4846 23.2158 12.0793 24.8399 12.0793C26.464 12.0793 32.123 11.5464 32.123 11.115C32.123 10.7344 27.809 9.92232 22.7083 9.71931C21.9977 9.69393 21.3887 9.18639 21.1857 8.45047C20.4497 5.86204 20.1198 0 18.5972 0C16.5417 0 15.3744 13.3736 14.9176 13.3736C14.3085 13.3736 13.5726 3.29898 11.5932 3.29898C9.94374 3.29898 9.81685 9.69393 7.50757 9.89694C2.15307 10.3537 2.10231 11.6479 4.58924 11.6479Z"
                      fill="#49BCFF"
                    />
                    <path
                      d="M1.0912 12.1298C1.69386 12.1298 2.1824 11.6753 2.1824 11.1147C2.1824 10.5541 1.69386 10.0996 1.0912 10.0996C0.488548 10.0996 0 10.5541 0 11.1147C0 11.6753 0.488548 12.1298 1.0912 12.1298Z"
                      fill="#49BCFF"
                    />
                  </svg>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Обычный макет для больших экранов */}
        <div className="hidden min-[1600px]:flex flex-col">
          <div className="flex-1 flex flex-col min-[1600px]:gap-[19.5px]">
            {data.map((item, index) => (
              <div key={index} className="flex items-start gap-2 relative pl-1">
                <div className="absolute top-2 -left-[10px] !size-[6px] rounded-full bg-[#4C3AFF]"></div>
                <p className="min-[1600px]:text-[15px] leading-[135%] text-[#1D1D1D]">
                  {item}
                </p>
              </div>
            ))}
          </div>
          <button
            onClick={onDemoClick}
            className="cursor-pointer min-[768px]:h-[62px] min-[1600px]:h-[70px] rounded-[18.81px] bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] flex items-center justify-center min-[768px]:gap-[7.51px] min-[1600px]:gap-2 p-[2px]"
          >
            <div className="w-full h-full rounded-[16px] bg-white flex items-center justify-center gap-2">
              <p className="min-w-[142px] min-[768px]:text-[14.01px] min-[1600px]:text-[15.63px] font-bold bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] bg-clip-text text-transparent leading-[105%] uppercase">
                Посмотреть демо
              </p>
              <svg
                width="33"
                height="23"
                viewBox="0 0 33 23"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4.58924 11.6479L10.3751 11.6987C11.1111 11.7494 11.7201 12.257 11.9231 13.0183C12.7352 15.8859 13.6995 22.7376 14.8922 22.7122C16.3894 22.6868 17.9374 9.38941 18.7749 9.38941C19.3585 9.38941 19.9676 17.4846 21.1095 17.4846C22.2515 17.4846 23.2158 12.0793 24.8399 12.0793C26.464 12.0793 32.123 11.5464 32.123 11.115C32.123 10.7344 27.809 9.92232 22.7083 9.71931C21.9977 9.69393 21.3887 9.18639 21.1857 8.45047C20.4497 5.86204 20.1198 0 18.5972 0C16.5417 0 15.3744 13.3736 14.9176 13.3736C14.3085 13.3736 13.5726 3.29898 11.5932 3.29898C9.94374 3.29898 9.81685 9.69393 7.50757 9.89694C2.15307 10.3537 2.10231 11.6479 4.58924 11.6479Z"
                  fill="#49BCFF"
                />
                <path
                  d="M1.0912 12.1298C1.69386 12.1298 2.1824 11.6753 2.1824 11.1147C2.1824 10.5541 1.69386 10.0996 1.0912 10.0996C0.488548 10.0996 0 10.5541 0 11.1147C0 11.6753 0.488548 12.1298 1.0912 12.1298Z"
                  fill="#49BCFF"
                />
              </svg>
            </div>
          </button>
        </div>
      </div>
      <div className="shadow-xl z-10 absolute top-0 right-1/2 translate-x-1/2 w-[calc(100%-38px)] h-[calc(100%-25px)] rounded-[25px] bg-white opacity-50 mt-[40px]"></div>
      {/* Большая тень под блоком */}
      <div className="absolute top-0 min-[768px]:top-20 min-[1400px]:top-0 left-1/2 -translate-x-1/2 w-[calc(100%+0px)] min-[768px]:w-[calc(100%+80px)] min-[1400px]:w-[calc(100%+80px)] h-[calc(100%-100px)] min-[1400px]:h-full bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] opacity-25 min-[1400px]:opacity-15 blur-3xl rounded-[60px]"></div>
    </div>
  );
};
