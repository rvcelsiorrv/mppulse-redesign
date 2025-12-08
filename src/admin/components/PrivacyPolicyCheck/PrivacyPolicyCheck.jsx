import { Checkbox } from "antd";
import React, { useState } from "react";
import { Link } from "react-router-dom";

export const PrivacyPolicyCheck = () => {
  const [isChecked, setIsChecked] = useState(true);
  return (
    <div className="flex items-start gap-2">
      <Checkbox onChange={() => setIsChecked(isChecked)} checked={isChecked} />
      <p className="text-[14px] text-[#6C7A99] leading-[15px] tracking-[-0.3px]">
        Я согласен на{" "}
        <Link
          className="text-[#3F6BE8] font-medium leading-[15px] hover:underline"
          to="/terms"
        >
          обработку персональных данных
        </Link>
        ,{" "}
        <Link
          to="/oferta"
          className="text-[#3F6BE8] font-medium leading-[15px] hover:underline"
        >
          офертой о заключении лицензионного соглашения
        </Link>{" "}
        и{" "}
        <Link
          to="/konf"
          className="text-[#3F6BE8] font-medium leading-[15px] hover:underline"
        >
          политикой конфиденциальности
        </Link>
        .
      </p>
    </div>
  );
};
