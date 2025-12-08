import React, { createContext, useContext, useRef, useEffect } from "react";
import { message } from "antd";
import { setFallbackApi } from "../utils/notify";

// This context will hold a ref to the message api
const MessageContext = createContext(null);

export const useMessageRef = () => useContext(MessageContext);

export const MessageProvider = ({ children }) => {
  const apiRef = useRef(null);
  const [messageApi, contextHolder] = message.useMessage();

  // store messageApi in ref so other modules can access it via context
  apiRef.current = messageApi;

  // register messageApi for global notify utility once available
  useEffect(() => {
    if (messageApi) setFallbackApi(messageApi);
    return () => {
      // clear fallback when unmounting
      setFallbackApi(null);
    };
  }, [messageApi]);

  return (
    <MessageContext.Provider value={apiRef}>
      {contextHolder}
      {children}
    </MessageContext.Provider>
  );
};
