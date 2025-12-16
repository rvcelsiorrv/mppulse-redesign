import { Link, useNavigate, useLocation } from "react-router-dom";
import logo from "../../../../public/logo.svg";
import SelectedPE from "../SelectedPE";
import { useState, useEffect } from "react";
import Modal from "../Modal";
import Button from "../Button";
import { showMessage } from "../../utils/notify";
import { SHOP_PROTECTION_ENABLED } from "../../config/shopProtection";

const navigationButtons = [
  {
    name: "Дашборд",
    route: "/",
    icon: "dashboard",
  },
  { name: "РНП", route: "/rnp", icon: "rnp" },
  {
    name: "Реклама",
    route: "/advertising",
    icon: "advertising",
  },
];

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [activeButton, setActiveButton] = useState("Дашборд");
  const [hasShops, setHasShops] = useState(false);
  const currentPath = window.location.pathname;
  const PathCheck = () => currentPath.includes("/settings");

  const handleSettingsClick = () => {
    navigate("/settings/cost-price");
  };

  const handleHomeClick = () => {
    navigate("/");
  };

  const handleLogout = () => {
    // Сохраняем completedSteps перед очисткой
    const completedSteps = localStorage.getItem("completedSteps");

    // Очищаем весь localStorage
    localStorage.clear();

    // Восстанавливаем только completedSteps
    if (completedSteps) {
      localStorage.setItem("completedSteps", completedSteps);
    }

    navigate("login");
  };

  // Проверяем наличие магазинов
  useEffect(() => {
    const shopsJson = localStorage.getItem("shops");
    const shops = shopsJson ? JSON.parse(shopsJson) : [];
    setHasShops(shops && shops.length > 0);
  }, []);

  // Определяем активную кнопку на основе текущего маршрута
  useEffect(() => {
    const currentRoute = location.pathname;

    // Показываем кнопки навигации только если не на страницах настроек и других
    if (
      !currentRoute.startsWith("/settings") &&
      !currentRoute.startsWith("/other") &&
      (!SHOP_PROTECTION_ENABLED || hasShops)
    ) {
      const activeButtonName =
        navigationButtons.find((button) => button.route === currentRoute)
          ?.name || "Дашборд";
      setActiveButton(activeButtonName);
    }
  }, [location.pathname, hasShops]);

  // Обработчик клика по кнопке навигации
  const handleNavigation = (button) => {
    navigate(button.route);
  };

  // Показываем кнопки навигации только если не на страницах настроек и других
  const shouldShowNavigationButtons =
    !location.pathname.startsWith("/settings") &&
    !location.pathname.startsWith("/other") &&
    (!SHOP_PROTECTION_ENABLED || hasShops);

  return (
    <header className="w-full h-[80px] flex justify-center bg-[#fcfdfe] border-b border-[#DFE5F0] z-[50] relative">
      <div className="w-full flex items-center justify-between max-w-[1369px] max-2xl:px-[48px] max-md:px-[20px] gap-3">
        <div className="flex items-center gap-[62px]">
          <div onClick={handleHomeClick} className="cursor-pointer">
            <img
              src={logo}
              alt=""
              className="min-sm:w-[225px] min-sm:h-[48px] max-sm:w-[165px] max-sm:h-[35px]"
            />
          </div>
          {shouldShowNavigationButtons && (
            <div className="flex items-center gap-[12px]">
              {navigationButtons.map((button) => (
                <Button
                  key={button.name}
                  name={button.name}
                  width={button.width}
                  height={button.height}
                  isHover={true}
                  isActive={activeButton === button.name}
                  onClick={() => handleNavigation(button)}
                  icon={button.icon}
                />
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={handleSettingsClick}
              className="group cursor-pointer flex items-center gap-2 bg-[#F5F8FB] hover:bg-[#3F6BE8] rounded-[8px] p-3 transition-colors duration-200"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M20.325 12.6921L19.0875 12.8693C18.7363 12.9205 18.4432 13.1591 18.3068 13.4932C18.3034 13.4966 18.2932 13.5205 18.2932 13.5239C18.1466 13.875 18.1875 14.2535 18.3988 14.533L19.1488 15.5353C19.4523 15.941 19.4113 16.5137 19.0534 16.8716L17.9625 17.9625C17.6045 18.3205 17.0284 18.3614 16.6261 18.058L15.6238 17.308C15.3443 17.0966 14.9659 17.0557 14.6011 17.2091C14.25 17.3523 14.0113 17.6455 13.9602 17.9966L13.7863 19.2341C13.7147 19.7353 13.2784 20.1137 12.7738 20.1137H11.2261C10.7216 20.1137 10.2852 19.7353 10.217 19.2341L10.0397 17.9966C9.9886 17.6455 9.74997 17.3523 9.38519 17.2023C9.03405 17.0557 8.65564 17.0966 8.3761 17.308L7.37382 18.058C6.97154 18.3614 6.39541 18.3205 6.03746 17.9626L4.94655 16.8716C4.5886 16.5137 4.54769 15.941 4.85109 15.5353L5.60109 14.533C5.81246 14.2535 5.85335 13.8751 5.69996 13.5103C5.55677 13.1591 5.26359 12.9205 4.91245 12.8694L3.67494 12.6921C3.1738 12.6239 2.79541 12.1875 2.79541 11.683V10.1353C2.79541 9.63072 3.17382 9.19435 3.67494 9.12617L4.91245 8.9489C5.26359 8.89776 5.55676 8.65913 5.70676 8.29435C5.85335 7.94321 5.81245 7.5648 5.60108 7.28526L4.85108 6.28298C4.54768 5.87729 4.58859 5.30457 4.94653 4.94662L6.03744 3.85571C6.39539 3.49776 6.97152 3.45685 7.37381 3.76025L8.37609 4.51025C8.65562 4.72162 9.03404 4.76251 9.39882 4.60911C9.74996 4.46593 9.98858 4.17275 10.0397 3.82161L10.217 2.5841C10.2852 2.08296 10.7215 1.70457 11.2261 1.70457H12.7738C13.2784 1.70457 13.7147 2.08298 13.7863 2.5841L13.9602 3.82161C14.0113 4.17275 14.25 4.46592 14.6147 4.61592C14.9659 4.76252 15.3443 4.72161 15.6238 4.51024L16.6261 3.76024C17.0318 3.45683 17.6045 3.49775 17.9625 3.85569L19.0534 4.9466C19.4113 5.30455 19.4522 5.87728 19.1488 6.28297L18.3988 7.28525C18.1875 7.56478 18.1466 7.9432 18.2966 8.30798C18.4432 8.65912 18.7363 8.89775 19.0875 8.94889L20.325 9.12616C20.8261 9.19434 21.2045 9.6307 21.2045 10.1353V11.683C21.2045 12.1875 20.8261 12.6239 20.325 12.6921ZM20.5227 10.1352C20.5227 9.96816 20.3966 9.82157 20.2295 9.7977L18.992 9.62383C18.3988 9.53861 17.9045 9.14316 17.6625 8.55339C17.4238 7.98066 17.4954 7.35339 17.8534 6.87611L18.6034 5.87383C18.7056 5.74088 18.692 5.54656 18.5727 5.42723L17.4818 4.33633C17.3625 4.21701 17.1681 4.20337 17.0352 4.30565L16.0329 5.05565C15.5556 5.4136 14.9283 5.4852 14.342 5.23974C13.7659 5.00451 13.3704 4.51018 13.2852 3.91701L13.1079 2.6795C13.0874 2.51246 12.9408 2.38631 12.7738 2.38631H11.2261C11.059 2.38631 10.9124 2.51245 10.8886 2.6795L10.7147 3.91701C10.6295 4.5102 10.234 5.00452 9.64425 5.24657C9.41926 5.33861 9.18742 5.38634 8.95903 5.38634C8.60449 5.38634 8.25675 5.27384 7.96698 5.05566L6.9647 4.30566C6.83174 4.20339 6.63742 4.21703 6.5181 4.33634L5.42719 5.42725C5.30787 5.54657 5.29424 5.74089 5.39651 5.87385L6.14651 6.87613C6.50446 7.3534 6.57607 7.98068 6.3306 8.56704C6.09538 9.14317 5.60104 9.53863 5.00787 9.62387L3.77037 9.79773C3.60332 9.8216 3.47718 9.96819 3.47718 10.1352V11.683C3.47718 11.85 3.60331 11.9966 3.77037 12.0205L5.00787 12.1943C5.60107 12.2796 6.09538 12.675 6.33743 13.2648C6.57608 13.8375 6.50447 14.4648 6.14652 14.9421L5.39652 15.9443C5.29425 16.0773 5.30788 16.2716 5.4272 16.3909L6.51811 17.4819C6.63743 17.6012 6.82834 17.6148 6.96471 17.5125L7.96699 16.7625C8.44426 16.4046 9.07154 16.333 9.6579 16.5784C10.234 16.8137 10.6295 17.308 10.7147 17.9012L10.8886 19.1387C10.9125 19.3057 11.059 19.4319 11.2261 19.4319H12.7738C12.9409 19.4319 13.0875 19.3057 13.1079 19.1387L13.2852 17.9012C13.3704 17.308 13.7659 16.8137 14.3556 16.5716C14.9284 16.333 15.5556 16.4046 16.0329 16.7625L17.0352 17.5125C17.1681 17.6148 17.3625 17.6012 17.4818 17.4818L18.5727 16.3909C18.692 16.2716 18.7057 16.0773 18.6034 15.9443L17.8534 14.9421C17.4954 14.4648 17.4238 13.8375 17.6659 13.2511C17.9045 12.675 18.3988 12.2796 18.992 12.1943L20.2295 12.0204C20.3966 11.9966 20.5227 11.85 20.5227 11.6829L20.5227 10.1352Z"
                  className="fill-[#6C7A99] group-hover:fill-white transition-colors duration-200"
                />
                <path
                  d="M16.0909 10.9091C16.0909 8.64982 14.2593 6.81818 12 6.81818C9.74058 6.81818 7.90906 8.64971 7.90906 10.9091C7.90906 13.1685 9.74058 15 12 15C14.2593 15 16.0909 13.1685 16.0909 10.9091Z"
                  className="fill-[#3F6BE8] group-hover:fill-white transition-colors duration-200"
                />
              </svg>
            </button>
            <div className="flex items-center gap-4">
              <Link
                to="other/profile"
                className="group flex items-center gap-2 bg-[#F5F8FB] hover:bg-[#3F6BE8] rounded-[8px] p-3 transition-colors duration-200"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 25 25"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g clipPath="url(#clip0_1_671)">
                    <path
                      d="M12.4996 12C14.9849 12 16.9996 9.98528 16.9996 7.5C16.9996 5.01472 14.9849 3 12.4996 3C10.0144 3 7.99963 5.01472 7.99963 7.5C7.99963 9.98528 10.0144 12 12.4996 12Z"
                      className="fill-[#6C7A99] group-hover:fill-white transition-colors duration-200"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M19.9996 21.1654V17.8346C19.9996 17.3739 19.5516 17 18.9996 17C18.4476 17 17.9996 17.3739 17.9996 17.8346V21.1654C17.9996 21.6261 18.4476 22 18.9996 22C19.5516 22 19.9996 21.6261 19.9996 21.1654Z"
                      className="fill-[#3F6BE8] group-hover:fill-white transition-colors duration-200"
                    />
                    <path
                      d="M18.9996 16C19.5519 16 19.9996 15.5523 19.9996 15C19.9996 14.4477 19.5519 14 18.9996 14C18.4473 14 17.9996 14.4477 17.9996 15C17.9996 15.5523 18.4473 16 18.9996 16Z"
                      className="fill-[#3F6BE8] group-hover:fill-white transition-colors duration-200"
                    />
                    <path
                      d="M3.52212 22.055C3.24356 22.0722 3.00237 21.8603 2.99998 21.5812C2.98642 19.9968 3.36948 18.4311 4.11782 17.0284C4.94559 15.4768 6.1878 14.1854 7.70613 13.298C9.22445 12.4107 10.9593 11.9622 12.7174 12.0025C14.3069 12.0389 15.859 12.4736 17.2328 13.2631C17.4748 13.4021 17.5411 13.7163 17.3894 13.9505C17.2376 14.1848 16.9254 14.2503 16.6826 14.1127C15.4665 13.4241 14.0966 13.0451 12.6943 13.0129C11.1232 12.9769 9.57289 13.3777 8.2161 14.1706C6.85931 14.9636 5.74925 16.1176 5.00955 17.5041C4.34929 18.7418 4.00724 20.1213 4.01034 21.5188C4.01096 21.7979 3.80068 22.0378 3.52212 22.055Z"
                      className="fill-[#6C7A99] group-hover:fill-white transition-colors duration-200"
                    />
                  </g>
                  <defs>
                    <clipPath id="clip0_1_671">
                      <rect width="25" height="25" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
              </Link>

              <SelectedPE />
            </div>
            <Modal
              isOpen={isOpen}
              onClose={() => setIsOpen(false)}
              title="Вы действительно хотите выйти ?"
              className="h-[150px] xl:w-[457px] md:w-[457px] w-[350px]"
            >
              <div className="flex gap-[12px] mt-[40px]">
                <Button
                  key={"exit"}
                  name={"Да"}
                  // width={124}
                  height={36}
                  isHover={true}
                  isActive={true}
                  onClick={handleLogout}
                  className="text-[12px] w-full"
                />
                <Button
                  key={"cancellation"}
                  name={"Нет"}
                  // width={124}
                  height={36}
                  isHover={true}
                  isActive={false}
                  onClick={() => setIsOpen(false)}
                  className="text-[12px] w-full"
                />
              </div>
            </Modal>
            {/* {window.Telegram?.WebApp?.platform === "unknown" && (
              <button
                onClick={() => setIsOpen(true)}
                className="pl-1 py-1 cursor-pointer"
              >
                <svg
                  width="20px"
                  height="20px"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="rotate-180"
                >
                  <path
                    d="M8.90002 7.55999C9.21002 3.95999 11.06 2.48999 15.11 2.48999H15.24C19.71 2.48999 21.5 4.27999 21.5 8.74999V15.27C21.5 19.74 19.71 21.53 15.24 21.53H15.11C11.09 21.53 9.24002 20.08 8.91002 16.54"
                    stroke="#3F6BE8"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M15 12H3.62"
                    stroke="#3F6BE8"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M5.85 8.6499L2.5 11.9999L5.85 15.3499"
                    stroke="#3F6BE8"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            )} */}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
