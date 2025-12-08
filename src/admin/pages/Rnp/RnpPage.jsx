import Selected from "../../components/Selected";
import { RnpTable } from "../../components/RnpTable/RnpTable";
import { useArticles } from "../../hooks/use-articles";

export const RnpPage = () => {
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;

  const {
    vendorCodes,
    selectedArticleCode,
    setSelectedArticleCode,
    selectedArticle,
  } = useArticles(userId);

  return (
    <main className="flex flex-col mx-auto gap-5 max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px] pt-[18px]">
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
    </main>
  );
};
