import React from "react";
import "./Loading.css";

const Loading = ({ text = "Загрузка..." }) => {
  return (
    <div className="mp-loading-root flex flex-col gap-4">
      <div className="mp-spinner" aria-hidden="true"></div>
      <div className="mp-loading-text">{text}</div>
    </div>
  );
};

export default Loading;
