import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { CardBody } from "../../components/CardBody/CardBody";
import UniversalInput from "../../components/UniversalInput/UniversalInput";
import { Link } from "react-router-dom";
import TgBindButton from "../TgButton/TgBindButton";
import { showMessage } from "../../utils/notify";
import { useOnboarding } from "../../hooks/use-onboarding";
import { profileSteps } from "../../config/steps";
import { waitForElement } from "../../utils/wait";
import Loading from "../Loading/Loading";

export const UserDataForm = () => {
  const { start: startOnboarding } = useOnboarding(
    profileSteps,
    "profilePageSteps"
  );

  const [isLinked, setIsLinked] = useState(true);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    telegram: "",
    password: "",
  });
  const [initialData, setInitialData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [editing, setEditing] = useState({
    firstName: false,
    lastName: false,
    phone: false,
  });
  const [errors, setErrors] = useState({
    firstName: "",
    lastName: "",
  });

  // Refs для хранения таймеров автосохранения
  const autoSaveTimers = useRef({
    firstName: null,
    lastName: null,
    phone: null,
  });

  // Ref для хранения актуальных начальных данных
  const initialDataRef = useRef({
    firstName: "",
    lastName: "",
    phone: "",
  });

  // Refs для инпутов, чтобы убирать фокус после автосохранения
  const inputRefs = useRef({
    firstName: null,
    lastName: null,
    phone: null,
  });

  // Флаг для отслеживания программного blur (при автосохранении)
  const isProgrammaticBlur = useRef({
    firstName: false,
    lastName: false,
    phone: false,
  });

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("authToken");
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/v1/users/profile`,
        {
          headers: token ? { Authorization: token } : {},
        }
      );

      const data = response?.data || {};
      const formatTelegram = (raw) => {
        if (!raw) return "";
        const trimmed = String(raw).trim();
        if (/^@\w[\w\d_]*$/.test(trimmed)) return trimmed;
        if (/^id_\d+$/.test(trimmed)) return trimmed.replace(/^id_/, "id");
        if (/^id\d+$/.test(trimmed)) return trimmed;
        if (/^\d+$/.test(trimmed)) return `id${trimmed}`;
        const withoutAt = trimmed.replace(/^@+/, "");
        return withoutAt ? `@${withoutAt}` : "";
      };
      const next = {
        firstName: data.first_name ?? "",
        lastName: data.last_name ?? "",
        email: data.email ?? "",
        phone: data.phone_number ?? "",
        telegram: formatTelegram(data.telegram_login ?? ""),
        password: data.password ?? "",
      };
      setFormData(next);
      const newInitialData = {
        firstName: next.firstName,
        lastName: next.lastName,
        phone: next.phone,
      };
      setInitialData(newInitialData);
      initialDataRef.current = newInitialData;
    } catch (e) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Отдельный useEffect для запуска инструкции при попадании на страницу
  // Проверяем localStorage напрямую, независимо от загрузки данных профиля
  useEffect(() => {
    // Функция для проверки и запуска инструкции
    const checkAndStartOnboarding = () => {
      try {
        const stored = localStorage.getItem("completedSteps");
        const parsed = stored ? JSON.parse(stored) : {};
        const isProfileTutorialCompleted = !!parsed["profilePageSteps"];

        // Если обучение не пройдено, запускаем его
        if (!isProfileTutorialCompleted) {
          const firstStep = profileSteps[0];
          if (!firstStep?.element) return;

          // Используем requestAnimationFrame для гарантии, что DOM готов
          requestAnimationFrame(() => {
            // Проверяем, что элемент уже есть в DOM
            const element = document.querySelector(firstStep.element);
            if (element) {
              // Элемент уже есть, запускаем с небольшой задержкой
              setTimeout(() => {
                startOnboarding();
              }, 200);
            } else {
              // Элемента еще нет, ждем его появления
              waitForElement(firstStep.element, 5000)
                .then(() => {
                  // Дополнительная задержка для гарантии полного рендера
                  requestAnimationFrame(() => {
                    setTimeout(() => {
                      startOnboarding();
                    }, 200);
                  });
                })
                .catch((err) => {
                  console.warn("Onboarding start skipped:", err.message);
                  // Пробуем еще раз через небольшую задержку
                  setTimeout(() => {
                    const retryElement = document.querySelector(
                      firstStep.element
                    );
                    if (retryElement) {
                      startOnboarding();
                    }
                  }, 500);
                });
            }
          });
        }
      } catch (e) {
        console.error("Error checking completedSteps:", e);
      }
    };

    // Запускаем проверку после следующего кадра рендеринга
    requestAnimationFrame(() => {
      checkAndStartOnboarding();
    });

    // Также пробуем запустить через небольшую задержку на случай, если DOM еще не готов
    const timeoutId = setTimeout(() => {
      checkAndStartOnboarding();
    }, 300);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [startOnboarding]);

  const handleInputChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => {
      const newFormData = {
        ...prev,
        [field]: value,
      };

      // Валидация для имени и фамилии
      if (field === "firstName" || field === "lastName") {
        validateName(value, field);
      }

      // Автосохранение через 3 секунды после ввода
      if (field === "firstName" || field === "lastName" || field === "phone") {
        // Очищаем предыдущий таймер
        if (autoSaveTimers.current[field]) {
          clearTimeout(autoSaveTimers.current[field]);
        }

        // Устанавливаем новый таймер с актуальным значением
        autoSaveTimers.current[field] = setTimeout(() => {
          // Используем функциональное обновление для получения актуального значения
          setFormData((currentFormData) => {
            // Получаем актуальное значение из состояния
            const currentValue = currentFormData[field] || "";
            const initialValue = initialDataRef.current[field] || "";

            // Проверяем, есть ли изменения перед сохранением
            if (currentValue !== initialValue) {
              // Вызываем saveField с актуальным значением
              saveFieldWithValue(field, currentValue);
            }
            return currentFormData; // Не изменяем состояние
          });
        }, 2000);
      }

      return newFormData;
    });
  };

  const toggleEdit = (field) => () => {
    const newEditingState = !editing[field];
    setEditing((prev) => ({ ...prev, [field]: newEditingState }));

    // Очищаем ошибки при отмене редактирования
    if (!newEditingState && (field === "firstName" || field === "lastName")) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Обработчик клика на поле для активации редактирования
  const handleFieldClick = (field) => () => {
    if (!editing[field]) {
      setEditing((prev) => ({ ...prev, [field]: true }));
    }
  };

  // Обработчик клика на поле Telegram для привязки
  const handleTelegramClick = async () => {
    // Если Telegram уже привязан, ничего не делаем
    if (formData.telegram) {
      return;
    }

    if (!window.Telegram?.Login) {
      return;
    }

    const sendAuthData = async () => {
      try {
        // Получаем данные Telegram из localStorage
        const telegramData = localStorage.getItem("telegram_auth_data");
        if (!telegramData) {
          return false;
        }

        const userData = JSON.parse(telegramData);
        const token = localStorage.getItem("authToken");
        const BASE = import.meta.env.VITE_BASE_URL;

        await axios.post(`${BASE}/v1/users/bind_login`, userData, {
          headers: token ? { Authorization: token } : {},
        });

        return true;
      } catch (error) {
        const msg =
          error?.response?.data?.detail || error?.response?.data?.message;
        if (msg) showMessage("error", msg);
        return false;
      }
    };

    window.Telegram.Login.auth(
      { bot_id: 8463143691, request_access: true },
      async function (user) {
        if (!user) {
          return;
        }

        // Сначала сохраняем данные Telegram в localStorage
        localStorage.setItem("telegram_auth_data", JSON.stringify(user));

        // Затем отправляем данные на API (беря их из localStorage)
        const authSuccess = await sendAuthData();

        if (authSuccess) {
          showMessage("success", "Telegram успешно привязан");
          await fetchProfile();
        }
      }
    );
  };

  // Обработчик потери фокуса - сохраняем изменения, если они есть
  const handleBlur = (field) => (e) => {
    // Если это программный blur (из-за автосохранения), не обрабатываем
    if (isProgrammaticBlur.current[field]) {
      return;
    }

    // Небольшая задержка, чтобы дать время для клика на кнопку "Сохранить"
    setTimeout(() => {
      // Проверяем, не был ли клик на кнопке сохранения
      const activeElement = document.activeElement;
      const isClickOnSaveButton =
        activeElement?.textContent === "Сохранить" ||
        activeElement?.closest("button")?.textContent === "Сохранить";

      // Если клик был на кнопке сохранения, не обрабатываем (кнопка сама вызовет сохранение)
      if (isClickOnSaveButton) {
        return;
      }

      const currentValue = formData[field] || "";
      const initialValue = initialDataRef.current[field] || "";

      // Очищаем таймер автосохранения, так как сохраняем сразу при потере фокуса
      if (autoSaveTimers.current[field]) {
        clearTimeout(autoSaveTimers.current[field]);
        autoSaveTimers.current[field] = null;
      }

      // Если значение отличается от исходного и есть изменения
      if (currentValue !== initialValue && editing[field]) {
        // Сохраняем изменения
        saveFieldWithValue(field, currentValue);
      } else if (currentValue === initialValue && editing[field]) {
        // Если значение совпадает с исходным, просто выходим из режима редактирования
        setEditing((prev) => ({ ...prev, [field]: false }));

        // Очищаем ошибки
        if (field === "firstName" || field === "lastName") {
          setErrors((prev) => ({ ...prev, [field]: "" }));
        }
      }
    }, 200);
  };

  const hasChanges = (field) => {
    if (!(field in initialDataRef.current)) return false;
    return (formData[field] || "") !== (initialDataRef.current[field] || "");
  };

  const validateName = (value, field) => {
    // Проверка: не содержит пробелы (должна быть первой, чтобы ловить строки из одних пробелов)
    if (value && /\s/.test(value)) {
      const errorMsg = "Не должно содержать пробелы";
      setErrors((prev) => ({ ...prev, [field]: errorMsg }));
      return errorMsg;
    }

    if (!value || value.trim() === "") {
      setErrors((prev) => ({ ...prev, [field]: "" }));
      return null; // Пустое значение допустимо для редактирования
    }

    // Проверка: начинается с большой буквы
    if (!/^[A-ZА-ЯЁ]/.test(value)) {
      const errorMsg = "Должно начинаться с большой буквы";
      setErrors((prev) => ({ ...prev, [field]: errorMsg }));
      return errorMsg;
    }

    // Проверка: только буквы и тире, длина до 30 символов
    if (!/^[A-ZА-ЯЁ][A-Za-zА-Яа-яё-]{0,29}$/.test(value)) {
      const errorMsg =
        value.length > 30
          ? "Максимальная длина 30 символов"
          : "Может содержать только буквы";
      setErrors((prev) => ({ ...prev, [field]: errorMsg }));
      return errorMsg;
    }

    setErrors((prev) => ({ ...prev, [field]: "" }));
    return null;
  };

  const saveFieldWithValue = async (field, value) => {
    // Проверка валидации для имени и фамилии
    if (field === "firstName" || field === "lastName") {
      // Создаем временную функцию валидации без установки ошибок в state
      const validateValue = (val) => {
        if (val && /\s/.test(val)) {
          return "Не должно содержать пробелы";
        }
        if (!val || val.trim() === "") {
          return null; // Пустое значение допустимо
        }
        if (!/^[A-ZА-ЯЁ]/.test(val)) {
          return "Должно начинаться с большой буквы";
        }
        if (!/^[A-ZА-ЯЁ][A-Za-zА-Яа-яё-]{0,29}$/.test(val)) {
          return val.length > 30
            ? "Максимальная длина 30 символов"
            : "Может содержать только буквы";
        }
        return null;
      };

      const errorMsg = validateValue(value);
      if (errorMsg) {
        // Устанавливаем ошибку в state
        setErrors((prev) => ({ ...prev, [field]: errorMsg }));
        showMessage("error", errorMsg);
        return; // Не сохраняем, если есть ошибки валидации
      }
      // Очищаем ошибки, если валидация прошла
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }

    try {
      const token = localStorage.getItem("authToken");
      const bodyMap = {
        firstName: "first_name",
        lastName: "last_name",
        phone: "phone_number",
      };
      const apiKey = bodyMap[field];
      if (!apiKey) return;

      const payload = { [apiKey]: value ?? "" };
      await axios.post(
        `${import.meta.env.VITE_BASE_URL}/v1/users/profile`,
        payload,
        { headers: token ? { Authorization: token } : {} }
      );

      const newInitialValue = value || "";
      setInitialData((prev) => ({ ...prev, [field]: newInitialValue }));
      initialDataRef.current[field] = newInitialValue;
      setFormData((prev) => ({ ...prev, [field]: newInitialValue }));
      setEditing((prev) => ({ ...prev, [field]: false }));
      setErrors((prev) => ({ ...prev, [field]: "" })); // Очищаем ошибки после успешного сохранения
      showMessage("success", "Данные обновлены");

      // Убираем фокус с инпута после автосохранения
      if (inputRefs.current[field]) {
        isProgrammaticBlur.current[field] = true;
        inputRefs.current[field].blur();
        // Сбрасываем флаг после небольшой задержки
        setTimeout(() => {
          isProgrammaticBlur.current[field] = false;
        }, 300);
      }

      // Очищаем таймер автосохранения после успешного сохранения
      if (autoSaveTimers.current[field]) {
        clearTimeout(autoSaveTimers.current[field]);
        autoSaveTimers.current[field] = null;
      }
    } catch (e) {}
  };

  const saveField = async (field) => {
    // Используем текущее значение из formData
    await saveFieldWithValue(field, formData[field]);
  };

  // Очистка таймеров при размонтировании компонента
  useEffect(() => {
    return () => {
      Object.values(autoSaveTimers.current).forEach((timer) => {
        if (timer) clearTimeout(timer);
      });
    };
  }, []);

  if (loading) {
    return <Loading text={"Загрузка профиля..."} />;
  }

  return (
    <CardBody>
      <div className="flex flex-col gap-6">
        <div className="w-full grid grid-cols-1 min-[768px]:grid-cols-2 min-[1000px]:grid-cols-3 gap-4">
          <UniversalInput
            ref={(el) => (inputRefs.current.firstName = el)}
            readonly={!editing.firstName}
            type="name"
            label="Имя"
            placeholder="Введите имя"
            value={formData.firstName}
            onChange={handleInputChange("firstName")}
            onClick={handleFieldClick("firstName")}
            onBlur={handleBlur("firstName")}
            linkState={false}
            rightNode={
              editing.firstName ? (
                hasChanges("firstName") ? (
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] text-[#3F6BE8] leading-[15px]"
                    onClick={() => saveField("firstName")}
                  >
                    Сохранить
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] text-[#6C7A99] leading-[15px]"
                    onClick={toggleEdit("firstName")}
                  >
                    Отмена
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="cursor-pointer text-[12px] text-[#3F6BE8] leading-[15px]"
                  onClick={toggleEdit("firstName")}
                >
                  Изменить
                </button>
              )
            }
          />
          <UniversalInput
            ref={(el) => (inputRefs.current.lastName = el)}
            readonly={!editing.lastName}
            type="surname"
            label="Фамилия"
            placeholder="Введите фамилию"
            value={formData.lastName}
            onChange={handleInputChange("lastName")}
            onClick={handleFieldClick("lastName")}
            onBlur={handleBlur("lastName")}
            linkState={false}
            rightNode={
              editing.lastName ? (
                hasChanges("lastName") ? (
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] text-[#3F6BE8] leading-[15px]"
                    onClick={() => saveField("lastName")}
                  >
                    Сохранить
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] text-[#6C7A99] leading-[15px]"
                    onClick={toggleEdit("lastName")}
                  >
                    Отмена
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="cursor-pointer text-[12px] text-[#3F6BE8] leading-[15px]"
                  onClick={toggleEdit("lastName")}
                >
                  Изменить
                </button>
              )
            }
          />
          <div className="max-[1000px]:hidden">
            <UniversalInput
              readonly
              type="email"
              label="Почта"
              placeholder="Введите email"
              value={formData.email}
              onChange={handleInputChange("email")}
              linkState={true}
              isLinked={Boolean(formData.email)}
            />
          </div>
          <UniversalInput
            readonly
            type="telegram"
            label="Telegram"
            placeholder="Привяжите Telegram"
            value={formData.telegram}
            onChange={handleInputChange("telegram")}
            onClick={!formData.telegram ? handleTelegramClick : undefined}
            linkState={Boolean(formData.telegram)}
            isLinked={true}
            rightNode={
              !formData.telegram ? (
                <TgBindButton onSuccess={fetchProfile} />
              ) : undefined
            }
          />
          <UniversalInput
            ref={(el) => (inputRefs.current.phone = el)}
            readonly={!editing.phone}
            type="phone"
            label="Телефон"
            placeholder="+7 (___) ___-__-__"
            value={formData.phone}
            onChange={handleInputChange("phone")}
            onClick={handleFieldClick("phone")}
            onBlur={handleBlur("phone")}
            linkState={false}
            rightNode={
              editing.phone ? (
                hasChanges("phone") ? (
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] text-[#3F6BE8] leading-[15px]"
                    onClick={() => saveField("phone")}
                  >
                    Сохранить
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] text-[#6C7A99] leading-[15px]"
                    onClick={toggleEdit("phone")}
                  >
                    Отмена
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="cursor-pointer text-[12px] text-[#3F6BE8] leading-[15px]"
                  onClick={toggleEdit("phone")}
                >
                  Изменить
                </button>
              )
            }
          />
          <div className="max-[1000px]:block hidden">
            <UniversalInput
              readonly
              type="email"
              label="Почта"
              placeholder="Введите email"
              value={formData.email}
              onChange={handleInputChange("email")}
              linkState={true}
              isLinked={Boolean(formData.email)}
            />
          </div>
          <UniversalInput
            readonly
            type="password"
            label="Пароль"
            value={formData.password ? "******" : ""}
            onChange={handleInputChange("password")}
            changeBtn
            linkState={false}
            isEmailLinked={Boolean(formData.email)}
            hidePasswordToggle
          />
        </div>
      </div>
    </CardBody>
  );
};
