import { useState, useEffect } from "react";
import axios from "axios";

export const useArticles = (userId) => {
  const [articles, setArticles] = useState([]);
  const [vendorCodes, setVendorCodes] = useState([]);
  const [selectedArticleCode, setSelectedArticleCode] = useState("all");
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    const getArticleData = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/v1/users/${userId}/products`,
          {
            headers: {
              Authorization: `${localStorage.getItem("authToken")}`,
            },
          }
        );

        const data = response.data;
        setArticles(data);
        setVendorCodes(data.map((item) => item.vendor_code));
      } catch (error) {}
    };

    getArticleData();
  }, [userId]);

  useEffect(() => {
    if (selectedArticleCode === "all") {
      setSelectedArticle(null);
    } else {
      const found = articles.find(
        (item) => item.vendor_code === selectedArticleCode
      );
      setSelectedArticle(found || null);
    }
  }, [selectedArticleCode, articles]);

  return {
    articles,
    vendorCodes,
    selectedArticleCode,
    setSelectedArticleCode,
    selectedArticle,
  };
};
