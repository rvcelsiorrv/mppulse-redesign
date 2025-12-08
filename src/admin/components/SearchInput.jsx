import React, { useEffect, useState, useCallback } from "react";
import { Spin } from "antd";
import axios from "axios";
import { useShop } from "../providers/ShopContext";

export const SearchInput = ({
  value,
  onChange,
  placeholder = "Поиск...",
  styles,
  isMainInputNotSecondary = false,
  showSuggestions = true, // Новая опция для показа подсказок
}) => {
  const [localValue, setLocalValue] = useState(value || "");
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const { selectedShop } = useShop();

  // Функция для поиска артикулов (такая же как в MultiSelect)
  const searchArticles = useCallback(
    async (query) => {
      setLoading(true);
      try {
        let userId = null;
        const userInfo = localStorage.getItem("userInfo");
        if (userInfo) {
          userId = JSON.parse(userInfo).id;
        }
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/v1/search`,
          {
            params: {
              user_id: userId,
              shop_id: selectedShop || 1,
              query: query,
            },
            headers: {
              Authorization: `${localStorage.getItem("authToken")}`,
            },
          }
        );

        const data = response.data;
        let searchResults = [];

        if (Array.isArray(data)) {
          searchResults = data
            .filter((item) => item.product_id)
            .map((item) => ({
              value: item.product_id,
              label: `${item.vendor_code || "N/A"} (WB: ${item.sku || "N/A"}, ${
                item.title || "N/A"
              })`,
              key: item.product_id,
              vendor_code: item.vendor_code,
            }));
        } else if (data && Array.isArray(data.results)) {
          searchResults = data.results
            .filter((item) => item.product_id)
            .map((item) => ({
              value: item.product_id,
              label: `${item.vendor_code || "N/A"} (WB: ${item.sku || "N/A"}, ${
                item.title || "N/A"
              })`,
              key: item.product_id,
              vendor_code: item.vendor_code,
            }));
        } else if (data && Array.isArray(data.data)) {
          searchResults = data.data
            .filter((item) => item.product_id)
            .map((item) => ({
              value: item.product_id,
              label: `${item.vendor_code || "N/A"} (WB: ${item.sku || "N/A"}, ${
                item.title || "N/A"
              })`,
              key: item.product_id,
              vendor_code: item.vendor_code,
            }));
        } else {
          searchResults = [];
        }

        setSuggestions(searchResults);
      } catch (error) {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    },
    [selectedShop]
  );

  // Debounced поиск для основного значения
  useEffect(() => {
    const delay = setTimeout(() => {
      if (localValue !== value) {
        onChange(localValue.trim());
      }
    }, 500);
    return () => clearTimeout(delay);
  }, [localValue, value, onChange]);

  // Debounced поиск для подсказок
  useEffect(() => {
    if (!showSuggestions) return;

    const timeoutId = setTimeout(() => {
      searchArticles(localValue);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [localValue, searchArticles, showSuggestions]);

  useEffect(() => {
    setLocalValue(value || "");
  }, [value]);

  const handleInputChange = (e) => {
    setLocalValue(e.target.value);
  };

  const handleFocus = () => setIsFocused(true);

  const handleBlur = () => {
    setTimeout(() => setIsFocused(false), 200);
  };

  const handleSuggestionClick = (suggestion) => {
    setLocalValue(suggestion.vendor_code);
    setIsFocused(false);
    setSuggestions([]);
  };

  const shouldShowDropdown = showSuggestions && isFocused;

  return (
    <div className="relative">
      <input
        type="text"
        value={localValue}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={`${styles} ${
          isMainInputNotSecondary
            ? "!h-[36px] !border-[#CCD6EA] !rounded-[8px] !bg-white"
            : ""
        } text-[14px] w-[147px] h-[30px] px-[34px_10px] bg-[#F7F9FD] border border-[#DDE4F3] rounded-[4px] outline-none placeholder:text-[#1F2A44]`}
      />
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute left-2 top-1/2 -translate-y-1/2"
      >
        <path
          d="M12.0833 13.3333C13.5972 13.3333 14.8783 12.8089 15.9267 11.76C16.975 10.7111 17.4994 9.43 17.5 7.91667C17.5006 6.40333 16.9761 5.12222 15.9267 4.07333C14.8772 3.02444 13.5961 2.5 12.0833 2.5C10.5706 2.5 9.28917 3.02444 8.23917 4.07333C7.18917 5.12222 6.665 6.40333 6.66667 7.91667C6.66667 8.52778 6.76389 9.10417 6.95833 9.64583C7.15278 10.1875 7.41667 10.6667 7.75 11.0833L3.08333 15.75C2.93056 15.9028 2.85417 16.0972 2.85417 16.3333C2.85417 16.5694 2.93056 16.7639 3.08333 16.9167C3.23611 17.0694 3.43056 17.1458 3.66667 17.1458C3.90278 17.1458 4.09722 17.0694 4.25 16.9167L8.91667 12.25C9.33333 12.5833 9.8125 12.8472 10.3542 13.0417C10.8958 13.2361 11.4722 13.3333 12.0833 13.3333ZM12.0833 11.6667C11.0417 11.6667 10.1561 11.3022 9.42667 10.5733C8.69722 9.84444 8.33278 8.95889 8.33333 7.91667C8.33389 6.87444 8.69833 5.98917 9.42667 5.26083C10.155 4.5325 11.0406 4.16778 12.0833 4.16667C13.1261 4.16556 14.0114 4.53028 14.7392 5.26083C15.4669 5.99139 15.8317 6.87667 15.8333 7.91667C15.835 8.95667 15.4703 9.84222 14.7392 10.5733C14.0081 11.3044 13.1228 11.6689 12.0833 11.6667Z"
          fill="#3F6BE8"
        />
      </svg>

      {/* Выпадающий список с подсказками */}
      {shouldShowDropdown && (
        <div className="absolute top-full left-0 right-0 bg-white border border-[#DDE4F3] rounded-[4px] shadow-lg z-50 max-h-60 overflow-y-auto mt-1">
          {loading ? (
            <div className="flex justify-center items-center p-2">
              <Spin size="small" />
            </div>
          ) : suggestions.length > 0 ? (
            suggestions.map((suggestion) => (
              <div
                key={suggestion.key}
                className="px-3 py-2 hover:bg-[#F7F9FD] cursor-pointer text-[14px] border-b border-[#F0F0F0] last:border-b-0"
                onClick={() => handleSuggestionClick(suggestion)}
                onMouseDown={(e) => e.preventDefault()} // Предотвращаем blur при клике
              >
                <div className="font-medium text-[#1F2A44]">
                  {suggestion.vendor_code}
                </div>
                <div className="text-[12px] text-[#666] mt-1">
                  {suggestion.label.split("(")[1]?.replace(")", "")}
                </div>
              </div>
            ))
          ) : (
            <div className="px-3 py-2 text-[14px] text-[#666]">Нет данных</div>
          )}
        </div>
      )}
    </div>
  );
};
