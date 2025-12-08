import React, { useState } from "react";
import { CardBody } from "../../CardBody/CardBody";
import Button from "../../Button";
import { HorizontalTableOperating } from "./HorizontalTableoperating";
import { VerticalTableOperating } from "./VerticalTableOperating";

export const OperatingTable = ({
  handleEditExpense,
  items,
  setItems,
  isOpen,
  isOpen1,
  isOpenFrom1,
  setIsOpenFrom1,
  setIsOpen1,
  setIsOpen,
  filters,
  availableFilters,
  setAvailableFilters,
  // Состояния для модалки
  amount,
  setAmount,
  state,
  setState,
  operationType,
  setOperationType,
  selected,
  setSelected,
  selecte,
  setSelecte,
  brand,
  setBrand,
  shop,
  setShop,
  frequency,
  setFrequency,
  expenseDate,
  setExpenseDate,
  fromTime,
  setFromTime,
  toTime,
  setToTime,
  localDateRange,
  setLocalDateRange,
  article,
  setArticle,
  editingExpense,
  setEditingExpense,
  // Локальные состояния для календаря в модальном окне
  modalDateRange,
  setModalDateRange,
  tempDateFrom,
  setTempDateFrom,
  tempDateTo,
  setTempDateTo,
  selectedProductsIds,
  setSelectedProductsIds,
  multiSelectResetKey,
  setMultiSelectResetKey,
}) => {
  // Состояние для переключения между видами таблицы
  const [viewMode, setViewMode] = useState("vertical"); // 'horizontal' или 'vertical'

  // Обработчики для переключения режимов
  const handleViewModeChange = (mode) => {
    setViewMode(mode);
  };

  // Обработчики для таблиц
  const handleSort = (columnKey, direction) => {};

  const handleCellClick = (row, column, rowIndex, colIndex) => {
    // Не открываем модалку для строки "Итого" или если это строка с id = 0
    if (row && row.id === 0) {
      return;
    }

    // Передаем только ID расхода для загрузки полных данных
    if (row.originalData && row.originalData.id) {
      handleEditExpense({ id: row.originalData.id });
    } else {
    }
  };

  const handleRowClick = (row, rowIndex) => {
    // Не открываем модалку для строки "Итого" или если это строка с id = 0
    if (row && row.id === 0) {
      return;
    }

    // Передаем только ID расхода для загрузки полных данных
    if (row.originalData && row.originalData.id) {
      handleEditExpense({ id: row.originalData.id });
    } else {
    }
  };

  const handleSelectionChange = (selectedRows) => {};
  return (
    <>
      <VerticalTableOperating
        onSort={handleSort}
        onCellClick={handleCellClick}
        onRowClick={handleRowClick}
        onSelectionChange={handleSelectionChange}
        handleEditExpense={handleEditExpense}
        items={items}
        isOpen={isOpen}
        isOpen1={isOpen1}
        isOpenFrom1={isOpenFrom1}
        setIsOpenFrom1={setIsOpenFrom1}
        setIsOpen1={setIsOpen1}
        setIsOpen={setIsOpen}
        filters={filters}
        availableFilters={availableFilters}
        setAvailableFilters={setAvailableFilters}
        setItems={setItems}
        // Передаем состояния для модалки
        amount={amount}
        setAmount={setAmount}
        state={state}
        setState={setState}
        operationType={operationType}
        setOperationType={setOperationType}
        selected={selected}
        setSelected={setSelected}
        selecte={selecte}
        setSelecte={setSelecte}
        brand={brand}
        setBrand={setBrand}
        shop={shop}
        setShop={setShop}
        frequency={frequency}
        setFrequency={setFrequency}
        expenseDate={expenseDate}
        setExpenseDate={setExpenseDate}
        fromTime={fromTime}
        setFromTime={setFromTime}
        toTime={toTime}
        setToTime={setToTime}
        localDateRange={localDateRange}
        setLocalDateRange={setLocalDateRange}
        article={article}
        setArticle={setArticle}
        editingExpense={editingExpense}
        setEditingExpense={setEditingExpense}
        // Локальные состояния для календаря в модальном окне
        modalDateRange={modalDateRange}
        setModalDateRange={setModalDateRange}
        tempDateFrom={tempDateFrom}
        setTempDateFrom={setTempDateFrom}
        tempDateTo={tempDateTo}
        setTempDateTo={setTempDateTo}
        selectedProductsIds={selectedProductsIds}
        setSelectedProductsIds={setSelectedProductsIds}
        multiSelectResetKey={multiSelectResetKey}
        setMultiSelectResetKey={setMultiSelectResetKey}
      />
    </>
  );
};
