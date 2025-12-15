import BigChart from "../../components/BigChart/BigChart";
import LineChart from "../../components/SmallChart/LineChart";
import ActivityChart from "../../components/SmallChart/ActivityChart";
import CardList from "../../components/CardList";
import MultiSelectArticle from "../../components/MultiSelectArticle/MultiSelectArticle";
import { DashboardTable } from "../../components/DashboardTable/DashboardTable";
import { ArticlesTable } from "../../components/ArticlesTable/ArticlesTable";
// import LottieAnimations from "../../components/LottieAnimations/LottieAnimations";
import { useViewport } from "../../hooks/use-viewport";
import { useEffect, useState } from "react";
import axios from "axios";
import { useDateRange } from "../../providers/DateRangeContext";
import { useArticles } from "../../providers/ArticlesContext";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";

const Home = () => {
  const [_, width] = useViewport();
  const [articles, setArticles] = useState([]);
  const { selectedArticles, setSelectedArticles } = useArticles();
  const { dateRange } = useDateRange();

  // Загружаем состояние из localStorage при монтировании
  const [isChartsCollapsed, setIsChartsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_BIGCHART, false)
  );
  const [isBigChartCollapsed, setIsBigChartCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_BIGCHART, false)
  );
  const [isActivityChartCollapsed, setIsActivityChartCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_ACTIVITYCHART, false)
  );

  // Определяем, когда графики отображаются в столбик (на экранах меньше 1400px)
  const isVerticalLayout = width < 1400;

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    if (!isVerticalLayout) {
      setCollapseState(COLLAPSE_KEYS.DASHBOARD_BIGCHART, isChartsCollapsed);
      setCollapseState(
        COLLAPSE_KEYS.DASHBOARD_ACTIVITYCHART,
        isChartsCollapsed
      );
    }
  }, [isChartsCollapsed, isVerticalLayout]);

  useEffect(() => {
    if (isVerticalLayout) {
      setCollapseState(COLLAPSE_KEYS.DASHBOARD_BIGCHART, isBigChartCollapsed);
    }
  }, [isBigChartCollapsed, isVerticalLayout]);

  useEffect(() => {
    if (isVerticalLayout) {
      setCollapseState(
        COLLAPSE_KEYS.DASHBOARD_ACTIVITYCHART,
        isActivityChartCollapsed
      );
    }
  }, [isActivityChartCollapsed, isVerticalLayout]);

  return (
    <main className="w-full h-full flex justify-center items-center bg-[#E9EEF5] overflow-x-hidden">
      <div
        className="w-full flex flex-col items-center justify-center max-w-[1369px] mb-[80px] 
        max-2xl:px-[48px]
        max-md:px-[20px]
        max-sm:px-5
      "
      >
        {/* <div className="w-full flex items-center gap-[12px] mt-[19px]">
          <div>
            <p className="text-[14px] text-[#1F2A44] leading-[20px]">
              Артикулы:{" "}
            </p>
          </div>
          <div className="w-full">
            <MultiSelectArticle
              value={selectedArticles}
              width={"300px"}
              onChange={(values) => setSelectedArticles(values)}
              placeholder="Выберите артикулы"
            />
          </div>
        </div> */}
        <CardList
          selectedArticle={selectedArticles}
          startDate={dateRange[0]?.format("YYYY-MM-DD")}
          endDate={dateRange[1]?.format("YYYY-MM-DD")}
        />
        {/* <LottieAnimations /> */}
        <div className="w-full max-w-[1369px] flex justify-center gap-6 max-[1400px]:w-full max-sm:w-full">
          <div className="w-full flex flex-col gap-6 min-w-0">
            {/* min-[360px]:w-[350px] min-[768px]:w-[672px] min-[1600px]:w-[1020px] */}
            <div className="min-[1600px]:w-[1020px] max-[1680px]:w-full max-sm:w-full min-w-0">
              {/* <BigChart
                selectedArticle={selectedArticles}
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
              /> */}
            </div>
            {/* gap-6 max-[768px]:gap-[42px] min-[360px]:flex min-[360px]:flex-col min-[768px]:flex-row min-[1600px]:hidden */}
            <div
              className="min-[1400px]:hidden
            "
            >
              <ActivityChart
                chartTitle="Топ 5 товаров по прибыли"
                startDate={dateRange[0]?.format("YYYY-MM-DD")}
                endDate={dateRange[1]?.format("YYYY-MM-DD")}
                link={"top-products"}
                collapsed={
                  isVerticalLayout
                    ? isActivityChartCollapsed
                    : isChartsCollapsed
                }
                onToggleCollapse={() =>
                  isVerticalLayout
                    ? setIsActivityChartCollapsed(!isActivityChartCollapsed)
                    : setIsChartsCollapsed(!isChartsCollapsed)
                }
              />
              {/* min-[360px]:w-[350px] min-[768px]:w-[324px] min-[1600px]:w-[324px] */}
              {/* <div className="h-auto min-[1600px]:w-[324px]">
                <LineChart
                  startDate={dateRange[0]?.format("YYYY-MM-DD")}
                  endDate={dateRange[1]?.format("YYYY-MM-DD")}
                />
              </div> */}
            </div>
            {/* min-[360px]:w-[350px] min-[768px]:w-[672px] min-[1600px]:w-[1020px] */}
            {/* <div className="min-[1600px]:w-[1020px] min-w-0">
              <DashboardTable
                startDate={dateRange[0]?.format("YYYY-MM-DD")}
                endDate={dateRange[1]?.format("YYYY-MM-DD")}
              />
            </div> */}
          </div>
          {/* flex flex-col gap-[40px] min-[360px]:hidden min-[1600px]:flex */}
          <div className="flex flex-col gap-5 min-[1600px]:flex max-[1400px]:hidden ">
            <ActivityChart
              chartTitle="Топ 5 товаров по прибыли"
              startDate={dateRange[0]?.format("YYYY-MM-DD")}
              endDate={dateRange[1]?.format("YYYY-MM-DD")}
              link={"top-products"}
              collapsed={isChartsCollapsed}
              onToggleCollapse={() => setIsChartsCollapsed(!isChartsCollapsed)}
            />
          </div>
        </div>
        <div className="w-full min-w-0 mt-6">
          <DashboardTable
            startDate={dateRange[0]?.format("YYYY-MM-DD")}
            endDate={dateRange[1]?.format("YYYY-MM-DD")}
          />
        </div>
        <div className="w-full min-w-0 mt-6">
          <ArticlesTable
            startDate={dateRange[0]?.format("YYYY-MM-DD")}
            endDate={dateRange[1]?.format("YYYY-MM-DD")}
          />
        </div>
      </div>
    </main>
  );
};

export default Home;
