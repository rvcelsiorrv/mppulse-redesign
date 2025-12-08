import { useEffect, useRef, useState } from "react";
import { ReactSpreadsheetImport } from "react-spreadsheet-import";
import { ChakraProvider, extendTheme } from "@chakra-ui/react";

const translationsRU = {
  uploadStep: {
    title: "Загрузите файл",
    manifestTitle: "Мы ожидаем такие данные:",
    manifestDescription:
      "(На следующих шагах можно переименовать или скрыть столбцы)",
    maxRecordsExceeded: (maxRecords) =>
      `Слишком много строк. Допустимо до ${maxRecords}`,
    dropzone: {
      title: "Загрузите файл в формате .xlsx, .xls или .csv",
      errorToastDescription: "загрузка отклонена",
      activeDropzoneTitle: "Перетащите файл сюда...",
      buttonTitle: "Выбрать файл",
      loadingTitle: "Обработка...",
    },
    selectSheet: {
      title: "Выберите лист",
      nextButtonTitle: "Далее",
      backButtonTitle: "Назад",
    },
  },
  selectHeaderStep: {
    title: "Выберите строку заголовков",
    nextButtonTitle: "Далее",
    backButtonTitle: "Назад",
  },
  matchColumnsStep: {
    title: "Сопоставьте столбцы",
    nextButtonTitle: "Далее",
    backButtonTitle: "Назад",
    userTableTitle: "Ваша таблица",
    templateTitle: "Будет записано в",
    selectPlaceholder: "Выберите...",
    ignoredColumnText: "Столбец игнорируется",
    subSelectPlaceholder: "Выберите...",
    matchDropdownTitle: "Сопоставить",
    unmatched: "Не сопоставлено",
    duplicateColumnWarningTitle: "Другой столбец не выбран",
    duplicateColumnWarningDescription: "Столбцы не должны повторяться",
  },
  validationStep: {
    title: "Проверьте данные",
    nextButtonTitle: "Подтвердить",
    backButtonTitle: "Назад",
    noRowsMessage: "Данные не найдены",
    noRowsMessageWhenFiltered: "Нет строк с ошибками",
    discardButtonTitle: "Удалить выбранные строки",
    filterSwitchTitle: "Показывать только строки с ошибками",
  },
  alerts: {
    confirmClose: {
      headerTitle: "Выйти из импорта",
      bodyText: "Вы уверены? Текущие изменения не сохранятся.",
      cancelButtonTitle: "Отмена",
      exitButtonTitle: "Выйти",
    },
    submitIncomplete: {
      headerTitle: "Обнаружены ошибки",
      bodyText:
        "Некоторые строки всё ещё содержат ошибки. При отправке они будут пропущены.",
      bodyTextSubmitForbidden: "Некоторые строки всё ещё содержат ошибки.",
      cancelButtonTitle: "Отмена",
      finishButtonTitle: "Отправить",
    },
    submitError: {
      title: "Ошибка",
      defaultMessage: "Произошла ошибка при отправке данных",
    },
    unmatchedRequiredFields: {
      headerTitle: "Не все столбцы сопоставлены",
      bodyText:
        "Есть обязательные столбцы без сопоставления или они игнорируются. Продолжить?",
      listTitle: "Столбцы без сопоставления:",
      cancelButtonTitle: "Отмена",
      continueButtonTitle: "Продолжить",
    },
    toast: {
      error: "Ошибка",
    },
  },
};

function CostPriceExcelImport({ autoOpen = false, onClose, onDatesRequest }) {
  const [isImportOpen, setImportOpen] = useState(autoOpen);
  const [fields, setFields] = useState([]);
  const [fieldsError, setFieldsError] = useState(null);
  const [allCostFulfillmentPairs, setAllCostFulfillmentPairs] = useState([]);
  const awaitingDatesRef = useRef(false);

  useEffect(() => {
    const loadFields = async () => {
      setFieldsError(null);

      try {
        const response = await fetch(
          `${import.meta.env.VITE_BASE_URL}/excel/cost_prices/columns`
        );

        if (!response.ok) {
          throw new Error(`Ошибка загрузки полей: ${response.status}`);
        }

        const data = await response.json();

        const baseGroups = data.reduce((acc, { column, ru, en, map }) => {
          const label = ru ?? en ?? column;
          const count = Number(map) > 1 ? Number(map) : 1;

          if (!acc[column]) {
            acc[column] = Array.from({ length: count }, (_, index) => ({
              label: `${label}${count > 1 ? ` ${index + 1}` : ""}`,
              key: count > 1 ? `${column}_${index + 1}` : column,
              alternateMatches: [ru, en].filter(Boolean),
              fieldType: { type: "input" },
            }));
          }

          return acc;
        }, {});

        const generatedFields = [];

        const orderedStart = ["sku", "vendor_code", "sizes", "barcode"];
        const orderedEnd = ["is_default"];

        orderedStart.forEach((column) => {
          if (baseGroups[column]) {
            generatedFields.push(...baseGroups[column]);
            delete baseGroups[column];
          }
        });

        const costFields = baseGroups.cost_price ?? [];
        const fulfillmentFields = baseGroups.ff ?? [];

        const maxCostFulfillmentLength = Math.max(
          costFields.length,
          fulfillmentFields.length
        );

        const pairs = [];

        for (let index = 0; index < maxCostFulfillmentLength; index += 1) {
          const costField = costFields[index] ?? null;
          const fulfillmentField = fulfillmentFields[index] ?? null;

          if (costField) {
            generatedFields.push(costField);
          }

          if (fulfillmentField) {
            generatedFields.push(fulfillmentField);
          }

          if (costField || fulfillmentField) {
            pairs.push({
              id: `pair-${index}`,
              cost: costField,
              fulfillment: fulfillmentField,
            });
          }
        }

        delete baseGroups.cost_price;
        delete baseGroups.ff;

        orderedEnd.forEach((column) => {
          if (baseGroups[column]) {
            generatedFields.push(...baseGroups[column]);
            delete baseGroups[column];
          }
        });

        Object.values(baseGroups).forEach((group) => {
          generatedFields.push(...group);
        });

        setFields(generatedFields);
        setAllCostFulfillmentPairs(pairs);
      } catch (error) {
        setFieldsError(error instanceof Error ? error.message : String(error));
      }
    };

    loadFields();
  }, []);

  useEffect(() => {
    if (autoOpen) {
      setImportOpen(true);
    }
  }, [autoOpen]);

  useEffect(() => {
    return () => {
      awaitingDatesRef.current = false;
    };
  }, []);

  const handleClose = () => {
    setImportOpen(false);
    if (awaitingDatesRef.current) {
      return;
    }
    if (onClose) {
      onClose();
    }
  };

  const handleSubmit = (result) => {
    setImportOpen(false);

    const {
      all = [],
      invalidData = [],
      validData = [],
      ...restResult
    } = result;

    console.log("Результаты импорта:", { all, invalidData, validData });

    if (Object.keys(restResult).length > 0) {
      console.log("Дополнительные данные импорта:", restResult);
    }

    const hasValue = (item, key) => {
      if (!key) {
        return false;
      }

      const value = item?.[key];
      return !(value === undefined || value === null || value === "");
    };

    const mergedRows = all.length > 0 ? all : validData;

    const selectedPairs =
      allCostFulfillmentPairs.length > 0
        ? allCostFulfillmentPairs.filter(({ cost, fulfillment }) => {
            const hasCost = cost
              ? mergedRows.some((row) => hasValue(row, cost.key))
              : false;
            const hasFulfillment = fulfillment
              ? mergedRows.some((row) => hasValue(row, fulfillment.key))
              : false;
            return hasCost || hasFulfillment;
          })
        : [];

    const finalPairs =
      selectedPairs.length > 0 ? selectedPairs : allCostFulfillmentPairs;

    const hasDatesHandler = typeof onDatesRequest === "function";

    awaitingDatesRef.current = hasDatesHandler;

    if (hasDatesHandler) {
      onDatesRequest({
        pairs: finalPairs,
        importResult: result,
      });
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <>
      {fieldsError && (
        <p role="alert">
          Не удалось загрузить конфигурацию полей: {fieldsError}
        </p>
      )}

      {/* <ChakraProvider resetCSS={false} theme={theme}> */}
      <ReactSpreadsheetImport
        // resetCSS={false}
        isOpen={isImportOpen}
        onClose={handleClose}
        onSubmit={handleSubmit}
        fields={fields}
        translations={translationsRU}
        customTheme={{
          colors: {
            rsi: {
              50: "#e8efff",
              100: "#c9d8ff",
              200: "#a9c0ff",
              300: "#88a8fa",
              400: "#668ff2",
              500: "#3f6be8", // основной акцент
              600: "#3256c0",
              700: "#274299",
              800: "#1b2e73",
              900: "#101c4d",
            },
          },
          components: {
            Modal: {
              baseStyle: {
                dialog: {
                  maxW: "660px",
                  w: "70vw",
                },
              },
            },
            Button: {
              defaultProps: {
                colorScheme: "rsi",
              },
            },
            MatchIcon: {
              baseStyle: () => ({
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                borderWidth: "2px",
                bg: "background",
                borderColor: "rsi.400",
                color: "background",
                transitionDuration: "ultra-fast",
                _highlighted: {
                  bg: "rsi.500",
                  borderColor: "rsi.500",
                },
              }),
              defaultProps: {
                size: "md",
                colorScheme: "rsi",
              },
            },
            UploadStep: {
              baseStyle: {
                tableWrapper: {
                  maxH: "90px", // опционально
                },
              },
            },
          },
        }}
      />
      {/* </ChakraProvider> */}
    </>
  );
}

export default CostPriceExcelImport;
