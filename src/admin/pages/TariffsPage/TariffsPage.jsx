import React, { useEffect, useState } from "react";
import { CardBody } from "../../components/CardBody/CardBody";
import { TariffsCardMain } from "./Tariffs/TariffsCardMain";
import { getTariffs } from "../../api/getTariffs";
import Loading from "../../components/Loading/Loading";
import { showMessage } from "../../utils/notify";
import { useOnboarding } from "../../hooks/use-onboarding";
import { tariffSteps } from "../../config/steps";
import { waitForElement } from "../../utils/wait";
import { useViewport } from "../../hooks/use-viewport";

export const TariffsPage = () => {
  const [tariffsData, setTariffsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { start: startOnboarding } = useOnboarding(tariffSteps, "tariffSteps");
  const size = useViewport();

  useEffect(() => {
    const fetchTariffs = async () => {
      try {
        setLoading(true);
        const data = await getTariffs();
        setTariffsData(data);
      } catch (err) {
        console.error("Error loading tariffs:", err);
        setError(err);
        showMessage("error", "Не удалось загрузить тарифы");
      } finally {
        setLoading(false);
      }
    };

    fetchTariffs();
  }, []);

  useEffect(() => {
    if (!tariffsData) return;

    const firstStep = tariffSteps[0];
    if (!firstStep?.element) return;

    waitForElement(firstStep.element, 5000)
      .then(() => {
        startOnboarding();
      })
      .catch((err) => {
        console.warn("Onboarding start skipped:", err.message);
      });
  }, [tariffsData, startOnboarding]);

  if (loading) {
    return <Loading text={"Загрузка тарифов..."} />;
  }

  if (error || !tariffsData) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-red-500">Не удалось загрузить тарифы</p>
      </div>
    );
  }

  return (
    <div>
      {size[1] >= 890 && (
        <CardBody className={"max-[890px]:hidden block mb-[18px]"}>
          <TariffsCardMain tariffsData={tariffsData} />
        </CardBody>
      )}
      {size[1] < 890 && (
        <div className="max-[890px]:block hidden mb-[18px]">
          <TariffsCardMain tariffsData={tariffsData} />
        </div>
      )}
    </div>
  );
};
