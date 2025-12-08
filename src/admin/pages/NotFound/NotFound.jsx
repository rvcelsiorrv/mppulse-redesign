import { useNavigate } from "react-router-dom";
import Button from "../../components/Button";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <main className="w-full h-full min-h-[calc(100vh)] flex justify-center items-center bg-[#E9EEF5]">
      <div className="flex flex-col items-center justify-center gap-6 max-w-[600px]">
        <div className="w-full flex flex-col items-center justify-center p-8 rounded-[16px] bg-white border border-[#E3E8F5] shadow-[0px_4px_14px_0px_#3F6BE826] gap-6">
          <div className="flex flex-col items-center gap-4">
            <h1 className="font-bold text-[48px] leading-[58px] tracking-[0%] text-[#1F2A44] text-center">
              404
            </h1>
            <h2 className="font-normal text-[20px] leading-[28px] tracking-[0%] text-[#1F2A44] text-center">
              Страница не найдена
            </h2>
            <p className="font-normal text-[14px] leading-[20px] tracking-[0%] text-[#6C7A99] text-center max-w-[400px]">
              К сожалению, запрашиваемая страница не существует или была
              перемещена.
            </p>
          </div>
          <Button
            name="Вернуться на главную"
            width="200px"
            height="36px"
            onClick={() => navigate("/")}
            fontSize="14px"
          />
        </div>
      </div>
    </main>
  );
};

export default NotFound;
