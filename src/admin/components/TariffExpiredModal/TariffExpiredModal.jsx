import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../Button";
import { lockBodyScroll, unlockBodyScroll } from "../../../utils/bodyScrollLock";

const TariffExpiredModal = ({ isOpen }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      lockBodyScroll();
    }

    return () => {
      if (isOpen) {
        unlockBodyScroll();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoToTariffs = () => {
    navigate("/other/tariffs");
  };

  return (
    <div className="fixed inset-0 z-[40]">
      {/* Backdrop блюр - начинается после Header (64px) */}
      <div
        className="fixed left-0 right-0 bottom-0 backdrop-blur-md bg-[#1F2A4499]"
        style={{ top: "64px" }}
      />

      {/* Модальное окно */}
      <div
        className="fixed inset-0 flex items-center justify-center px-3"
        style={{ top: "64px" }}
      >
        <div className="bg-white rounded-2xl p-5 max-w-lg animate-fadeIn shadow-[0px_4px_14px_0px_#3F6BE840] h-auto  xl:w-[500px] md:w-[500px] w-[350px]">
          <div className="flex justify-between items-center mb-4">
            <div className="text-[14px] font-bold text-[#1F2A44]">
              Тариф закончился
            </div>
          </div>
          <div className="flex flex-col gap-6 mt-[20px]">
            <p className="text-[14px] text-[#1F2A44]">
              Оплатите тариф, чтобы продолжить пользоваться сервисом.
            </p>
            <Button
              name="Перейти к тарифам"
              height={36}
              isHover={true}
              isActive={true}
              onClick={handleGoToTariffs}
              className="text-[12px] w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TariffExpiredModal;
