import React, { useEffect, useState } from "react";
import { StoreManagement } from "../../components/Shops/StoreManagement";
import { showMessage } from "../../utils/notify";
import { getShops } from "../../api/getShops";
import Loading from "../../components/Loading/Loading";

export const ShopsPage = () => {
  const [shopsData, setShopsData] = useState(null);
  const [canAddShop, setCanAddShop] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchShops = async () => {
      try {
        setLoading(true);
        const data = await getShops();
        setShopsData(data.shops);
        setCanAddShop(data.canAddShop);
      } catch (err) {
        console.error("Error loading shops:", err);
        setError(err);
        showMessage("error", "Не удалось загрузить магазины");
      } finally {
        setLoading(false);
      }
    };

    fetchShops();
  }, []);

  if (loading) {
    return <Loading text={"Загрузка магазинов..."} />;
  }

  if (error || !shopsData) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-red-500">Не удалось загрузить магазины</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StoreManagement initialShopsData={shopsData} canAddShop={canAddShop} />
    </div>
  );
};
