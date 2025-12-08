import { createContext, useContext, useState } from "react";
import { useLocation } from "react-router-dom";
import dayjs from "../components/CustomRange/dayjsConfig";
import { usePageDateRange } from "../hooks/use-page-date-range";

const DateRangeContext = createContext();

export const DateRangeProvider = ({ children }) => {
  const location = useLocation();

  // Определяем pageId на основе текущего пути
  const getPageId = (pathname) => {
    // Проверяем пути без /admin префикса
    if (pathname === "/") {
      return "dashboard";
    }
    if (pathname === "/rnp") {
      return "rnp";
    }
    if (pathname === "/advertising") {
      return "advertising";
    }
    return "default";
  };

  const pageId = getPageId(location.pathname);
  const { dateRange, setDateRange } = usePageDateRange(pageId);

  return (
    <DateRangeContext.Provider value={{ dateRange, setDateRange }}>
      {children}
    </DateRangeContext.Provider>
  );
};

export const useDateRange = () => useContext(DateRangeContext);
