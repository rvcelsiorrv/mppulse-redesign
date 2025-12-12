import { useState } from "react";
import Lottie from "lottie-react";
import anim170ms from "../../assets/anims/anim170ms.json";
import anim500ms from "../../assets/anims/anim500ms.json";
import jsonAnim from "../../assets/anims/json.json";

const LottieAnimations = () => {
  const [animations] = useState([
    { name: "anim170ms", data: anim170ms },
    { name: "anim500ms", data: anim500ms },
    { name: "json", data: jsonAnim },
  ]);

  return (
    // <div className="w-full bg-white rounded-lg shadow-md p-6 mb-6">
    //   <h2 className="text-2xl font-bold text-[#1F2A44] mb-4">
    //     Lottie Анимации
    //   </h2>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {animations.map((anim, index) => (
        <div key={index} className="">
          <div className="w-full max-w-[300px] h-[300px] flex items-center justify-center">
            <Lottie
              animationData={anim.data}
              loop={true}
              autoplay={true}
              style={{ width: "100%", height: "100%" }}
            />
          </div>
          <p className="mt-4 text-sm font-medium text-[#1F2A44]">{anim.name}</p>
        </div>
      ))}
    </div>
    // </div>
  );
};

export default LottieAnimations;
