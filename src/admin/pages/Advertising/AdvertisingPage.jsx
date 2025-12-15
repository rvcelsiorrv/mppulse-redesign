import React, {
  useContext,
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from "react";
import Selected from "../../components/Selected";
import { RnpTable } from "../../components/RnpTable/RnpTable";
import AdvertisingTable from "../../components/AdvertisingTable/AdvertisingTable";
import { getAdverts } from "./getAdverts";
import { ShopContext } from "../../providers/ShopContext";
import LineChart from "../../components/SmallChart/LineChart";
import ActivityChart from "../../components/SmallChart/ActivityChart";
import { DashboardTable } from "../../components/DashboardTable/DashboardTable";
import BigChart from "../../components/BigChart/BigChart";
import { useDateRange } from "../../providers/DateRangeContext";
import { useArticles } from "../../providers/ArticlesContext";
import { showMessage } from "../../utils/notify.js";
import { useViewport } from "../../hooks/use-viewport";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";
import BestTargetClustersTable from "../../components/BestTargetClustersTable/BestTargetClustersTable";

export const AdvertisingPage = () => {
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;
  const { selectedShop } = useContext(ShopContext);
  const { dateRange } = useDateRange();
  const { selectedArticles } = useArticles();
  const [_, width] = useViewport();

  // Загружаем состояние из localStorage при монтировании
  const [isChartsCollapsed, setIsChartsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.ADVERTISING_BIGCHART, false)
  );
  const [isBigChartCollapsed, setIsBigChartCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.ADVERTISING_BIGCHART, false)
  );
  const [isActivityChartCollapsed, setIsActivityChartCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.ADVERTISING_ACTIVITYCHART, false)
  );

  // Определяем, когда графики отображаются в столбик (на экранах меньше 1400px)
  const isVerticalLayout = width < 1400;

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    if (!isVerticalLayout) {
      setCollapseState(COLLAPSE_KEYS.ADVERTISING_BIGCHART, isChartsCollapsed);
      setCollapseState(
        COLLAPSE_KEYS.ADVERTISING_ACTIVITYCHART,
        isChartsCollapsed
      );
    }
  }, [isChartsCollapsed, isVerticalLayout]);

  useEffect(() => {
    if (isVerticalLayout) {
      setCollapseState(COLLAPSE_KEYS.ADVERTISING_BIGCHART, isBigChartCollapsed);
    }
  }, [isBigChartCollapsed, isVerticalLayout]);

  useEffect(() => {
    if (isVerticalLayout) {
      setCollapseState(
        COLLAPSE_KEYS.ADVERTISING_ACTIVITYCHART,
        isActivityChartCollapsed
      );
    }
  }, [isActivityChartCollapsed, isVerticalLayout]);

  // Стабилизируем selectedArticles для предотвращения лишних запросов
  const stableSelectedArticles = useMemo(() => {
    if (!Array.isArray(selectedArticles)) return [];
    return [...selectedArticles].sort();
  }, [selectedArticles]);

  const [dataAdverts, setDataAdverts] = useState([]);
  const debounceTimerRef = useRef(null);
  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: "asc",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Получаем стабильные строковые значения дат
  const startDate = dateRange[0]?.format("YYYY-MM-DD");
  const endDate = dateRange[1]?.format("YYYY-MM-DD");

  useEffect(() => {
    // Проверяем, что даты загружены
    if (!startDate || !endDate) {
      setLoading(false);
      return;
    }

    // Очищаем предыдущий таймер
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    let isCancelled = false;

    const fetchData = async () => {
      // Логируем информацию перед вызовом getAdverts
      console.log(
        "=== РЕКЛАМА: AdvertisingPage - ПЕРЕД ВЫЗОВОМ getAdverts ==="
      );
      console.log("📊 Страница: AdvertisingPage");
      console.log("📥 selectedArticles из контекста:", selectedArticles);
      console.log("📥 stableSelectedArticles:", stableSelectedArticles);
      console.log("📅 Даты:", { startDate, endDate });
      console.log("🏪 Магазин:", selectedShop);
      console.log("==========================================");
      setLoading(true);
      setError(null);

      try {
        const data = await getAdverts({
          user_id: userId,
          shop_id: selectedShop,
          start_date: startDate,
          end_date: endDate,
          selectedArticle:
            stableSelectedArticles.length > 0
              ? stableSelectedArticles
              : undefined,
          filter_colum: sortConfig.key || undefined,
          filter_type: sortConfig.direction || undefined,
        });
        if (!isCancelled) {
          setDataAdverts(data);
        }
      } catch (fetchError) {
        if (isCancelled) {
          return;
        }
        const message =
          fetchError?.response?.data?.message ||
          fetchError?.message ||
          "Не удалось загрузить данные рекламной таблицы.";
        setError(message);
        showMessage("error", message);
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    // Добавляем дебаунсинг для запросов
    debounceTimerRef.current = setTimeout(() => {
      fetchData();
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      isCancelled = true;
    };
  }, [
    userId,
    selectedShop,
    startDate,
    endDate,
    stableSelectedArticles,
    sortConfig.key,
    sortConfig.direction,
  ]);

  const handleSortChange = useCallback((columnKey, direction) => {
    setSortConfig({ key: columnKey, direction });
  }, []);

  return (
    <main className="flex flex-col mx-auto gap-5 max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px] pt-[18px] pb-[80px]">
      {/* <div className="w-full flex items-center gap-[12px] mt-[19px]">
        <div>
          <p className="text-[14px] text-[#1F2A44] leading-[20px]">
            Артикулы:{" "}
          </p>
        </div>
        <div className="flex min-sm:w-[153px] max-sm:w-full">
          <Selected
            value={selectedArticleCode}
            options={vendorCodes}
            onChange={(value) => setSelectedArticleCode(value)}
            isMainSelectNotSecondary={true}
          />
        </div>
      </div> */}
      <div className="w-full max-w-[1369px] flex justify-center gap-6 max-[1400px]:w-full max-sm:w-full">
        <div className="w-full flex flex-col gap-6 min-w-0">
          <div className="min-[1600px]:w-[1020px] max-[1680px]:w-full max-sm:w-full min-w-0">
            <BigChart
              selectedArticle={
                stableSelectedArticles.length > 0
                  ? stableSelectedArticles
                  : undefined
              }
              startDate={dateRange[0]?.format("YYYY-MM-DD")}
              endDate={dateRange[1]?.format("YYYY-MM-DD")}
              collapsed={
                isVerticalLayout ? isBigChartCollapsed : isChartsCollapsed
              }
              onToggleCollapse={() =>
                isVerticalLayout
                  ? setIsBigChartCollapsed(!isBigChartCollapsed)
                  : setIsChartsCollapsed(!isChartsCollapsed)
              }
              allowMultipleMetrics={false}
              useIndependentYAxes={false}
            />
          </div>
          <div
            className="grid grid-cols-1 gap-6 min-[1400px]:hidden
            max-md:grid max-md:grid-cols-1
            "
          >
            <ActivityChart
              chartTitle="Топ 5 товаров по трафику"
              link={"top-by-traffic"}
              collapsed={
                isVerticalLayout ? isActivityChartCollapsed : isChartsCollapsed
              }
              onToggleCollapse={() =>
                isVerticalLayout
                  ? setIsActivityChartCollapsed(!isActivityChartCollapsed)
                  : setIsChartsCollapsed(!isChartsCollapsed)
              }
            />
            {/* <div className="h-auto min-[1600px]:w-[324px]">
              <LineChart
              // startDate={dateRange[0]?.format("YYYY-MM-DD")}
              // endDate={dateRange[1]?.format("YYYY-MM-DD")}
              />
            </div> */}
          </div>
        </div>
        {/* flex flex-col gap-[40px] min-[360px]:hidden min-[1600px]:flex */}
        <div className=" flex flex-col gap-6 min-[1600px]:flex max-[1400px]:hidden ">
          <ActivityChart
            chartTitle="Топ 5 товаров по трафику"
            link={"top-by-traffic"}
            collapsed={isChartsCollapsed}
            onToggleCollapse={() => setIsChartsCollapsed(!isChartsCollapsed)}
          />
        </div>
      </div>
      <AdvertisingTable
        dataAdverts={dataAdverts}
        onSortChange={handleSortChange}
        loading={loading}
        error={error}
      />
      <BestTargetClustersTable />
    </main>
  );
};
