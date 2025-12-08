import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import CostPriceExcelImport from "./CostPriceExcelImport";
import CostPriceDatesModal from "./CostPriceDatesModal";

export default function CostPriceExcelImportWrapper({ onClose }) {
  const [portalContainer, setPortalContainer] = useState(null);
  const [dateModalData, setDateModalData] = useState(null);
  const [isImportVisible, setImportVisible] = useState(true);

  useEffect(() => {
    const div = document.createElement("div");
    div.id = "rsi-portal";
    document.body.appendChild(div);
    setPortalContainer(div);

    return () => {
      document.body.removeChild(div);
    };
  }, []);

  if (!portalContainer) return null;

  const handleImportClose = () => {
    setImportVisible(false);
    if (!dateModalData && onClose) {
      onClose();
    }
  };

  const handleDatesRequest = (data) => {
    setDateModalData(data);
    setImportVisible(false);
  };

  const handleDatesCancel = () => {
    setDateModalData(null);
    if (onClose) {
      onClose();
    }
  };

  const handleDatesComplete = () => {
    setDateModalData(null);
    if (onClose) {
      onClose();
    }
  };

  return createPortal(
    <>
      {isImportVisible && (
        <CostPriceExcelImport
          autoOpen
          onClose={handleImportClose}
          onDatesRequest={handleDatesRequest}
        />
      )}
      {dateModalData && (
        <CostPriceDatesModal
          pairs={dateModalData.pairs}
          importResult={dateModalData.importResult}
          onCancel={handleDatesCancel}
          onComplete={handleDatesComplete}
        />
      )}
    </>,
    portalContainer
  );
}
