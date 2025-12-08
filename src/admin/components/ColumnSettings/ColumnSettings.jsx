import React, { useState, useEffect } from "react";
import Modal from "../Modal";
import "./ColumnSettings.css";
import { Switch } from "antd";
import { useMediaQuery } from "react-responsive";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const SortableColumnItem = ({
  columnKey,
  settings,
  onVisibilityChange,
  onPinChange,
  dnd,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: columnKey });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`column-settings-item ${isDragging ? "dragging" : ""}`}
    >
      {dnd && (
        <div
          className="column-settings-drag-handle"
          {...attributes}
          {...listeners}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10 6C10 6.55228 9.55228 7 9 7C8.44772 7 8 6.55228 8 6C8 5.44772 8.44772 5 9 5C9.55228 5 10 5.44772 10 6Z"
              stroke="#6C7A99"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M16 6C16 6.55228 15.5523 7 15 7C14.4477 7 14 6.55228 14 6C14 5.44772 14.4477 5 15 5C15.5523 5 16 5.44772 16 6Z"
              stroke="#6C7A99"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z"
              stroke="#6C7A99"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z"
              stroke="#6C7A99"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M10 18C10 18.5523 9.55228 19 9 19C8.44772 19 8 18.5523 8 18C8 17.4477 8.44772 17 9 17C9.55228 17 10 17.4477 10 18Z"
              stroke="#6C7A99"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M16 18C16 18.5523 15.5523 19 15 19C14.4477 19 14 18.5523 14 18C14 17.4477 14.4477 17 15 17C15.5523 17 16 17.4477 16 18Z"
              stroke="#6C7A99"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
      <div className="column-settings-item-content">
        <div className="column-settings-item-info">
          <span
            className={`${
              dnd ? "" : "ml-[10px]"
            } column-settings-item-title !text-[14px] truncate`}
          >
            {settings.title}
          </span>
        </div>

        <div className="column-settings-item-controls">
          <div className="column-settings-toggles !flex !flex-row">
            <div className="min-w-[50px] min-[768px]:min-w-[90px] flex items-center justify-center ">
              <Switch
                className="custom-switch-admin"
                checked={settings.visible}
                onChange={() => onVisibilityChange(columnKey)}
              />
            </div>
            <div className="min-w-[50px] min-[768px]:min-w-[90px] flex items-center justify-center ">
              <Switch
                className="custom-switch-admin"
                checked={settings.pinned}
                onChange={() => onPinChange(columnKey)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ColumnSettings = ({
  isOpen,
  onClose,
  columns = [],
  onColumnSettingsChange,
  initialSettings = {},
  columnsOrder = [],
  dndState,
}) => {
  const smScreen = useMediaQuery({ query: "(max-width: 768px)" });
  const [columnSettings, setColumnSettings] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [orderedKeys, setOrderedKeys] = useState([]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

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

      const settings = {};
      uniqueOrderedKeys.forEach((key) => {
        const columnIndex = keysFromColumns.indexOf(key);
        const column = columns[columnIndex];
        const title = extractTextFromTitle(column.title, key);

        settings[key] = {
          visible: initialSettings[key]?.visible !== false,
          pinned: initialSettings[key]?.pinned || false,
          title: String(title),
        };
      });
      setOrderedKeys(uniqueOrderedKeys);
      setColumnSettings(settings);
    }
  }, [isOpen, columns, initialSettings, columnsOrder]);

  const orderedEntries = orderedKeys
    .map((key) => [key, columnSettings[key]])
    .filter(([, settings]) => Boolean(settings));

  // Фильтрация столбцов по поиску
  const filteredEntries = orderedEntries.filter(([key, settings]) =>
    String(settings.title || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );
  const filteredKeys = filteredEntries.map(([key]) => key);

  // Обработка изменения видимости столбца
  const handleVisibilityChange = (columnKey) => {
    setColumnSettings((prev) => ({
      ...prev,
      [columnKey]: {
        ...prev[columnKey],
        visible: !prev[columnKey].visible,
      },
    }));
  };

  // Обработка изменения закрепления столбца
  const handlePinChange = (columnKey) => {
    setColumnSettings((prev) => ({
      ...prev,
      [columnKey]: {
        ...prev[columnKey],
        pinned: !prev[columnKey].pinned,
      },
    }));
  };

  // Сброс к настройкам по умолчанию
  const handleReset = () => {
    const defaultSettings = {};
    columns.forEach((column, index) => {
      const key = column.key || `column_${index}`;
      const title = extractTextFromTitle(column.title, key);

      defaultSettings[key] = {
        visible: true,
        pinned: false,
        title: String(title),
      };
    });
    setColumnSettings(defaultSettings);
    setOrderedKeys(
      columns.map((column, index) => column.key || `column_${index}`)
    );
  };

  // Применение настроек
  const handleApply = () => {
    onColumnSettingsChange({
      settings: columnSettings,
      order: orderedKeys,
    });
    onClose();
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    setOrderedKeys((prev) => {
      const oldIndex = prev.indexOf(active.id);
      const newIndex = prev.indexOf(over.id);
      if (oldIndex === -1 || newIndex === -1) {
        return prev;
      }
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Настройка таблицы"
      isTableChange={true}
    >
      <div className="column-settings">
        {/* Список столбцов */}
        <div className="!overflow-x-hidden column-settings-list mt-5">
          <div className="border-b border-[#E3E8F5] flex items-center justify-center px-5 py-2 gap-3 text-[14px] font-medium">
            <div className="flex flex-1 items-center justify-start">
              Столбец
            </div>
            <div className="min-w-[50px] min-[768px]:min-w-[90px] flex items-center justify-center">
              {smScreen ? (
                <svg
                  width="24px"
                  height="24px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M15.0007 12C15.0007 13.6569 13.6576 15 12.0007 15C10.3439 15 9.00073 13.6569 9.00073 12C9.00073 10.3431 10.3439 9 12.0007 9C13.6576 9 15.0007 10.3431 15.0007 12Z"
                    stroke="#000000"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M12.0012 5C7.52354 5 3.73326 7.94288 2.45898 12C3.73324 16.0571 7.52354 19 12.0012 19C16.4788 19 20.2691 16.0571 21.5434 12C20.2691 7.94291 16.4788 5 12.0012 5Z"
                    stroke="#000000"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <p>Показать</p>
              )}
            </div>
            <div className="min-w-[50px] min-[768px]:min-w-[90px] flex items-center justify-center">
              {smScreen ? (
                <svg
                  width="22px"
                  height="22px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M17.1218 1.87023C15.7573 0.505682 13.4779 0.76575 12.4558 2.40261L9.61062 6.95916C9.61033 6.95965 9.60913 6.96167 9.6038 6.96549C9.59728 6.97016 9.58336 6.97822 9.56001 6.9848C9.50899 6.99916 9.44234 6.99805 9.38281 6.97599C8.41173 6.61599 6.74483 6.22052 5.01389 6.87251C4.08132 7.22378 3.61596 8.03222 3.56525 8.85243C3.51687 9.63502 3.83293 10.4395 4.41425 11.0208L7.94975 14.5563L1.26973 21.2363C0.879206 21.6269 0.879206 22.26 1.26973 22.6506C1.66025 23.0411 2.29342 23.0411 2.68394 22.6506L9.36397 15.9705L12.8995 19.5061C13.4808 20.0874 14.2853 20.4035 15.0679 20.3551C15.8881 20.3044 16.6966 19.839 17.0478 18.9065C17.6998 17.1755 17.3043 15.5086 16.9444 14.5375C16.9223 14.478 16.9212 14.4114 16.9355 14.3603C16.9421 14.337 16.9502 14.3231 16.9549 14.3165C16.9587 14.3112 16.9606 14.31 16.9611 14.3098L21.5177 11.4645C23.1546 10.4424 23.4147 8.16307 22.0501 6.79853L17.1218 1.87023ZM14.1523 3.46191C14.493 2.91629 15.2528 2.8296 15.7076 3.28445L20.6359 8.21274C21.0907 8.66759 21.0041 9.42737 20.4584 9.76806L15.9019 12.6133C14.9572 13.2032 14.7469 14.3637 15.0691 15.2327C15.3549 16.0037 15.5829 17.1217 15.1762 18.2015C15.1484 18.2752 15.1175 18.3018 15.0985 18.3149C15.0743 18.3316 15.0266 18.3538 14.9445 18.3589C14.767 18.3699 14.5135 18.2916 14.3137 18.0919L5.82846 9.6066C5.62872 9.40686 5.55046 9.15333 5.56144 8.97583C5.56651 8.8937 5.58877 8.84605 5.60548 8.82181C5.61855 8.80285 5.64516 8.7719 5.71886 8.74414C6.79869 8.33741 7.91661 8.56545 8.68762 8.85128C9.55668 9.17345 10.7171 8.96318 11.3071 8.01845L14.1523 3.46191Z"
                    fill="#0F0F0F"
                  />
                </svg>
              ) : (
                <p>Закрепить</p>
              )}
            </div>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredKeys}
              strategy={verticalListSortingStrategy}
            >
              {filteredKeys.map((columnKey) => {
                const settings = columnSettings[columnKey];
                if (!settings) return null;
                return (
                  <SortableColumnItem
                    dnd={dndState}
                    key={columnKey}
                    columnKey={columnKey}
                    settings={settings}
                    onVisibilityChange={handleVisibilityChange}
                    onPinChange={handlePinChange}
                  />
                );
              })}
            </SortableContext>
          </DndContext>
        </div>

        {/* Кнопки управления */}
        <div className="column-settings-actions">
          {/* <Button
            name="Сбросить"
            onClick={handleReset}
            width="120px"
            height="36px"
            isHover={true}
            isActive={false}
          /> */}
          <div className="flex gap-4 w-full">
            {/* <div className="w-full">
              <Button
                name="Отмена"
                onClick={onClose}
                width="100%"
                height="36px"
                isHover={true}
                isActive={false}
              />
            </div>
            <div className="w-full">
              <Button
                name="Применить"
                onClick={handleApply}
                width="100%"
                height="36px"
                isHover={true}
                isActive={true}
              />
            </div> */}

            <button
              onClick={handleApply}
              className="flex-1 bg-blue-600 text-white py-2 px-2 rounded-lg  transition-colors cursor-pointer"
            >
              Применить
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-white text-[#1F2A44] py-2 px-2 rounded-lg border border-[#CCD6EA] cursor-pointer  hover:border-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
            >
              Отмена
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ColumnSettings;
