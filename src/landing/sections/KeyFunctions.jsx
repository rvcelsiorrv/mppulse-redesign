import React, { useState, useEffect, useRef, useCallback } from "react";
import { FuncCard } from "../components/KeyFunctions/FuncCard";
import { MonitoringCard } from "../components/KeyFunctions/MonitoringCard";
import { BigCard } from "../components/KeyFunctions/BigCard";
import Modal from "../components/Modal/Modal";
import ModalSlider from "../components/Modal/ModalSlider";
import ModalContent from "../components/Modal/ModalContent";
import { useStaggeredAnimation } from "../hooks/useIntersectionObserver";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import axios from "axios";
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

export const KeyFunctions = ({ isAdmin }) => {
  const [sectionRef, isSectionVisible, , cardStates] = useStaggeredAnimation({
    threshold: 0.1,
    rootMargin: "0px",
    triggerOnce: true,
    delay: 300,
    childCount: 3,
    staggerDelay: 200,
  });

  const [titleAnimation, setTitleAnimation] = useState({
    show: false,
    assemble: false,
    magnetic: false,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [modalVariant, setModalVariant] = useState(null);
  const { content, updateField, loading } = useContent();
  const [saveStatus, setSaveStatus] = useState("idle");

  // ---- Модалки ----
  const handleOpenSlider = () => {
    setModalType("slider");
    setIsModalOpen(true);
  };

  const handleOpenMonitoring = () => {
    setModalType("content");
    setModalVariant("monitoring");
    setIsModalOpen(true);
  };

  const handleOpenOptimization = () => {
    setModalType("content");
    setModalVariant("optimization");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalType(null);
    setModalVariant(null);
  };

  // ---- Анимация заголовка ----
  useEffect(() => {
    if (isSectionVisible) {
      const titleTimers = [
        setTimeout(() => setTitleAnimation((prev) => ({ ...prev, show: true })), 100),
        setTimeout(() => setTitleAnimation((prev) => ({ ...prev, assemble: true })), 300),
        setTimeout(() => setTitleAnimation((prev) => ({ ...prev, magnetic: true })), 700),
      ];
      return () => titleTimers.forEach((t) => clearTimeout(t));
    }
  }, [isSectionVisible]);

  // ---- Редактор заголовка ----
  const titleEditor = useEditor({
    extensions: [StarterKit, TextStyle, Color.configure({ types: ["textStyle"] })],
    content: content?.keyFunctions?.title || "",
    editable: isAdmin,
    onUpdate: ({ editor }) => {
      updateField("keyFunctions.title", editor.getHTML());
    },
  });

  // Обновляем редактор при изменении контента
  useEffect(() => {
    if (content?.keyFunctions?.title && titleEditor) {
      const currentContent = titleEditor.getHTML();
      if (currentContent !== content.keyFunctions.title) {
        titleEditor.commands.setContent(content.keyFunctions.title);
      }
    }
  }, [content?.keyFunctions?.title, titleEditor]);

  const [localCards, setLocalCards] = useState([]);
  
  // Инициализация локального состояния при загрузке контента
  useEffect(() => {
    if (content?.keyFunctions?.cards && localCards.length === 0) {
      setLocalCards(content.keyFunctions.cards);
    }
  }, [content?.keyFunctions?.cards]);

  // Debounced функция для обновления контекста
  const debouncedUpdateField = useCallback(
    debounce((path, value) => {
      updateField(path, value);
    }, 500),
    [updateField]
  );

  // ---- Обработчики карточек с локальным состоянием ----
  const handleCardChange = (cardIndex, field, value) => {
    // Обновляем локальное состояние сразу
    setLocalCards(prev => {
      const newCards = [...prev];
      if (!newCards[cardIndex]) {
        newCards[cardIndex] = { title: "", description: "", data: [], button: [] };
      }
      newCards[cardIndex] = {
        ...newCards[cardIndex],
        [field]: value
      };
      return newCards;
    });
    
    // Debounced обновление в контексте
    debouncedUpdateField(`keyFunctions.cards[${cardIndex}].${field}`, value);
  };

  // Функция для безопасного получения данных карточки
  const getCardData = (index) => {
    if (!localCards[index]) {
      return { title: "", description: "", data: [], button: [] };
    }
    return localCards[index];
  };

  // Специфичные обработчики
  const handleTitleChange = (cardIndex, newTitle) => {
    handleCardChange(cardIndex, 'title', newTitle);
  };

  const handleDescriptionChange = (cardIndex, newDescription) => {
    handleCardChange(cardIndex, 'description', newDescription);
  };

  const handleDataChange = (cardIndex, newData) => {
    handleCardChange(cardIndex, 'data', newData);
  };

  return (
    <div
      ref={sectionRef}
      className="bg-gray-200 keyfunc-section relative h-[2548px] min-[380px]:h-[2460px] min-[460px]:h-[2400px] min-[600px]:h-[2320px] min-[768px]:h-[2192px] min-[1400px]:h-[1700px] min-[1600px]:h-[1870px]"
    >  
      <div className="content-container px-[20px] min-[768px]:px-[4%] min-[1600px]:px-[18.7%]">
        <div className="max-[768px]:w-full min-[1400px]:max-[1600px]:w-[1300px] absolute top-[70px] min-[1600px]:-top-[161px] min-[1400px]:-top-[145px] min-[768px]:top-[264px] left-1/2 -translate-x-1/2">
          <BigCard isAdmin={isAdmin} />
        </div>
        <div className="pt-[724px] min-[768px]:pt-[970px] min-[1400px]:pt-[560px] min-[1600px]:pt-[624px]">
          <p
            id="func"
            className={`text-[24px] min-[5000px]:ms-[-270px] min-[4000px]:ms-[-100px] min-[4000px]:min-w-[600px] min-[3740px]:min-w-[520px] min-[768px]:text-[35px] min-[1600px]:text-[47.04px] font-bold leading-[115%] tracking-[-0.6px] min-[768px]:tracking-[-1.5px] mb-[55px] min-[768px]:mb-[76px] min-[1600px]:mb-[92px] text-center ${
              titleAnimation.show ? "opacity-100" : "opacity-0"
            } transition-all duration-1000 ease-out`}
          >
            {isAdmin ? (
              <EditorContent editor={titleEditor} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: content?.keyFunctions?.title || "Заголовок Key Functions" }} />
            )}
          </p>
          <div
            className={`min-[360px]:flex min-[768px]:hidden min-[1400px]:flex min-[1400px]:flex-row flex-col items-center min-[768px]:items-start justify-center gap-[57px] min-[768px]:gap-[30px] transition-all duration-1000 delay-900 ${
              isSectionVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div
              className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                cardStates[0]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <FuncCard
                numb={"01"}
                title={getCardData(0).title}
                description={getCardData(0).description}
                data={getCardData(0).data}
                button={getCardData(0).button}
                isAdmin={isAdmin}
                cardIndex={0}
                onTitleChange={handleTitleChange}
                onDescriptionChange={handleDescriptionChange}
                onDataChange={handleDataChange}
                onDemoClick={handleOpenSlider}
              />
            </div>
            <div
              className={`z-[999] transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                cardStates[1]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <FuncCard
                numb={"02"}
                title={getCardData(1).title}
                description={getCardData(1).description}
                data={getCardData(1).data}
                button={getCardData(1).button}
                isAdmin={isAdmin}
                cardIndex={1}
                onTitleChange={handleTitleChange}
                onDescriptionChange={handleDescriptionChange}
                onDataChange={handleDataChange}
                onDemoClick={handleOpenMonitoring}
              />
            </div>
            <div
              className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                cardStates[2]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <FuncCard
                numb={"03"}
                title={getCardData(2).title}
                description={getCardData(2).description}
                data={getCardData(2).data}
                button={getCardData(2).button}
                isAdmin={isAdmin}
                cardIndex={2}
                onTitleChange={handleTitleChange}
                onDescriptionChange={handleDescriptionChange}
                onDataChange={handleDataChange}
                onDemoClick={handleOpenOptimization}
              />
            </div>
          </div>
          <div
            className={`hidden min-[768px]:flex min-[1400px]:hidden min-[1600px]:flex-row flex-col items-center justify-center gap-[30px] transition-all duration-1000 delay-900 ${
              isSectionVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div
              className={`flex gap-[26.22px] transition-all duration-700 ${
                cardStates[0]
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <div
                className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                  cardStates[0]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                <FuncCard
                  numb={"01"}
                  title={getCardData(0).title}
                  description={getCardData(0).description}
                  data={getCardData(0).data}
                  button={getCardData(0).button}
                  isAdmin={isAdmin}
                  cardIndex={0}
                  onTitleChange={handleTitleChange}
                  onDescriptionChange={handleDescriptionChange}
                  onDataChange={handleDataChange}
                  onDemoClick={handleOpenSlider}
                />
              </div>
              <div
                className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                  cardStates[2]
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-4 scale-95"
                }`}
              >
                <FuncCard
                  numb={"03"}
                  title={getCardData(2).title}
                  description={getCardData(2).description}
                  data={getCardData(2).data}
                  button={getCardData(2).button}
                  isAdmin={isAdmin}
                  cardIndex={2}
                  onTitleChange={handleTitleChange}
                  onDescriptionChange={handleDescriptionChange}
                  onDataChange={handleDataChange}
                  onDemoClick={handleOpenOptimization}
                />
              </div>
            </div>
            <div
              className={`transition-all duration-700 hover:scale-105 rounded-full hover:shadow-lg ${
                cardStates[1]
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-4 scale-95"
              }`}
            >
              <MonitoringCard
                numb={"02"}
                title={getCardData(1).title}
                description={getCardData(1).description}
                data={getCardData(1).data}
                button={getCardData(1).button}
                isAdmin={isAdmin}
                cardIndex={1}
                onTitleChange={handleTitleChange}
                onDescriptionChange={handleDescriptionChange}
                onDataChange={handleDataChange}
                onDemoClick={handleOpenMonitoring}
              />
            </div>
          </div>
        </div>
      </div>
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        modalType={modalType}
        isAdmin={isAdmin}
      >
        {modalType === "slider" ? (
          <ModalSlider isAdmin={isAdmin} />
        ) : (
          <ModalContent variant={modalVariant} isAdmin={isAdmin} />
        )}
      </Modal>
    </div>
  );
};