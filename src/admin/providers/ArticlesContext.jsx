import { createContext, useContext, useState } from "react";

const ArticlesContext = createContext();

export const ArticlesProvider = ({ children }) => {
  const [selectedArticles, setSelectedArticles] = useState([]);

  return (
    <ArticlesContext.Provider value={{ selectedArticles, setSelectedArticles }}>
      {children}
    </ArticlesContext.Provider>
  );
};

export const useArticles = () => useContext(ArticlesContext);
