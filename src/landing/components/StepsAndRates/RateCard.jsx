import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import checkmark from "../../assets/checkmark.svg";
import { useNavigate } from "react-router-dom";

export const RateCard = ({
  title,
  description,
  data = [],
  price,
  halfYearPrice,
  discount,
  selectedPeriod,
  isAdmin,
  tariffIndex,
  onTitleChange,
  onDescriptionChange,
  onPriceChange,
  onFeatureChange,
  basePeriod,
  onBasePeriodChange,
  onHalfYearPriceChange,
}) => {
  const navigate = useNavigate();
  // Редакторы
  const titleEditor = useEditor({
    extensions: [StarterKit],
    content: title,
    editable: isAdmin,
    onUpdate: ({ editor }) => onTitleChange(tariffIndex, editor.getHTML()),
  });

  const descriptionEditor = useEditor({
    extensions: [StarterKit],
    content: description,
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      onDescriptionChange(tariffIndex, editor.getHTML()),
  });

  const periodEditor = useEditor({
    extensions: [StarterKit],
    content: basePeriod,
    editable: isAdmin,
    onUpdate: ({ editor }) => onBasePeriodChange(tariffIndex, editor.getHTML()),
  });

  // Обновление контента при изменении пропсов
  useEffect(() => {
    if (
      titleEditor &&
      !titleEditor.isFocused &&
      titleEditor.getHTML() !== title
    ) {
      titleEditor.commands.setContent(title);
    }
  }, [title, titleEditor]);

  useEffect(() => {
    if (
      descriptionEditor &&
      !descriptionEditor.isFocused &&
      descriptionEditor.getHTML() !== description
    ) {
      descriptionEditor.commands.setContent(description);
    }
  }, [description, descriptionEditor]);

  useEffect(() => {
    if (
      periodEditor &&
      !periodEditor.isFocused &&
      periodEditor.getHTML() !== basePeriod
    ) {
      periodEditor.commands.setContent(basePeriod);
    }
  }, [basePeriod, periodEditor]);

  return (
    <div className="relative flex flex-col items-center justify-center">
      {discount && (
        <div className="z-[3] rounded-[5.57px] absolute -top-3 min-[768px]:-top-2 min-[1400px]:-top-3 left-[39px] min-[768px]:left-[35px] min-[1400px]:left-[39px] w-[173.77px] min-[768px]:w-[185.51px] min-[1400px]:w-[207px] h-[21px] min-[768px]:h-[22.41px] min-[1400px]:h-[25px] bg-[linear-gradient(90deg,_#4C3AFF_-4.57%,_#49BCFF_93.01%)] flex items-center justify-center">
          <p className="text-[11.15px] min-[768px]:text-[11.91px] min-[1400px]:text-[13.29px] font-bold leading-[105%] text-white tracking-[-0.3px] uppercase">
            для маленьких кабинетов
          </p>
        </div>
      )}
      <div className="z-[2] shadow-xl min-[768px]:w-[340px] min-[1400px]:w-[380px] rounded-[25px] bg-white flex flex-col px-[32.74px] min-[768px]:px-[34px] min-[1400px]:px-[39px] py-[34px_34px] min-[768px]:py-[39px_39px] gap-6 min-[768px]:gap-[26px] min-[1400px]:gap-[32px]">
        <div className="flex flex-col gap-[13px]">
          {/* Заголовок тарифа с редактированием */}
          {isAdmin ? (
            <div className="text-[#1D1D1D] min-[768px]:text-[21.51px] text-[20.15px] min-[1600px]:text-[24px] font-bold leading-[110%] tracking-[-0.6px]">
              <EditorContent editor={titleEditor} />
            </div>
          ) : (
            <p
              className="text-[#1D1D1D] min-[768px]:text-[21.51px] text-[20.15px] min-[1600px]:text-[24px] font-bold leading-[110%] tracking-[-0.6px]"
              dangerouslySetInnerHTML={{ __html: title }}
            />
          )}

          {/* Описание тарифа с редактированием */}
          {isAdmin ? (
            <div className="text-black opacity-50 text-[12.59px] min-[768px]:text-[13.44px] min-[1600px]:text-[15px] leading-[135%] tracking-[-0.3px]">
              <EditorContent editor={descriptionEditor} />
            </div>
          ) : (
            <p
              className="text-black opacity-50 text-[12.59px] min-[768px]:text-[13.44px] min-[1600px]:text-[15px] leading-[135%] tracking-[-0.3px]"
              dangerouslySetInnerHTML={{ __html: description }}
            />
          )}
        </div>
        <div className="flex flex-col gap-4 min-[768px]:gap-[17px] min-[1400px]:gap-[19.5px]">
          {data.map((item, index) => (
            <FeatureItem
              key={index}
              item={item}
              isAdmin={isAdmin}
              tariffIndex={tariffIndex}
              featureIndex={index}
              onFeatureChange={onFeatureChange}
            />
          ))}
        </div>
        <div className="flex flex-col items-center justify-center mt-[22px] gap-[16px] min-[768px]:gap-[18px]">
          <p className="bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] bg-clip-text text-transparent text-[26.86px] min-[768px]:text-[28.68px] min-[1400px]:text-[32px] font-bold leading-[110%] tracking-[0.3px] text-center">
            {/* {Number(price).toLocaleString()} руб/мес */}
            {isAdmin ? (
              <>
                <input
                  type="text"
                  value={selectedPeriod === "3 месяца" ? halfYearPrice : price}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    if (selectedPeriod === "3 месяца") {
                      onHalfYearPriceChange(tariffIndex, val);
                    } else {
                      onPriceChange(tariffIndex, val);
                    }
                  }}
                  className="max-w-[80px] text-end me-2"
                  placeholder="Цена"
                />
                руб/меc
              </>
            ) : (
              <>
                {Number(
                  selectedPeriod === "3 месяца" ? halfYearPrice : price
                ).toLocaleString()}
                руб/мес
              </>
            )}
          </p>
          <div>
            <button
              onClick={(e) => {
                if (
                  isAdmin ||
                  (selectedPeriod === "3 месяца" && tariffIndex === 0)
                ) {
                  e.preventDefault();
                  e.stopPropagation();
                } else {
                  navigate("/admin");
                }
              }}
              className="relative cursor-pointer w-[245px] min-[768px]:w-[261.69px] min-[1400px]:w-[292px] h-[63.72px] min-[768px]:h-[68.03px] min-[1400px]:h-[75.91px] rounded-[12.65px] bg-gradient-to-r from-[#4C3AFF] to-[#49BCFF] flex items-center justify-center gap-2"
            >
              {/* Градиентная тень снизу */}
              <div className="w-[calc(100%-100px)] left-1/2 -translate-x-1/2 absolute bottom-0 bg-[linear-gradient(270deg,_#49BCFF_0%,_#4C3AFF_100%)] blur-xl rounded-[17.57px] translate-y-1 -z-10 h-4"></div>
              <p className="min-[768px]:text-[16.13px] min-[1400px]:text-[18px] font-bold text-white leading-[105%] uppercase">
                Попробовать за 1 руб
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
                  fill="#fff"
                />
                <path
                  d="M1.0912 12.1298C1.69386 12.1298 2.1824 11.6753 2.1824 11.1147C2.1824 10.5541 1.69386 10.0996 1.0912 10.0996C0.488548 10.0996 0 10.5541 0 11.1147C0 11.6753 0.488548 12.1298 1.0912 12.1298Z"
                  fill="#fff"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <div className="shadow-xl z-[1] absolute top-0 right-1/2 translate-x-1/2 w-[calc(100%-38px)] h-[calc(100%+15px)] rounded-[25px] bg-white opacity-50"></div>
    </div>
  );
};

// Компонент для редактирования фич тарифа
const FeatureItem = ({
  item,
  isAdmin,
  tariffIndex,
  featureIndex,
  onFeatureChange,
}) => {
  const titleEditor = useEditor({
    extensions: [StarterKit],
    content: item.title,
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      onFeatureChange(tariffIndex, featureIndex, "title", editor.getHTML()),
  });

  const descriptionEditor = useEditor({
    extensions: [StarterKit],
    content: item.description,
    editable: isAdmin,
    onUpdate: ({ editor }) =>
      onFeatureChange(
        tariffIndex,
        featureIndex,
        "description",
        editor.getHTML()
      ),
  });

  useEffect(() => {
    if (
      titleEditor &&
      !titleEditor.isFocused &&
      titleEditor.getHTML() !== item.title
    ) {
      titleEditor.commands.setContent(item.title);
    }
  }, [item.title, titleEditor]);

  useEffect(() => {
    if (
      descriptionEditor &&
      !descriptionEditor.isFocused &&
      descriptionEditor.getHTML() !== item.description
    ) {
      descriptionEditor.commands.setContent(item.description);
    }
  }, [item.description, descriptionEditor]);

  return (
    <div className="flex items-center gap-3">
      <div className="size-[28px] rounded-[5px] bg-[#E9F4FD] flex items-center justify-center">
        <img src={checkmark} alt="" />
      </div>
      <div>
        <p className="text-[11.75px] min-[768px]:text-[12.55px] min-[1400px]:text-[14px] font-bold leading-[135%] tracking-[-0.5px] text-[#1D1D1D]">
          {isAdmin ? (
            <EditorContent editor={titleEditor} />
          ) : (
            <p dangerouslySetInnerHTML={{ __html: item.title }} />
          )}
        </p>
        <p className="text-[11.75px] min-[768px]:text-[12.55px] min-[1400px]:text-[14px] leading-[135%] tracking-[-0.5px] text-[#1D1D1D]">
          {isAdmin ? (
            <EditorContent editor={descriptionEditor} />
          ) : (
            <p dangerouslySetInnerHTML={{ __html: item.description }} />
          )}
        </p>
      </div>
    </div>
  );
};
