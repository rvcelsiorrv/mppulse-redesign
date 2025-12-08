import React, { useState, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export const QuestionCard = ({
  number,
  question,
  answer,
  isOpen,
  onToggle,
  isAdmin,
  questionIndex,
  onQuestionChange
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [isContentVisible, setIsContentVisible] = useState(false);

  // Редактор для вопроса
  const questionEditor = useEditor({
    extensions: [StarterKit],
    content: question,
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      onQuestionChange(questionIndex, 'question', editor.getHTML());
    }
  });

  // Редактор для ответа
  const answerEditor = useEditor({
    extensions: [StarterKit],
    content: answer,
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      onQuestionChange(questionIndex, 'answer', editor.getHTML());
    }
  });

  useEffect(() => {
    if (isOpen) {
      setIsAnimating(true);
      setIsContentVisible(true);
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    } else {
      setIsAnimating(true);
      setIsContentVisible(false);
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    }
  }, [isOpen]);

  return (
    <div
      className={`bg-white min-[1600px]:rounded-[25.71px] rounded-[18.94px] w-full min-[1600px]:px-[28px] min-[768px]:px-[21px] px-[18px] min-[1400px]:py-[30px] min-[768px]:pt-[21px] pt-[19px] ${
        isOpen ? "min-[768px]:pb-[13px]" : "pb-[21px]"
      } shadow-sm transition-all duration-300 ${
        isAnimating ? "scale-[1.02] shadow-lg" : "scale-100"
      }`}
    >
      <div
        className="flex max-[768px]:items-start items-center justify-between cursor-pointer max-md:gap-5"
        onClick={onToggle}
      >
        <div className="flex min-[768px]:items-center items-start min-[1600px]:gap-3 gap-[9px] min-[1600px]:pl-[18px] min-[768px]:pl-[12px] pl-[6px] pt-[2px] min-[1600px]:text-[27.79px] min-[768px]:text-[20.47px] text-[18px] leading-[130%] max-md:leading-[105%] max-md:tracking-[-0.6px] font-bold text-black">
          <h3>{number}.</h3>
          {/* Вопрос с редактированием */}
          {isAdmin ? (
            <div className="flex-1">
              <EditorContent editor={questionEditor} />
            </div>
          ) : (
            <h3 dangerouslySetInnerHTML={{ __html: question }} />
          )}
        </div>
        <button
          className={`max-[768px]:mt-[4px] min-[1600px]:size-[50.62px] min-[768px]:size-[37.29px] size-[34px] rounded-full flex items-center justify-center flex-shrink-0 bg-[linear-gradient(52.52deg,#4C3AFF_-35.56%,#49BCFF_138.84%)] transition-all duration-300 hover:scale-110 hover:shadow-lg ${
            isAnimating ? "scale-105" : "scale-100"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
        >
          <svg
            className={`min-[1600px]:size-7 size-5 text-white transition-all duration-500 ease-in-out ${
              isOpen ? "rotate-180 scale-110" : "rotate-0 scale-100"
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
      </div>

      <div
        className={`overflow-hidden transition-all duration-500 ease-in-out ${
          isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div
          className={`min-[1600px]:px-[46px] min-[768px]:pl-[20px] pl-[10px] pr-[7px] min-[1600px]:mt-7 min-[768px]:mt-[22px] mt-[19px] min-[1600px]:pt-10 min-[768px]:pt-[28px] pt-[20px] min-[1600px]:pb-[14px] min-[768px]:pb-0 pb-[44px] border-t border-gray-100 transition-all duration-500 max-h-[170px] overflow-y-auto ${
            isContentVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2"
          }`}
        >
          {/* Ответ с редактированием */}
          {isAdmin ? (
            <div className="min-[1600px]:text-[19.71px] min-[768px]:text-[14.52px] text-[14px] text-black opacity-60 leading-[145%] tracking-[0.2px]">
              <EditorContent editor={answerEditor} />
            </div>
          ) : (
            <p 
              className="min-[1600px]:text-[19.71px] min-[768px]:text-[14.52px] text-[14px] text-black opacity-60 leading-[145%] tracking-[0.2px]"
              dangerouslySetInnerHTML={{ __html: answer }}
            />
          )}
        </div>
      </div>
    </div>
  );
};