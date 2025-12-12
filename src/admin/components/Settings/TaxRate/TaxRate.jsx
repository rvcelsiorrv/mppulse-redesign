import React, { useContext, useEffect, useRef, useState } from "react";
import Selected from "../../Selected";
import { CardBody } from "../../CardBody/CardBody";
import DataTable from "../../DataTable/DataTable";
import Input from "../../Input";
import { getTax } from "./getTax";
import { createdTaxs } from "./createdTaxs";
import { updateTax } from "./updateTax";
import { deleteTax } from "./deleteTax";
import { ShopContext } from "../../../providers/ShopContext";
import { showMessage } from "../../../utils/notify";
import InstructionButton from "../../InstructionButton/InstructionButton";
import Lottie from "lottie-react";
import animationData from "../../../assets/anims/anim170ms.json";

// Функция для получения месяцев по кварталу и позиции
const getMonthForQuarter = (quarter, position) => {
  const months = {
    1: ["Янв", "Фев", "Мар"],
    2: ["Апр", "Май", "Июн"],
    3: ["Июл", "Авг", "Сен"],
    4: ["Окт", "Ноя", "Дек"],
  };
  return months[quarter]?.[position - 1] || "Янв";
};

const getMonthNumbersForQuarter = (quarter) => {
  const start = (quarter - 1) * 3 + 1;
  return [start, start + 1, start + 2];
};

// Базовая структура кварталов
const baseTableData = [
  { id: 1, quarter: 1 },
  { id: 2, quarter: 2 },
  { id: 3, quarter: 3 },
  { id: 4, quarter: 4 },
];

export const TaxRate = () => {
  const [tableData, setTableData] = useState(baseTableData);
  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const userId = userInfo.id;
  const currentYear = String(new Date().getFullYear());
  const [year, setYear] = useState(currentYear);
  const [loading, setLoading] = useState(true);

  const { selectedShop } = useContext(ShopContext);

  const prevValuesRef = useRef({});

  const handleFocus = (rowId, field, value) => {
    prevValuesRef.current[`${rowId}-${field}`] = value;

    // Если значение равно прочерку, очищаем поле
    if (value === "–") {
      handleChange(rowId, field, "");
    }
  };

  // Функция для валидации ввода только цифр
  const handleNumericChange = (rowId, field, value) => {
    // Разрешаем только цифры, точку и запятую, и сразу заменяем запятую на точку
    let numericValue = value.replace(/[^0-9.,]/g, "").replace(",", ".");

    // Проверяем, что значение не превышает 100
    const numValue = parseFloat(numericValue);
    if (!isNaN(numValue) && numValue > 100) {
      // Если значение больше 100, ограничиваем его до 100
      numericValue = "100";
      showMessage("info", "Значение не может быть больше 100");
    }

    handleChange(rowId, field, numericValue);
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const apiData = await getTax(userId, year, selectedShop);
        const monthRates = apiData.reduce((acc, item) => {
          acc[item.month] = item.rate;
          return acc;
        }, {});

        const merged = baseTableData.map((q) => {
          const startMonth = (q.quarter - 1) * 3 + 1;

          const m1 = monthRates[startMonth] ?? "–";
          const m2 = monthRates[startMonth + 1] ?? "–";
          const m3 = monthRates[startMonth + 2] ?? "–";

          const allRates = [m1, m2, m3].map(Number);
          const allNumbers = allRates.every((r) => !isNaN(r));
          const allEqual =
            allNumbers && allRates.every((r) => r === allRates[0]);
          const quarter_rate = allEqual ? allRates[0] : "";

          return {
            id: q.id,
            quarter: q.quarter,
            one_month_rate: m1,
            two_month_rate: m2,
            three_month_rate: m3,
            quarter_rate,
          };
        });

        setTableData(merged);
        prevValuesRef.current = {}; // сбрасываем prevValues при смене магазина
      } catch (error) {
        const errorMessage =
          error.response?.data?.detail ||
          error.message ||
          "Ошибка при загрузке данных";
        showMessage("error", errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, year, selectedShop]);

  const handleChange = (id, field, newValue) => {
    setTableData((prev) =>
      prev.map((row) => {
        if (row.id === id) {
          return { ...row, [field]: newValue, [`prev_${field}`]: row[field] };
        }
        return row;
      })
    );
  };

  const handleQuarterBlur = async (quarter, rateValue) => {
    const months = getMonthNumbersForQuarter(quarter);
    const currentRow = tableData.find((row) => row.quarter === quarter);
    const prevQuarterValue = currentRow?.prev_quarter_rate;

    const monthFields = [
      { month: months[0], field: "one_month_rate" },
      { month: months[1], field: "two_month_rate" },
      { month: months[2], field: "three_month_rate" },
    ];

    // Если поле пустое, удаляем все записи для этого квартала
    // Но только если значение действительно изменилось с непустого на пустое
    if (
      (!rateValue || rateValue === "" || isNaN(rateValue)) &&
      prevQuarterValue &&
      prevQuarterValue !== ""
    ) {
      const existingMonths = [];

      monthFields.forEach(({ month, field }) => {
        const rate = currentRow?.[field];
        if (
          rate !== "–" &&
          rate !== undefined &&
          rate !== null &&
          rate !== ""
        ) {
          existingMonths.push(month);
        }
      });

      if (existingMonths.length > 0) {
        try {
          // Удаляем все существующие записи для квартала
          await Promise.all(
            existingMonths.map((month) =>
              deleteTax(userId, year, month, selectedShop)
            )
          );

          // Обновляем таблицу
          setTableData((prev) =>
            prev.map((row) => {
              if (row.quarter !== quarter) return row;

              const updatedRates = { ...row };
              monthFields.forEach(({ field }) => {
                updatedRates[field] = "–";
              });
              updatedRates.quarter_rate = "";

              return updatedRates;
            })
          );
        } catch (error) {
          const errorMessage =
            error.response?.data?.detail ||
            error.message ||
            "Ошибка при удалении данных";
          showMessage("error", errorMessage);
        }
      }
      return;
    }

    // Если поле пустое, но не было изменено (просто кликнули по пустому полю), просто выходим
    if (!rateValue || rateValue === "" || isNaN(rateValue)) {
      return;
    }

    // Проверяем, что значение не превышает 100
    const numRateValue = parseFloat(String(rateValue).replace(",", "."));
    if (!isNaN(numRateValue) && numRateValue > 100) {
      showMessage("info", "Значение не может быть больше 100");
      // Восстанавливаем предыдущее значение или очищаем поле
      const prevValue = currentRow?.prev_quarter_rate;
      setTableData((prev) =>
        prev.map((row) => {
          if (row.quarter !== quarter) return row;
          return { ...row, quarter_rate: prevValue || "" };
        })
      );
      return;
    }

    const existingMonths = [];
    const missingMonths = [];

    monthFields.forEach(({ month, field }) => {
      const rate = currentRow?.[field];
      if (rate !== "–" && rate !== undefined && rate !== null && rate !== "") {
        existingMonths.push(month);
      } else {
        missingMonths.push(month);
      }
    });

    try {
      const results = [];

      // Сначала обновляем существующие
      if (existingMonths.length > 0) {
        const updated = await Promise.all(
          existingMonths.map((month) =>
            updateTax(userId, year, month, selectedShop, Number(rateValue))
          )
        );
        results.push(...updated);
      }

      // Теперь создаём отсутствующие
      if (missingMonths.length > 0) {
        const newTaxs = missingMonths.map((month) => ({
          user_id: userId,
          year,
          month,
          shop_id: selectedShop,
          rate: Number(rateValue),
        }));

        const created = await createdTaxs(newTaxs);
        if (Array.isArray(created)) {
          results.push(...created);
        }
      }

      // Обновляем таблицу
      setTableData((prev) =>
        prev.map((row) => {
          if (row.quarter !== quarter) return row;

          const updatedRates = { ...row };

          monthFields.forEach(({ month, field }) => {
            const found = results.find((r) => r.month === month);
            if (found) {
              updatedRates[field] = found.rate;
            }
          });

          updatedRates.quarter_rate = Number(rateValue);

          return updatedRates;
        })
      );
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.message ||
        "Ошибка при сохранении данных";
      showMessage("error", errorMessage);
    }
  };

  const handleMonthBlur = async (quarter, position, value, rowId) => {
    const months = getMonthNumbersForQuarter(quarter);
    const month = months[position - 1];
    const field =
      position === 1
        ? "one_month_rate"
        : position === 2
        ? "two_month_rate"
        : "three_month_rate";

    try {
      const prevValue = prevValuesRef.current[`${rowId}-${field}`];
      const isCreate =
        prevValue === "–" || prevValue === undefined || prevValue === null;

      // Если поле пустое и ранее было значение (не прочерк), удаляем запись
      // Но только если значение действительно изменилось с непустого на пустое
      if (
        (!value || value === "") &&
        !isCreate &&
        prevValue &&
        prevValue !== "–"
      ) {
        try {
          await deleteTax(userId, year, month, selectedShop);

          // Обновляем таблицу после удаления
          setTableData((prev) =>
            prev.map((row) => {
              if (row.quarter !== quarter) return row;

              const updatedRow = { ...row, [field]: "–" };

              const { one_month_rate, two_month_rate, three_month_rate } =
                updatedRow;

              // Проверяем: все три месяца равны числам?
              const allRates = [
                one_month_rate,
                two_month_rate,
                three_month_rate,
              ].map(Number);
              const allNumbers = allRates.every((r) => !isNaN(r));
              const allEqual =
                allNumbers && allRates.every((r) => r === allRates[0]);

              updatedRow.quarter_rate = allEqual ? allRates[0] : "";

              return updatedRow;
            })
          );
        } catch (error) {
          const errorMessage =
            error.response?.data?.detail ||
            error.message ||
            "Ошибка при удалении данных";
          showMessage("error", errorMessage);
        }
        return;
      }

      // Если поле пустое и это было создание, просто выходим
      if (!value || value === "" || isNaN(value)) return;

      // Проверяем, что значение не превышает 100
      const numValue = parseFloat(String(value).replace(",", "."));
      if (!isNaN(numValue) && numValue > 100) {
        showMessage("info", "Значение не может быть больше 100");
        // Восстанавливаем предыдущее значение или прочерк
        setTableData((prev) =>
          prev.map((row) => {
            if (row.quarter !== quarter) return row;
            const restoredValue =
              prevValue && prevValue !== "–" ? prevValue : "–";
            return { ...row, [field]: restoredValue };
          })
        );
        return;
      }

      let response;

      // Создание или обновление
      if (isCreate) {
        const newTax = [
          {
            user_id: userId,
            year: year,
            shop_id: selectedShop,
            month,
            rate: Number(value),
          },
        ];
        const result = await createdTaxs(newTax);
        response = Array.isArray(result) ? result[0] : result;
      } else {
        response = await updateTax(
          userId,
          year,
          month,
          selectedShop,
          Number(value)
        );
      }

      if (!response || response.rate === undefined) return;

      // Обновляем месячный и квартальный rate
      setTableData((prev) =>
        prev.map((row) => {
          if (row.quarter !== quarter) return row;

          const updatedRow = { ...row, [field]: response.rate };

          const { one_month_rate, two_month_rate, three_month_rate } =
            updatedRow;

          // Проверяем: все три месяца равны числам?
          const allRates = [
            one_month_rate,
            two_month_rate,
            three_month_rate,
          ].map(Number);
          const allNumbers = allRates.every((r) => !isNaN(r));
          const allEqual =
            allNumbers && allRates.every((r) => r === allRates[0]);

          updatedRow.quarter_rate = allEqual ? allRates[0] : "";

          return updatedRow;
        })
      );
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.message ||
        "Ошибка при сохранении данных";
      showMessage("error", errorMessage);
    }
  };

  const columns = [
    {
      key: "quarter",
      titleCentered: false,
      title: (
        <div className="text-[12px] font-bold text-[#6C7A99] flex items-center justify-center h-[35px] pl-[22px]">
          Квартал, %
        </div>
      ),
      cellClassName: "w-[250px] md:w-[300px]",
      render: (value, row) => (
        <div className="h-[50px] text-[12px] flex items-center gap-10 pl-[26px]">
          <div className="flex items-center gap-1 min-w-[60px] font-bold text-[#1F2A44]">
            <p>{value}</p>
            <p>квартал</p>
          </div>
          <Input
            className="w-[84px] h-[30px]"
            quarterShow
            value={row.quarter_rate}
            onChange={(e) =>
              handleNumericChange(row.id, "quarter_rate", e.target.value)
            }
            onBlur={(e) => handleQuarterBlur(row.quarter, e.target.value)}
          />
        </div>
      ),
    },
    {
      key: "one_month_rate",
      titleCentered: false,
      title: <div className="text-[12px] font-bold text-[#6C7A99]">1 мес</div>,
      // cellClassName: "w-1/4 !px-[14px] max-md:w-[100px]",
      render: (value, row) => (
        <div className="h-[60.7px] !flex !items-center !justify-start text-[12px]">
          <div>
            <Input
              className="w-[84px] h-[30px]"
              quarterShow
              quarter={getMonthForQuarter(row.quarter, 1)}
              value={value}
              onFocus={() => handleFocus(row.id, "one_month_rate", value)}
              onChange={(e) =>
                handleNumericChange(row.id, "one_month_rate", e.target.value)
              }
              onBlur={(e) =>
                handleMonthBlur(row.quarter, 1, e.target.value, row.id)
              }
            />
          </div>
        </div>
      ),
    },
    {
      key: "two_month_rate",
      titleCentered: false,
      title: <div className="text-[12px] font-bold text-[#6C7A99]">2 мес</div>,
      // cellClassName: "w-1/4 !px-[14px] max-md:w-[100px]",
      render: (value, row) => (
        <div className="h-[60.7px] !flex !items-center !justify-start text-[12px]">
          <div>
            <Input
              className="w-[84px] h-[30px]"
              quarterShow
              quarter={getMonthForQuarter(row.quarter, 2)}
              value={value}
              onFocus={() => handleFocus(row.id, "two_month_rate", value)}
              onChange={(e) =>
                handleNumericChange(row.id, "two_month_rate", e.target.value)
              }
              onBlur={(e) =>
                handleMonthBlur(row.quarter, 2, e.target.value, row.id)
              }
            />
          </div>
        </div>
      ),
    },
    {
      key: "three_month_rate",
      titleCentered: false,
      title: <div className="text-[12px] font-bold text-[#6C7A99]">3 мес</div>,
      // cellClassName: "w-1/4 !px-[14px] max-md:w-[100px]",
      render: (value, row) => (
        <div className="h-[60.7px] !flex !items-center !justify-start text-[12px]">
          <div>
            <Input
              className="w-[84px] h-[30px]"
              quarterShow
              quarter={getMonthForQuarter(row.quarter, 3)}
              value={value}
              onFocus={() => handleFocus(row.id, "three_month_rate", value)}
              onChange={(e) =>
                handleNumericChange(row.id, "three_month_rate", e.target.value)
              }
              onBlur={(e) =>
                handleMonthBlur(row.quarter, 3, e.target.value, row.id)
              }
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <CardBody className="py-5">
        <div className="flex flex-row-reverse items-center gap-2 mb-[15px]">
          <Selected
            options={[currentYear]}
            value={year}
            width="84px"
            isMainSelectNotSecondary={true}
          />
          <InstructionButton
            className="max-[410px]:w-full block max-[1300px]:!hidden"
            style={{ height: "36px" }}
          />
        </div>
        {loading ? (
          <div
            className="flex flex-col items-center justify-center gap-2"
            style={{ height: "316px" }}
          >
            <Lottie
              animationData={animationData}
              loop={true}
              style={{ width: 50, height: 50 }}
            />
            <div className="text-[#6C7A99]">Загрузка данных...</div>
          </div>
        ) : (
          <div className="">
            <DataTable
              data={tableData}
              columns={columns}
              className=""
              height="316px"
            />
          </div>
        )}
      </CardBody>
    </div>
  );
};
