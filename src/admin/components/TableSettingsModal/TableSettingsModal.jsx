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
import {
  lockBodyScroll,
  unlockBodyScroll,
} from "../../../utils/bodyScrollLock";

// Вспомогательная функция для извлечения текста из React элементов
const extractTextFromTitle = (title, key) => {
  if (typeof title === "string") {
    return title;
  }

  if (typeof title === "object" && title !== null) {
    if (title.props && title.props.children) {
      const children = title.props.children;

      // Если children - строка, возвращаем её
      if (typeof children === "string") {
        return children;
      }

      // Если children - массив, рекурсивно извлекаем текст из каждого элемента
      if (Array.isArray(children)) {
        return children
          .map((child) => extractTextFromTitle(child, key))
          .filter(Boolean)
          .join("");
      }

      // Если children - React элемент, рекурсивно извлекаем текст
      if (typeof children === "object" && children !== null) {
        return extractTextFromTitle(children, key);
      }

      // Fallback на строковое представление
      return String(children);
    }
  }

  return key; // Fallback на key если не можем извлечь текст
};

// Простой компонент без drag and drop
const SimpleItem = ({ column, index, onVisibilityToggle, onPinToggle }) => {
  return (
    <div className="flex items-center justify-between p-4 mb-1 rounded-lg bg-gradient-to-b from-[#F5F9FE] via-[#F5F9FE] to-white">
      {/* Column Name */}
      <div className="flex-1 text-[14px] text-[#293452] leading-[17.4px] truncate">
        {column.titleText}
      </div>

      {/* Toggle Switches */}
      <div className="flex items-center gap-6">
        {/* Показать Toggle */}
        <div className="min-w-[50px] flex items-center justify-center">
          <button
            onClick={() => onVisibilityToggle(index)}
            className={`relative inline-flex h-[16px] w-[28px] items-center rounded-full transition-colors ${
              column.visible ? "bg-[#3F6BE8]" : "bg-[#F5F9FE]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full transition-transform ${
                column.visible
                  ? "translate-x-[14px] bg-white"
                  : "translate-x-[2px] bg-[#6C7A99]"
              }`}
            />
          </button>
        </div>

        {/* Закрепить Toggle */}
        <div className="min-w-[40px] flex items-center justify-center">
          <button
            onClick={() => onPinToggle(index)}
            className={`relative inline-flex h-[16px] w-[28px] items-center rounded-full transition-colors ${
              column.pinned ? "bg-[#3F6BE8]" : "bg-[#F5F9FE]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full transition-transform ${
                column.pinned
                  ? "translate-x-[14px] bg-white"
                  : "translate-x-[2px] bg-[#6C7A99]"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

const SortableItem = ({ column, index, onVisibilityToggle, onPinToggle }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.key });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 1000 : "auto",
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background: isDragging
          ? "linear-gradient(to bottom, #DBEAFE 0%, #EFF6FF 100%)"
          : "linear-gradient(to bottom, #F5F9FE 0%, #F5F9FE 76%, #FFFFFF 100%)",
      }}
      className={`sortable-item flex items-center justify-between p-4 mb-1 rounded-lg ${
        isDragging ? "border border-blue-200 shadow-lg" : ""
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

      {/* Column Name */}
      <div className="flex-1 text-[14px] text-[#293452] leading-[17.4px] truncate">
        {column.titleText}
      </div>

      {/* Toggle Switches */}
      <div className="flex items-center gap-6">
        {/* Показать Toggle */}
        <div className="min-w-[50px] flex items-center justify-center">
          <button
            onClick={() => onVisibilityToggle(index)}
            className={`relative inline-flex h-[16px] w-[28px] items-center rounded-full transition-colors ${
              column.visible ? "bg-[#3F6BE8]" : "bg-[#F5F9FE]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full transition-transform ${
                column.visible
                  ? "translate-x-[14px] bg-white"
                  : "translate-x-[2px] bg-[#6C7A99]"
              }`}
            />
          </button>
        </div>

        {/* Закрепить Toggle */}
        <div className="min-w-[40px] flex items-center justify-center">
          <button
            onClick={() => onPinToggle(index)}
            className={`relative inline-flex h-[16px] w-[28px] items-center rounded-full transition-colors ${
              column.pinned ? "bg-[#3F6BE8]" : "bg-[#F5F9FE]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full transition-transform ${
                column.pinned
                  ? "translate-x-[14px] bg-white"
                  : "translate-x-[2px] bg-[#6C7A99]"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

const TableSettingsModal = ({
  isOpen,
  onClose,
  columns = [],
  onColumnSettingsChange,
  initialSettings = {},
  columnsOrder = [],
  enableDragAndDrop = true,
}) => {
  const [localColumns, setLocalColumns] = useState([]);
  const [activeId, setActiveId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // Минимальное расстояние для начала перетаскивания
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150, // Задержка перед началом перетаскивания на мобильных устройствах
        tolerance: 8, // Допустимое расстояние движения до активации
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

  // Инициализация настроек столбцов
  useEffect(() => {
    if (isOpen && columns.length > 0) {
      const keysFromColumns = columns.map((column, index) => {
        return column.key || `column_${index}`;
      });

      const uniqueOrderedKeys = Array.from(
        new Set([
          ...((Array.isArray(columnsOrder) && columnsOrder.length
            ? columnsOrder
            : keysFromColumns) || []),
          ...keysFromColumns,
        ])
      ).filter((key) => keysFromColumns.includes(key));

      const columnsData = uniqueOrderedKeys.map((key) => {
        const columnIndex = keysFromColumns.indexOf(key);
        const column = columns[columnIndex];
        const title = extractTextFromTitle(column.title, key);

        return {
          key,
          titleText: String(title),
          visible: initialSettings[key]?.visible !== false,
          pinned: initialSettings[key]?.pinned || false,
        };
      });

      setLocalColumns(columnsData);
    }
  }, [isOpen, columns, initialSettings, columnsOrder]);

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      setActiveId(null);
      return;
    }

    setLocalColumns((items) => {
      const oldIndex = items.findIndex((item) => item.key === active.id);
      const newIndex = items.findIndex((item) => item.key === over.id);

      if (oldIndex === -1 || newIndex === -1) {
        return items;
      }

      return arrayMove(items, oldIndex, newIndex);
    });

    setActiveId(null);
  };

  const toggleVisibility = (index) => {
    const updatedColumns = localColumns.map((column, i) =>
      i === index ? { ...column, visible: !column.visible } : column
    );
    setLocalColumns(updatedColumns);
  };

  const togglePin = (index) => {
    const updatedColumns = localColumns.map((column, i) =>
      i === index ? { ...column, pinned: !column.pinned } : column
    );
    setLocalColumns(updatedColumns);
  };

  const handleSave = () => {
    // Преобразуем localColumns в формат, ожидаемый onColumnSettingsChange
    const settings = {};
    const order = [];

    localColumns.forEach((column) => {
      order.push(column.key);
      settings[column.key] = {
        visible: column.visible,
        pinned: column.pinned,
        title: column.titleText,
      };
    });

    onColumnSettingsChange({
      settings,
      order,
    });
    onClose();
  };

  const handleCancel = () => {
    // Сбрасываем к исходным настройкам
    if (isOpen && columns.length > 0) {
      const keysFromColumns = columns.map((column, index) => {
        return column.key || `column_${index}`;
      });

      const uniqueOrderedKeys = Array.from(
        new Set([
          ...((Array.isArray(columnsOrder) && columnsOrder.length
            ? columnsOrder
            : keysFromColumns) || []),
          ...keysFromColumns,
        ])
      ).filter((key) => keysFromColumns.includes(key));

      const columnsData = uniqueOrderedKeys.map((key) => {
        const columnIndex = keysFromColumns.indexOf(key);
        const column = columns[columnIndex];
        const title = extractTextFromTitle(column.title, key);

        return {
          key,
          titleText: String(title),
          visible: initialSettings[key]?.visible !== false,
          pinned: initialSettings[key]?.pinned || false,
        };
      });

      setLocalColumns(columnsData);
    }
    onClose();
  };

  const handleOverlayClick = (e) => {
    // Закрываем модалку только если клик был по overlay, а не по содержимому модалки
    if (e.target === e.currentTarget) {
      handleCancel();
    }
  };

  if (!isOpen || localColumns.length === 0) return null;

  const enabledColumnsCount = localColumns.filter(
    (column) => column.visible
  ).length;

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
        <div className="flex flex-col w-[391px] bg-[#F5F9FE] gap-4 rounded-[10px]">
          <div
            className="bg-white rounded-[10px] w-full max-w-md pt-6 px-6 pb-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-[20px] text-[#293452]">Фильтр таблицы</h2>
              <button
                onClick={onClose}
                className="cursor-pointer hover:scale-110 transition-transform duration-200 ease-in-out"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g clipPath="url(#clip0_19_355)">
                    <path
                      d="M20.9972 0.600098H3.00198C1.50198 0.600098 0.599609 1.50247 0.599609 3.00247V20.9977C0.599609 22.5002 1.49902 23.4001 3.00198 23.4001H20.9972C22.499 23.4001 23.3996 22.5002 23.3996 20.9977V3.00247C23.3996 1.50024 22.499 0.600098 20.9972 0.600098ZM16.8905 15.6156C17.2427 15.9682 17.2423 16.5396 16.8897 16.8918C16.7207 17.0606 16.4917 17.1555 16.2528 17.1557C16.0137 17.1549 15.7845 17.0598 15.6151 16.891L11.9996 13.2755L8.38409 16.891C8.21473 17.0598 7.98556 17.1549 7.74642 17.1557C7.24805 17.1552 6.8444 16.7509 6.84484 16.2525C6.84505 16.0136 6.93995 15.7846 7.10874 15.6156L10.7243 12.0001L7.10874 8.38458C6.76899 8.01997 6.78914 7.44898 7.15376 7.10923C7.5003 6.78631 8.03755 6.78631 8.38409 7.10923L11.9996 10.7247L15.6151 7.10923C15.9797 6.76948 16.5507 6.78965 16.8905 7.15426C17.2134 7.50081 17.2134 8.03804 16.8905 8.38458L13.275 12.0001L16.8905 15.6156Z"
                      fill="#F5F8FB"
                    />
                    <path
                      d="M15.6847 6.70715C16.0752 6.31669 16.7082 6.31665 17.0988 6.70715C17.4891 7.09767 17.4892 7.73074 17.0988 8.12122L13.3165 11.9025L17.0988 15.6847C17.4893 16.0752 17.4893 16.7082 17.0988 17.0988C16.7082 17.4892 16.0752 17.4892 15.6847 17.0988L11.9025 13.3165L8.12122 17.0988C7.73075 17.4892 7.09769 17.4891 6.70715 17.0988C6.31663 16.7082 6.31663 16.0752 6.70715 15.6847L10.4884 11.9025L6.70715 8.12122C6.31666 7.73072 6.31672 7.09769 6.70715 6.70715C7.09768 6.31663 7.73069 6.31663 8.12122 6.70715L11.9025 10.4884L15.6847 6.70715Z"
                      fill="#6C7A99"
                      fillOpacity="0.49"
                    />
                  </g>
                  <defs>
                    <clipPath id="clip0_19_355">
                      <rect width="24" height="24" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
              </button>
            </div>

            {/* Headers */}
            <div className="w-full flex items-center justify-between pl-4 pr-5 pb-2">
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g clipPath="url(#clip0_19_361)">
                  <path
                    d="M10.1394 11.7293L6.27832 7.86818L6.7217 7.4248L10.1394 10.8425L13.557 7.4248L14.0004 7.86818L10.1394 11.7293Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M9.8252 1.72998H10.453V11.2861H9.8252V1.72998Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M7.27855 6.30434L3.86096 2.88676L0.443378 6.30434L0 5.86096L3.86096 2L7.72193 5.86096L7.27855 6.30434Z"
                    fill="#6C7A99"
                  />
                  <path
                    d="M3.54688 2.44336H4.17464V11.9995H3.54688V2.44336Z"
                    fill="#6C7A99"
                  />
                </g>
                <defs>
                  <clipPath id="clip0_19_361">
                    <rect width="14" height="14" fill="white" />
                  </clipPath>
                </defs>
              </svg>

              <div className="flex items-center gap-4">
                <div className="min-w-[50px] flex items-center justify-center">
                  <p className="text-[12px] leading-[17.4px] text-[#6C7A99]">
                    Показать
                  </p>
                </div>
                <div className="min-w-[50px] flex items-center justify-center">
                  <p className="text-[12px] leading-[17.4px] text-[#6C7A99]">
                    Закрепить
                  </p>
                </div>
              </div>
            </div>

            {/* Column List */}
            <div className="max-h-[530px] overflow-y-auto overflow-x-hidden max-w-[400px] relative widget-list-container pr-2">
              {enableDragAndDrop ? (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={localColumns.map((column) => column.key)}
                    strategy={verticalListSortingStrategy}
                  >
                    {localColumns.map((column, index) => (
                      <SortableItem
                        key={column.key}
                        column={column}
                        index={index}
                        onVisibilityToggle={toggleVisibility}
                        onPinToggle={togglePin}
                      />
                    ))}
                  </SortableContext>
                  <DragOverlay>
                    {activeId ? (
                      <div
                        className="flex items-center justify-between p-3 mb-2 rounded-lg border border-blue-200 shadow-lg opacity-90"
                        style={{
                          background:
                            "linear-gradient(to bottom, #DBEAFE 0%, #EFF6FF 100%)",
                        }}
                      >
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
                          {
                            localColumns.find((c) => c.key === activeId)
                              ?.titleText
                          }
                        </div>
                      </div>
                    ) : null}
                  </DragOverlay>
                </DndContext>
              ) : (
                <div>
                  {localColumns.map((column, index) => (
                    <SimpleItem
                      key={column.key}
                      column={column}
                      index={index}
                      onVisibilityToggle={toggleVisibility}
                      onPinToggle={togglePin}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* Footer Buttons */}
          <div className="flex gap-6 text-[14px] font-light pb-4 px-6">
            <button
              onClick={handleCancel}
              className="cursor-pointer flex-1 bg-white text-[#1F2A44] py-2 px-2 rounded-lg border border-[#CCD6EA] hover:border-[#3F6BE8] hover:bg-[#3F6BE8] hover:text-white transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={handleSave}
              className="flex-1 bg-[#3F6BE8] text-white py-2 px-2 rounded-lg  transition-colors cursor-pointer"
            >
              Применить{" "}
              <span className="opacity-64">({enabledColumnsCount})</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default TableSettingsModal;
