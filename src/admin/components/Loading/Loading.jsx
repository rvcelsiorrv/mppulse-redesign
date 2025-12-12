import React from "react";
import "./Loading.css";
import Lottie from "lottie-react";
import animationData from "../../assets/anims/anim170ms.json";

const Loading = ({ text = "Загрузка..." }) => {
  return (
    <div className="mp-loading-root flex flex-col gap-2">
      <Lottie
        animationData={animationData}
        loop={true}
        style={{ width: 50, height: 50 }}
      />
      <div className="mp-loading-text">{text}</div>
    </div>
  );
};

export default Loading;
