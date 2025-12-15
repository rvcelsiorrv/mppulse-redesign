import Selected from "../../components/Selected";
import { RnpTable } from "../../components/RnpTable/RnpTable";
import { useArticles } from "../../hooks/use-articles";
import BigChart from "../../components/BigChart/BigChart";
import { useDateRange } from "../../providers/DateRangeContext";
import { useArticles as useArticlesContext } from "../../providers/ArticlesContext";
import { useState, useEffect } from "react";
import {
  getCollapseState,
  setCollapseState,
  COLLAPSE_KEYS,
} from "../../utils/collapseState";

export const RnpPage = () => {
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;
  const { dateRange } = useDateRange();
  const { selectedArticles } = useArticlesContext();

  const {
    vendorCodes,
    selectedArticleCode,
    setSelectedArticleCode,
    selectedArticle,
  } = useArticles(userId);

  // Загружаем состояние из localStorage при монтировании
  const [isBigChartCollapsed, setIsBigChartCollapsed] = useState(() =>
    getCollapseState(COLLAPSE_KEYS.RNP_BIGCHART, false)
  );

  // Сохраняем состояние в localStorage при изменении
  useEffect(() => {
    setCollapseState(COLLAPSE_KEYS.RNP_BIGCHART, isBigChartCollapsed);
  }, [isBigChartCollapsed]);

  return (
    <main className="flex flex-col mx-auto gap-6 max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px] pt-[18px] pb-[80px]">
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
      <RnpTable sku={selectedArticle?.sku} />
      <div className="w-full min-w-0">
        <BigChart
          selectedArticle={
            selectedArticles && selectedArticles.length > 0
              ? selectedArticles
              : undefined
          }
          startDate={dateRange[0]?.format("YYYY-MM-DD")}
          endDate={dateRange[1]?.format("YYYY-MM-DD")}
          collapsed={isBigChartCollapsed}
          onToggleCollapse={() => setIsBigChartCollapsed(!isBigChartCollapsed)}
          allowMultipleMetrics={true}
          useIndependentYAxes={false}
        />
      </div>
    </main>
  );
};
