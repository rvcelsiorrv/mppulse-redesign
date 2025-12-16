import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import Button from "./Button";
import Modal from "./Modal";
import { CustomDateRangePicker } from "./CustomRange/CustomRangePicker";
import dayjs from "../components/CustomRange/dayjsConfig.js";
import { useDateRange } from "../providers/DateRangeContext.jsx";
import { useArticles } from "../providers/ArticlesContext.jsx";
import MultiSelectArticle from "./MultiSelectArticle/MultiSelectArticle.jsx";
import { ExtendedDateRangePicker } from "./CustomRange/ExtendedDateRangePicker.jsx";
import { SHOP_PROTECTION_ENABLED } from "../config/shopProtection";
import { cancelSubscription } from "../api/cancelSubscription";
import { showMessage } from "../utils/notify";
import { useWidgetSettings } from "../providers/WidgetSettingsContext";
import CustomMultiSelectArticle from "./MultiSelectArticle/CustomMultiSelectArticle.jsx";

const settingsButtons = [
  {
    name: "Себестоимость",
    width: "129px",
    height: "36px",
    route: "/settings/cost-price",
    className: "cost-price",
  },
  {
    name: "Операционные расходы",
    width: "189px",
    height: "36px",
    route: "/settings/operating-expenses",
    className: "operating-expenses",
  },
  {
    name: "Налоговая ставка",
    width: "147px",
    height: "36px",
    route: "/settings/tax-rate",
    className: "tax-rate",
  },
  {
    name: "Создание групп",
    width: "131px",
    height: "36px",
    route: "/settings/group-creation",
    className: "group-creation",
  },
  {
    name: "Мониторинг артикулов",
    width: "181px",
    height: "36px",
    route: "/settings/article-monitoring",
    className: "article-monitoring",
  },
];

const otherButtons = [
  {
    name: "Профиль",
    width: "129px",
    height: "36px",
    route: "/other/profile",
    id: "profile",
  },
  {
    name: "Магазины",
    width: "129px",
    height: "36px",
    route: "/other/shops",
    id: "shop",
  },
  {
    name: "Тарифы",
    width: "129px",
    height: "36px",
    route: "/other/tariffs",
    id: "tariffs",
  },
];

const NavBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeButton, setActiveButton] = useState("Профиль");
  const [isOpenT, setIsOpenT] = useState(false);
  const [hasShops, setHasShops] = useState(false);
  const [userTariff, setUserTariff] = useState(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const { openSettingsModal } = useWidgetSettings();

  // Функция загрузки данных о тарифе
  const fetchTariff = async () => {
    try {
      const token =
        localStorage.getItem("authToken") || localStorage.getItem("token");
      if (!token) return;

      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/tariffs`,
        {
          headers: {
            Authorization: token,
          },
        }
      );

      if (response.data && response.data.user_tariff) {
        setUserTariff(response.data.user_tariff);
      }
    } catch (error) {
      console.error("Ошибка при получении данных о тарифе:", error);
    }
  };

  // Получаем данные о тарифе только на странице тарифов
  useEffect(() => {
    // Выполняем запрос только на странице тарифов
    if (!location.pathname.startsWith("/other/tariffs")) {
      return;
    }

    fetchTariff();
  }, [location.pathname]);

  // Проверяем наличие магазинов
  useEffect(() => {
    const shopsJson = localStorage.getItem("shops");
    const shops = shopsJson ? JSON.parse(shopsJson) : [];
    setHasShops(shops && shops.length > 0);
  }, []);

  // Слушаем изменения localStorage для обновления состояния магазинов
  useEffect(() => {
    const handleStorageChange = () => {
      const shopsJson = localStorage.getItem("shops");
      const shops = shopsJson ? JSON.parse(shopsJson) : [];
      setHasShops(shops && shops.length > 0);
    };

    window.addEventListener("storage", handleStorageChange);
    // Также проверяем при монтировании и периодически
    const interval = setInterval(handleStorageChange, 500);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  // Определяем активную кнопку на основе текущего маршрута
  useEffect(() => {
    const currentRoute = location.pathname;

    // Если защита включена и нет магазинов, всегда показываем кнопки из otherButtons
    if (SHOP_PROTECTION_ENABLED && !hasShops) {
      const activeButtonName =
        otherButtons.find((button) => button.route === currentRoute)?.name ||
        "Профиль";
      setActiveButton(activeButtonName);
      return;
    }

    // Проверяем, находимся ли мы на страницах настроек
    if (currentRoute.includes("/settings/group-details/")) {
      const activeButtonName = "Создание групп";
      setActiveButton(activeButtonName);
    } else if (currentRoute.startsWith("/settings")) {
      const activeButtonName =
        settingsButtons.find((button) => button.route === currentRoute)?.name ||
        "Себестоимость";
      setActiveButton(activeButtonName);
    } else if (currentRoute.startsWith("/other")) {
      const activeButtonName =
        otherButtons.find((button) => button.route === currentRoute)?.name ||
        "Профиль";
      setActiveButton(activeButtonName);
    }
  }, [location.pathname, hasShops]);

  // Отдельный useEffect для сброса артикулов при возврате на основные страницы
  useEffect(() => {
    const currentRoute = location.pathname;
    if (
      !currentRoute.startsWith("/settings") &&
      !currentRoute.includes("/settings/group-details/")
    ) {
      if (typeof setSelectedArticles === "function") {
        setSelectedArticles([]);
      }
    }
  }, [location.pathname]);

  // Обработчик клика по кнопке навигации
  const handleNavigation = (button) => {
    // Сбрасываем выбранные артикулы при переходе в настройки
    if (button.route.startsWith("/settings")) {
      if (typeof setSelectedArticles === "function") {
        setSelectedArticles([]);
      }
    }
    navigate(button.route);
  };

  // Раздельные состояния для FROM и TO
  const [isOpenFrom, setIsOpenFrom] = useState(false);
  const [isOpenTo, setIsOpenTo] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const [fromTime, setFromTime] = useState("00:00");
  const [toTime, setToTime] = useState("00:00");

  // Основное состояние диапазона
  // const [dateRange, setDateRange] = useState(() => {
  //   const from = dayjs().subtract(7, "day");
  //   const to = dayjs();
  //   return [from, to];
  // });
  const { dateRange, setDateRange } = useDateRange();

  // Глобальное состояние выбранных артикулов
  const { selectedArticles, setSelectedArticles } = useArticles();

  // Временные состояния для каждого пикера
  const [tempDateFrom, setTempDateFrom] = useState(
    dateRange[0]?.toDate() || null
  );
  const [tempDateTo, setTempDateTo] = useState(dateRange[1]?.toDate() || null);

  // Обработчики выбора дат
  const handleSelectFrom = (selectedDate) => {
    if (!selectedDate) return;
    const [fh, fm] = fromTime.split(":").map(Number);
    const from = dayjs(selectedDate).hour(fh).minute(fm);

    setTempDateFrom(selectedDate);
    setDateRange([from, dateRange[1]]);
    setIsOpenFrom(false);
  };

  const handleSelectTo = (selectedDate) => {
    if (!selectedDate) return;
    const [th, tm] = toTime.split(":").map(Number);
    const to = dayjs(selectedDate).hour(th).minute(tm);

    setTempDateTo(selectedDate);
    setDateRange([dateRange[0], to]);
    setIsOpenTo(false);
  };

  // Кнопка "Сегодня"
  const handleTodayFrom = () => {
    const today = new Date();
    const [fh, fm] = fromTime.split(":").map(Number);
    const from = dayjs(today).hour(fh).minute(fm);

    setTempDateFrom(today);
    setDateRange([from, dateRange[1]]);
    setIsOpenFrom(false);
  };

  const handleTodayTo = () => {
    const today = new Date();
    const [th, tm] = toTime.split(":").map(Number);
    const to = dayjs(today).hour(th).minute(tm);

    setTempDateTo(today);
    setDateRange([dateRange[0], to]);
    setIsOpenTo(false);
  };

  // Функция сброса даты - устанавливает дату за последнюю неделю
  const handleDateRangeReset = () => {
    const to = dayjs().subtract(1, "day"); // Вчерашний день (исключаем сегодня)
    const from = to.subtract(6, "day"); // Последние 7 дней включая вчера

    setTempDateFrom(from.toDate());
    setTempDateTo(to.toDate());
    setDateRange([from, to]);
  };

  // Функция отмены подписки
  const handleCancelSubscription = async () => {
    if (isCanceling) return;
    try {
      setIsCanceling(true);
      const userInfo = localStorage.getItem("userInfo");
      if (!userInfo) {
        showMessage("error", "Не найден идентификатор пользователя");
        setIsCancelModalOpen(false);
        return;
      }

      const parsed = JSON.parse(userInfo);
      const userId = parsed?.id;

      if (!userId) {
        showMessage("error", "Не найден идентификатор пользователя");
        setIsCancelModalOpen(false);
        return;
      }

      const updatedTariff = await cancelSubscription(userId);
      // API возвращает обновленный тариф пользователя с новым статусом
      // Обновляем состояние данными из ответа API
      setUserTariff(updatedTariff);
      showMessage("success", "Подписка успешно отменена");
      setIsCancelModalOpen(false);

      // Обновляем данные о тарифе с сервера для синхронизации
      // (на случай, если на сервере есть дополнительные изменения)
      await fetchTariff();
    } catch (error) {
      console.error("Ошибка при отмене подписки:", error);
      showMessage(
        "error",
        error?.response?.data?.detail || "Не удалось отменить автопродление"
      );
    } finally {
      setIsCanceling(false);
    }
  };

  return (
    <div className="w-full h-[80px] flex justify-center bg-[#F7F9FD] border-b border-[#DFE5F0]">
      <div
        className={`w-full flex ${
          location.pathname.startsWith("/settings") &&
          "max-[1234px]:flex-col max-[1234px]:items-start max-[1234px]:gap-2"
        } items-center max-[980px]:items-start justify-between max-w-[1369px] max-2xl:px-[48px] max-md:px-[20px]`}
      >
        {(SHOP_PROTECTION_ENABLED && !hasShops) ||
        location.pathname.startsWith("/settings") ||
        location.pathname.startsWith("/other") ? (
          <div className="flex items-center gap-[12px]">
            {SHOP_PROTECTION_ENABLED && !hasShops
              ? otherButtons.map((button) => (
                  <Button
                    key={button.name}
                    name={button.name}
                    width={button.width}
                    height={button.height}
                    isHover={true}
                    isActive={activeButton === button.name}
                    onClick={() => handleNavigation(button)}
                    id={button.id}
                  />
                ))
              : location.pathname.startsWith("/settings")
              ? settingsButtons.map((button) => (
                  <Button
                    key={button.name}
                    name={button.name}
                    width={button.width}
                    height={button.height}
                    adaptive={true}
                    isHover={true}
                    isActive={activeButton === button.name}
                    onClick={() => handleNavigation(button)}
                    className={`settings-button ${button.className}`}
                  />
                ))
              : location.pathname.startsWith("/other")
              ? otherButtons.map((button) => (
                  <Button
                    key={button.name}
                    name={button.name}
                    width={button.width}
                    height={button.height}
                    isHover={true}
                    isActive={activeButton === button.name}
                    onClick={() => handleNavigation(button)}
                    id={button.id}
                  />
                ))
              : null}
          </div>
        ) : null}
        <div className="flex w-full items-center">
          {/* {location.pathname.startsWith("/settings") && (
            <div className="w-full">
              <MultiSelectArticle
                value={selectedArticles}
                width={"303px"}
                onChange={(values) => setSelectedArticles(values)}
                placeholder="Выберите артикулы"
              />
            </div>
          )} */}
          {location.pathname.startsWith("/other/tariffs") && userTariff ? (
            <div className="ml-4" id="admin-tariff-time">
              <div>
                <p className="text-[14px] leading-[18px]">
                  Ваш тариф:{" "}
                  <span className="text-[#3F6BE8] font-medium">
                    {userTariff?.title || "—"}
                  </span>{" "}
                  {(() => {
                    const status = userTariff?.status;

                    // Функция для расчета дней до окончания
                    const getDaysLeftText = (endDate) => {
                      if (!endDate) return null;
                      const end = dayjs(endDate);
                      const now = dayjs();
                      const daysLeft = end.diff(now, "day");

                      if (daysLeft < 0) {
                        return "истекла";
                      } else if (daysLeft === 0) {
                        return "истекает сегодня";
                      } else if (daysLeft === 1) {
                        return "истекает через 1 день";
                      } else if (daysLeft < 5) {
                        return `истекает через ${daysLeft} дня`;
                      } else {
                        return `истекает через ${daysLeft} дней`;
                      }
                    };

                    const daysText = getDaysLeftText(userTariff?.end_date);

                    if (status === "canceled") {
                      return (
                        <span className="text-[#6C7A99] text-[12px]">
                          (отменена, {daysText})
                        </span>
                      );
                    } else if (status === "expired") {
                      return (
                        <span className="text-[#6C7A99] text-[12px]">
                          (истекла)
                        </span>
                      );
                    } else if (status === "paused") {
                      return (
                        <span className="text-[#6C7A99] text-[12px]">
                          (на паузе, {daysText})
                        </span>
                      );
                    } else if (status === "active") {
                      if (daysText) {
                        return (
                          <span className="text-[#6C7A99] text-[12px]">
                            ({daysText})
                          </span>
                        );
                      }
                    }
                    return null;
                  })()}
                </p>
              </div>
              {userTariff?.status !== "canceled" && (
                <p
                  className="underline text-[12px] leading-[18px] text-[#6c7a99] cursor-pointer"
                  onClick={() => setIsCancelModalOpen(true)}
                >
                  Отменить автопродление
                </p>
              )}
            </div>
          ) : (
            <div id="admin-tariff-time"></div>
          )}
          <Modal
            isOpen={isCancelModalOpen}
            onClose={() => setIsCancelModalOpen(false)}
            title="Вы точно хотите отменить автопродление тарифа?"
            className="xl:w-[457px] md:w-[457px] w-[350px]"
          >
            <div className="flex flex-col gap-[20px] mt-[20px]">
              <p className="text-[14px] text-[#1F2A44]">
                Если это сделать, то по окончании активного тарифа,
                автопродление не произойдет и данные в MPpulse будут скрыты
              </p>
              <div className="flex gap-[12px]">
                <Button
                  name="Да"
                  height={36}
                  isHover={true}
                  isActive={true}
                  onClick={handleCancelSubscription}
                  className="text-[12px] w-full"
                />
                <Button
                  name="Нет"
                  height={36}
                  isHover={true}
                  isActive={false}
                  onClick={() => setIsCancelModalOpen(false)}
                  className="text-[12px] w-full"
                />
              </div>
            </div>
          </Modal>
          {(!SHOP_PROTECTION_ENABLED || hasShops) &&
            !location.pathname.startsWith("/settings") &&
            !location.pathname.startsWith("/other") && (
              <div className="flex w-full max-[984px]:flex-col-reverse items-center gap-4">
                {/* <div className="w-full"> */}
                <MultiSelectArticle
                  showPhotos={true}
                  value={selectedArticles}
                  // width={"100%"}
                  onChange={(values) => setSelectedArticles(values)}
                  placeholder="Выберите артикулы"
                  pageId={
                    location.pathname === "/"
                      ? "dashboard"
                      : location.pathname === "/rnp"
                      ? "rnp"
                      : location.pathname === "/advertising"
                      ? "advertising"
                      : "default"
                  }
                />
                {/* </div> */}
                <div className="flex max-[984px]:w-full items-center gap-4">
                  <ExtendedDateRangePicker
                    date={{
                      from: dateRange[0]?.toDate(),
                      to: dateRange[1]?.toDate(),
                    }}
                    setDate={(newRange) => {
                      if (newRange?.from && newRange?.to) {
                        setDateRange([
                          dayjs(newRange.from),
                          dayjs(newRange.to),
                        ]);
                      } else {
                        setDateRange([null, null]);
                      }
                    }}
                    isOpen={isOpen}
                    setIsOpen={setIsOpen}
                    handleDateRangeReset={handleDateRangeReset}
                    disableFutureDates
                    className="!w-[296px] !h-[48px]"
                  />
                  {location.pathname === "/" && (
                    <div
                      className="!w-[171px] flex items-center justify-center gap-[10px] cursor-pointer bg-white rounded-[10px] h-[48px] transition-all duration-300 ease-in-out hover:bg-[#3366FF] group relative filter-widgets-btn-wrapper"
                      onClick={openSettingsModal}
                    >
                      <style>{`
                        .filter-widgets-btn-wrapper:hover svg circle[fill="#3F6BE8"] {
                          fill: white !important;
                          transition: fill 0.3s ease-in-out;
                        }
                        .filter-widgets-btn-wrapper:hover svg circle[stroke="#6C7A99"] {
                          stroke: white !important;
                          transition: stroke 0.3s ease-in-out;
                        }
                        .filter-widgets-btn-wrapper:hover svg rect[fill="#6C7A99"] {
                          fill: white !important;
                          transition: fill 0.3s ease-in-out;
                        }
                      `}</style>
                      <svg
                        width="17"
                        height="16"
                        viewBox="0 0 17 16"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <circle cx="13.5" cy="3.5" r="3.5" fill="#3F6BE8" />
                        <circle cx="3.5" cy="12.5" r="3" stroke="#6C7A99" />
                        <rect
                          y="3"
                          width="8"
                          height="1"
                          rx="0.5"
                          fill="#6C7A99"
                        />
                        <rect
                          x="9"
                          y="12"
                          width="8"
                          height="1"
                          rx="0.5"
                          fill="#6C7A99"
                        />
                      </svg>
                      <p className="text-[14px] text-[#293452] transition-colors duration-300 ease-in-out group-hover:text-white">
                        Фильтр виджетов
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default NavBar;
