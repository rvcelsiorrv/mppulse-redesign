export const profileSteps = [
  {
    element: "#profile-user-form",
    popover: {
      // title: "Заголовок",
      description: "Заполните данные профиля",
      side: "bottom",
      align: "start",
    },
    redirect: "/other/shops",
  },
];

export const shopsSteps = [
  {
    element: "#add-shop-admin",
    popover: {
      // title: "Заголовок",
      description: "Добавьте ваш магазин",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: "#api-key-admin",
    popover: {
      // title: "Заголовок",
      description:
        "Вставьте или введите ключ Вашего магазина и нажмите сохранить",
      side: "bottom",
      align: "start",
    },
  },
];

export const tableSteps = [
  {
    element: "#id-column-0",
    popover: {
      // title: "Заголовок",
      description: "Название вашего магазина",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: "#id-column-1",
    popover: {
      // title: "Заголовок",
      description: "Обороты магазина собираются в течение часа",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: "#id-column-2",
    popover: {
      // title: "Заголовок",
      description: "Количество менеджеров привязанных к магазину",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: "#id-column-3",
    popover: {
      description:
        "Статус вашего API ключа, для корректной работы сервиса все галочки должны быть зелеными",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: "#id-column-9",
    popover: {
      description: "Действия с магазином",
      side: "bottom",
      align: "start",
    },
  },
];

export const tariffSteps = [
  {
    element: getTariffElementSelector(),
    popover: {
      // title: "Заголовок",
      description: "Выберите тариф",
      side: "bottom",
      align: "start",
    },
    onHighlighted: () => {
      const active = document.querySelector(".driver-active-element");
      if (active) {
        active.classList.remove("driver-active-element");
      }
    },
  },
  {
    element: "#admin-tariff-time",
    popover: {
      // title: "Заголовок",
      description: "Здесь будет отображаться срок действия Вашего тарифа",
      side: "bottom",
      align: "start",
    },
  },
];

export function getTariffElementSelector() {
  if (window.innerWidth <= 768) {
    return ".tariff-admin-mobile-0";
  } else if (window.innerWidth > 768 && window.innerWidth < 1400) {
    return ".tariff-admin-pad-1";
  } else {
    return ".tariff-admin-mobile-1";
  }
}
