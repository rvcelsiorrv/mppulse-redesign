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

const buttons = [
  {
    name: "Дашборд",
    width: "126px",
    height: "36px",
    route: "/",
    icon: "dashboard",
  },
  { name: "РНП", width: "79px", height: "36px", route: "/rnp", icon: "rnp" },
  {
    name: "Реклама",
    width: "121px",
    height: "36px",
    route: "/advertising",
    icon: "advertising",
  },
];

const settingsButtons = [
  {
    name: "Себестоимость",
    width: "129px",
    height: "36px",
    route: "/settings/cost-price",
  },
  {
    name: "Операционные расходы",
    width: "189px",
    height: "36px",
    route: "/settings/operating-expenses",
  },
  {
    name: "Налоги",
    width: "147px",
    height: "36px",
    route: "/settings/tax-rate",
  },
  {
    name: "Создание групп",
    width: "131px",
    height: "36px",
    route: "/settings/group-creation",
  },
  {
    name: "Мониторинг артикулов",
    width: "181px",
    height: "36px",
    route: "/settings/article-monitoring",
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

const NavBarMobil = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeButton, setActiveButton] = useState("Профиль");
  const [hasShops, setHasShops] = useState(false);
  const [userTariff, setUserTariff] = useState(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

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
    } else {
      const activeButtonName =
        buttons.find((button) => button.route === currentRoute)?.name ||
        "Дашборд";
      setActiveButton(activeButtonName);
    }
  }, [location.pathname, hasShops]);

  // Обработчик клика по кнопке навигации
  const handleNavigation = (button) => {
    navigate(button.route);
  };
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
    <nav className="w-full flex justify-center bg-white ">
      <div className="w-full grid grid-cols-1 items-center justify-between max-w-[1369px]  ">
        <div
          className={`${
            location.pathname.startsWith("/settings")
              ? "mobile-settings-grid"
              : "flex justify-between items-center gap-[12px] max-md:px-[20px]"
          } ${
            location.pathname.startsWith("/other") && "other-settings-grid"
          } border-b border-[#DFE5F0] py-[10px] px-[20px]`}
        >
          {SHOP_PROTECTION_ENABLED && !hasShops ? (
            <div className="mobile-other-row first-row">
              {otherButtons.map((button) => (
                <Button
                  key={button.name}
                  name={button.name}
                  width={button.width}
                  height={button.height}
                  isHover={true}
                  isActive={activeButton === button.name}
                  onClick={() => handleNavigation(button)}
                  className="other-button"
                  id={button.id}
                />
              ))}
            </div>
          ) : location.pathname.startsWith("/settings") ? (
            <>
              <div className="mobile-settings-row first-row">
                {settingsButtons.slice(0, 2).map((button) => (
                  <Button
                    key={button.name}
                    name={button.name}
                    width={button.width}
                    height={button.height}
                    isHover={true}
                    isActive={activeButton === button.name}
                    onClick={() => handleNavigation(button)}
                    className="settings-button"
                  />
                ))}
              </div>
              <div className="mobile-settings-row second-row">
                {settingsButtons.slice(2, 5).map((button) => (
                  <Button
                    key={button.name}
                    name={button.name}
                    width={button.width}
                    height={button.height}
                    isHover={true}
                    isActive={activeButton === button.name}
                    onClick={() => handleNavigation(button)}
                    className="settings-button"
                  />
                ))}
              </div>
            </>
          ) : location.pathname.startsWith("/other") ? (
            <div className="mobile-other-row first-row">
              {otherButtons.map((button) => (
                <Button
                  key={button.name}
                  name={button.name}
                  width={button.width}
                  height={button.height}
                  isHover={true}
                  isActive={activeButton === button.name}
                  onClick={() => handleNavigation(button)}
                  className="other-button"
                  id={button.id}
                />
              ))}
            </div>
          ) : (
            buttons.map((button) => (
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
            ))
          )}
          {/* {location.pathname.startsWith("/settings") && (
            <div className="w-full">
              <MultiSelectArticle
                value={selectedArticles}
                width={"100%"}
                onChange={(values) => setSelectedArticles(values)}
                placeholder="Выберите артикулы"
                pageId={location.pathname === "/" ? "dashboard" : location.pathname === "/rnp" ? "rnp" : location.pathname === "/advertising" ? "advertising" : "default"}
              />
            </div>
          )} */}
        </div>
        {location.pathname.startsWith("/other/tariffs") && userTariff ? (
          <div
            className="py-[10px] px-[20px] border-b border-[#DFE5F0]"
            id="admin-tariff-time"
          >
            <p className="text-[14px]">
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
          location.pathname.startsWith("/other/tariffs") && (
            <div id="admin-tariff-time"></div>
          )
        )}
        <Modal
          isOpen={isCancelModalOpen}
          onClose={() => setIsCancelModalOpen(false)}
          title="Вы точно хотите отменить автопродление тарифа?"
          className="xl:w-[457px] md:w-[457px] w-[350px]"
        >
          <div className="flex flex-col gap-[20px] mt-[20px]">
            <p className="text-[14px] text-[#1F2A44]">
              Если это сделать, то по окончании активного тарифа, автопродление
              не произойдет и данные в MPpulse будут скрыты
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
            <div
              className="flex max-[650px]:flex-col-reverse justify-start items-center gap-[12px] py-[10px] border-b border-[#DFE5F0] 
          max-md:px-[20px]"
            >
              <div className="w-full">
                <MultiSelectArticle
                  showPhotos={true}
                  value={selectedArticles}
                  width={"100%"}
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
              </div>
              <div className="flex justify-between items-center gap-[6px] max-[711px]:w-[100%]">
                {/* <CustomDateRangePicker
                  date={{ from: dateRange[0]?.toDate() }}
                  tempDateRange={{ from: tempDateFrom }}
                  setTempDateRange={(range) => setTempDateFrom(range?.from)}
                  fromTime={fromTime}
                  setFromTime={setFromTime}
                  toTime={toTime}
                  setToTime={setToTime}
                  isOpen={isOpenFrom}
                  setIsOpen={setIsOpenFrom}
                  defaultStartDate={dateRange[0]?.toDate() || new Date()}
                  onSingleDateSelect={handleSelectFrom}
                  onTodayClick={handleTodayFrom}
                  setDate={setDateRange}
                  singleMode={true}
                  range="from"
                  handleDateRangeReset={handleDateRangeReset}
                />
                <div className="bg-[#CCD6EA] w-[15px] h-[2px]"></div>
                <CustomDateRangePicker
                  date={{ from: dateRange[1]?.toDate() }}
                  tempDateRange={{ from: tempDateTo }}
                  setTempDateRange={(range) => setTempDateTo(range?.from)}
                  fromTime={fromTime}
                  setFromTime={setFromTime}
                  toTime={toTime}
                  setToTime={setToTime}
                  isOpen={isOpenTo}
                  setIsOpen={setIsOpenTo}
                  defaultStartDate={dateRange[1]?.toDate() || new Date()}
                  singleMode={true}
                  onSingleDateSelect={handleSelectTo}
                  onTodayClick={handleTodayTo}
                  setDate={setDateRange}
                  range="to"
                  handleDateRangeReset={handleDateRangeReset}
                /> */}
                <ExtendedDateRangePicker
                  date={{
                    from: dateRange[0]?.toDate(),
                    to: dateRange[1]?.toDate(),
                  }}
                  setDate={(newRange) => {
                    if (newRange?.from && newRange?.to) {
                      setDateRange([dayjs(newRange.from), dayjs(newRange.to)]);
                    } else {
                      setDateRange([null, null]);
                    }
                  }}
                  isOpen={isOpen}
                  setIsOpen={setIsOpen}
                  handleDateRangeReset={handleDateRangeReset}
                  disableFutureDates
                />
              </div>
            </div>
          )}
      </div>
    </nav>
  );
};

export default NavBarMobil;
