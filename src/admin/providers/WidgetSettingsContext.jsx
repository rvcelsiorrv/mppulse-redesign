import { createContext, useContext, useState } from "react";

const WidgetSettingsContext = createContext(null);

export const useWidgetSettings = () => {
  const context = useContext(WidgetSettingsContext);
  return context;
};

export const WidgetSettingsProvider = ({ children }) => {
  const [openModalFn, setOpenModalFn] = useState(null);

  const openSettingsModal = () => {
    if (openModalFn) {
      openModalFn();
    }
  };

  return (
    <WidgetSettingsContext.Provider
      value={{
        openSettingsModal,
        setOpenModalFn,
      }}
    >
      {children}
    </WidgetSettingsContext.Provider>
  );
};
