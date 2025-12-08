import React, { useState, useEffect } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import CLOSE_ICON from "../../assets/icons/close.svg";
import { lockBodyScroll, unlockBodyScroll } from "../../../utils/bodyScrollLock";

const SortableItem = ({ widget, index, onToggle }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: widget.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 1000 : "auto",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`sortable-item flex items-center justify-between p-3 mb-2 rounded-lg border ${
        isDragging
          ? "bg-blue-50 border-blue-200 shadow-lg"
          : "bg-gray-50 border-gray-200"
      }`}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="drag-handle cursor-grab text-gray-400 max-[768px]:mr-0 mr-0 p-2 -m-2 touch-manipulation"
        style={{ touchAction: "none" }}
      >
        <svg
          width="16px"
          height="16px"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="opacity-50"
        >
          <g id="Interface / Drag_Vertical">
            <g id="Vector">
              <path
                d="M14 18C14 18.5523 14.4477 19 15 19C15.5523 19 16 18.5523 16 18C16 17.4477 15.5523 17 15 17C14.4477 17 14 17.4477 14 18Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M8 18C8 18.5523 8.44772 19 9 19C9.55228 19 10 18.5523 10 18C10 17.4477 9.55228 17 9 17C8.44772 17 8 17.4477 8 18Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M14 12C14 12.5523 14.4477 13 15 13C15.5523 13 16 12.5523 16 12C16 11.4477 15.5523 11 15 11C14.4477 11 14 11.4477 14 12Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M8 12C8 12.5523 8.44772 13 9 13C9.55228 13 10 12.5523 10 12C10 11.4477 9.55228 11 9 11C8.44772 11 8 11.4477 8 12Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M14 6C14 6.55228 14.4477 7 15 7C15.5523 7 16 6.55228 16 6C16 5.44772 15.5523 5 15 5C14.4477 5 14 5.44772 14 6Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M8 6C8 6.55228 8.44772 7 9 7C9.55228 7 10 6.55228 10 6C10 5.44772 9.55228 5 9 5C8.44772 5 8 5.44772 8 6Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Widget Name */}
      <div className="flex-1 text-sm text-gray-700">{widget.title}</div>

      {/* Toggle Switch */}
      <button
        onClick={() => onToggle(index)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          widget.visible ? "bg-blue-600" : "bg-gray-200"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            widget.visible ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
};

const WidgetSettingsModal = ({ isOpen, onClose, widgets, onSave }) => {
  const [localWidgets, setLocalWidgets] = useState([]);
  const [activeId, setActiveId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Минимальное расстояние для начала перетаскивания
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250, // Задержка перед началом перетаскивания на мобильных устройствах
        tolerance: 5, // Допустимое расстояние движения до активации
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (isOpen) {
      lockBodyScroll();
    }

    return () => {
      if (isOpen) {
        unlockBodyScroll();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setLocalWidgets([...widgets]);
    }
  }, [isOpen, widgets]);

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setLocalWidgets((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }

    setActiveId(null);
  };

  const toggleWidget = (index) => {
    const updatedWidgets = localWidgets.map((widget, i) =>
      i === index ? { ...widget, visible: !widget.visible } : widget
    );
    setLocalWidgets(updatedWidgets);
  };

  const handleSave = () => {
    onSave(localWidgets);
    onClose();
  };

  const handleCancel = () => {
    setLocalWidgets([...widgets]);
    onClose();
  };

  const handleOverlayClick = (e) => {
    // Закрываем модалку только если клик был по overlay, а не по содержимому модалки
    if (e.target === e.currentTarget) {
      handleCancel();
    }
  };

  if (!isOpen || localWidgets.length === 0) return null;

  return (
    <>
      <style jsx>{`
        .widget-list-container::-webkit-scrollbar {
          width: 8px;
        }

        .widget-list-container::-webkit-scrollbar-track {
          background-color: #e3e8f5;
          border-radius: 4px;
        }

        .widget-list-container::-webkit-scrollbar-thumb {
          background-color: #3f6be8;
          border-radius: 4px;
          border: 1px solid #f1f5f9;
        }

        .widget-list-container::-webkit-scrollbar-thumb:hover {
          background-color: #2563eb;
        }

        /* Мобильные стили для drag and drop */
        @media (max-width: 768px) {
          .widget-list-container {
            -webkit-overflow-scrolling: touch;
            scroll-behavior: smooth;
          }

          .sortable-item {
            -webkit-touch-callout: none;
            -webkit-user-select: none;
            -khtml-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            user-select: none;
            -webkit-tap-highlight-color: transparent;
          }

          .drag-handle {
            min-width: 44px;
            min-height: 44px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }
      `}</style>
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        onClick={handleOverlayClick}
      >
        <div
          className="bg-white rounded-lg p-6 w-full max-w-md mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Настройка виджетов
            </h2>
            <button
              onClick={onClose}
              className="cursor-pointer hover:scale-110 transition-transform duration-200 ease-in-out"
            >
              <img src={CLOSE_ICON} alt="close" />
            </button>
          </div>

          {/* Widget List */}
          <div className="mb-6 max-h-[500px] overflow-y-auto overflow-x-hidden max-w-[400px] relative widget-list-container">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={localWidgets.map((widget) => widget.id)}
                strategy={verticalListSortingStrategy}
              >
                {localWidgets.map((widget, index) => (
                  <SortableItem
                    key={widget.id}
                    widget={widget}
                    index={index}
                    onToggle={toggleWidget}
                  />
                ))}
              </SortableContext>
              <DragOverlay>
                {activeId ? (
                  <div className="flex items-center justify-between p-3 mb-2 rounded-lg border bg-blue-50 border-blue-200 shadow-lg opacity-90">
                    <div
                      className="drag-handle cursor-grab text-gray-400 mr-3 p-2 -m-2 touch-manipulation"
                      style={{ touchAction: "none" }}
                    >
                      <svg
                        width="16px"
                        height="16px"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="opacity-50"
                      >
                        <g id="Interface / Drag_Vertical">
                          <g id="Vector">
                            <path
                              d="M14 18C14 18.5523 14.4477 19 15 19C15.5523 19 16 18.5523 16 18C16 17.4477 15.5523 17 15 17C14.4477 17 14 17.4477 14 18Z"
                              stroke="#000000"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M8 18C8 18.5523 8.44772 19 9 19C9.55228 19 10 18.5523 10 18C10 17.4477 9.55228 17 9 17C8.44772 17 8 17.4477 8 18Z"
                              stroke="#000000"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M14 12C14 12.5523 14.4477 13 15 13C15.5523 13 16 12.5523 16 12C16 11.4477 15.5523 11 15 11C14.4477 11 14 11.4477 14 12Z"
                              stroke="#000000"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M8 12C8 12.5523 8.44772 13 9 13C9.55228 13 10 12.5523 10 12C10 11.4477 9.55228 11 9 11C8.44772 11 8 11.4477 8 12Z"
                              stroke="#000000"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M14 6C14 6.55228 14.4477 7 15 7C15.5523 7 16 6.55228 16 6C16 5.44772 15.5523 5 15 5C14.4477 5 14 5.44772 14 6Z"
                              stroke="#000000"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M8 6C8 6.55228 8.44772 7 9 7C9.55228 7 10 6.55228 10 6C10 5.44772 9.55228 5 9 5C8.44772 5 8 5.44772 8 6Z"
                              stroke="#000000"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </g>
                        </g>
                      </svg>
                    </div>
                    <div className="flex-1 text-sm text-gray-700">
                      {localWidgets.find((w) => w.id === activeId)?.title}
                    </div>
                    <div className="w-11 h-6 bg-blue-600 rounded-full flex items-center justify-end pr-1">
                      <div className="w-4 h-4 bg-white rounded-full"></div>
                    </div>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>

          {/* Footer Buttons */}
          <div className="flex gap-3 text-[14px]">
            <button
              onClick={handleSave}
              className="flex-1 bg-blue-600 text-white py-2 px-2 rounded-lg  transition-colors cursor-pointer cursor-pointer"
            >
              Применить
            </button>
            <button
              onClick={handleCancel}
              className="flex-1 bg-white text-[#1F2A44] py-2 px-2 rounded-lg border border-[#CCD6EA] hover:border-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
            >
              Отмена
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default WidgetSettingsModal;
