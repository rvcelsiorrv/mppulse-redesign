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
  // BigChart имеет независимое состояние сворачивания
  const [isBigChartCollapsed, setIsBigChartCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_BIGCHART, false)
  );
  // LineChart и ActivityChart сворачиваются вместе
  const [isSmallChartsCollapsed, setIsSmallChartsCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.DASHBOARD_SMALL_CHARTS, false)
  );

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.DASHBOARD_BIGCHART, isBigChartCollapsed);
  }, [isBigChartCollapsed]);

  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.DASHBOARD_SMALL_CHARTS, isSmallChartsCollapsed);
  }, [isSmallChartsCollapsed]);

  return (
    <main className="w-full h-full flex justify-center items-center bg-[#E9EEF5] overflow-x-hidden">
      <div
        className="w-full flex flex-col gap-8 mt-8 items-center justify-center max-w-[1369px] mb-[80px] 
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
        <div className="w-full min-w-0">
          <BigChart
            selectedArticle={selectedArticles}
            startDate={dateRange[0]?.format("YYYY-MM-DD")}
            endDate={dateRange[1]?.format("YYYY-MM-DD")}
            collapsed={isBigChartCollapsed}
            onToggleCollapse={() => setIsBigChartCollapsed(!isBigChartCollapsed)}
            allowMultipleMetrics={true}
            useIndependentYAxes={false}
          />
        </div>
        <div className="w-full flex items-center gap-6">
          <div className="w-1/2">
            <ActivityChart
              chartTitle="Топ 5 товаров по прибыли"
              startDate={dateRange[0]?.format("YYYY-MM-DD")}
              endDate={dateRange[1]?.format("YYYY-MM-DD")}
              link={"top-products"}
              collapsed={isSmallChartsCollapsed}
              onToggleCollapse={() => setIsSmallChartsCollapsed(!isSmallChartsCollapsed)}
            />
          </div>
          <div className="w-1/2">
            <LineChart
              startDate={dateRange[0]?.format("YYYY-MM-DD")}
              endDate={dateRange[1]?.format("YYYY-MM-DD")}
              collapsed={isSmallChartsCollapsed}
              onToggleCollapse={() => setIsSmallChartsCollapsed(!isSmallChartsCollapsed)}
            />
          </div>
        </div>
        <div className="w-full min-w-0">
          <DashboardTable
            startDate={dateRange[0]?.format("YYYY-MM-DD")}
            endDate={dateRange[1]?.format("YYYY-MM-DD")}
          />
        </div>
        <div className="w-full min-w-0">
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
