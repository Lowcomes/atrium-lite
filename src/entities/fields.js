import { ROLES, condition, buildStatus } from "./model";
const input = (key, title, type = "text", required = true) => ({
  key,
  title,
  type,
  required,
});
const select = (key, title, options) => ({
  ...input(key, title, "select"),
  options,
});
const reference = (key, title, table, required = true) => ({
  ...input(key, title, "ref", required),
  table,
});
const number = (key, title, min = 0, max = 99999999999, step = 0.01) => ({
  ...input(key, title, "number"),
  min,
  max,
  step,
});
const building = reference("building", "Объект", "buildings");
const title = input("name", "Название");
const notes = input("description", "Описание", "textarea", false);
const amount = number("amount", "Сумма, ₽", 0.01);
const email = input("email", "Электронная почта", "email", false);
const phone = input("phone", "Телефон", "tel", false);
export const fields = {
  buildings: [
    title,
    input("address", "Адрес"),
    number("area", "Общая площадь, м²", 0.01),
    number("floors", "Этажность", 1, 250, 1),
    reference("manager", "Управляющий", "staff"),
    select("status", "Статус", buildStatus),
    select("condition", "Состояние", condition),
    number("lat", "Широта", -85, 85, 0.000001),
    number("lng", "Долгота", -180, 180, 0.000001),
    notes,
  ],
  rooms: [
    input("name", "Номер или название"),
    building,
    number("floor", "Этаж", -10, 250, 1),
    number("area", "Площадь, м²", 0.01),
    select("purpose", "Назначение", [
      "Офис",
      "Магазин",
      "Торговый зал",
      "Склад",
      "Производство",
      "Другое",
    ]),
    select("status", "Статус", [
      "Свободно",
      "Арендуется",
      "Используется компанией",
      "Вне эксплуатации",
    ]),
    input("features", "Характеристики", "textarea", false),
  ],
  tenants: [
    input("name", "Организация или ФИО"),
    input("contact", "Контактное лицо"),
    phone,
    email,
    input("address", "Адрес", "text", false),
    select("status", "Статус", ["Активен", "Архив"]),
  ],
  leases: [
    input("name", "Номер договора"),
    building,
    reference("room", "Помещение", "rooms"),
    reference("tenant", "Арендатор", "tenants"),
    input("start", "Начало аренды", "date"),
    input("end", "Окончание аренды", "date"),
    number("rate", "Аренда в месяц, ₽", 0.01),
    select("status", "Статус", ["Действует", "Расторгнут"]),
  ],
  tasks: [
    input("name", "Название задачи"),
    building,
    reference("room", "Помещение", "rooms", false),
    select("category", "Тип", ["Поручение", "Ремонт", "Обслуживание"]),
    reference("worker", "Исполнитель", "staff"),
    input("due", "Срок", "date"),
    select("priority", "Приоритет", ["Обычный", "Высокий", "Низкий"]),
    number("cost", "Фактическая стоимость, ₽"),
    notes,
  ],
  requests: [
    input("name", "Название закупки"),
    building,
    number("quantity", "Количество", 0.01),
    select("unit", "Единица", ["шт.", "м", "м²", "м³", "кг", "компл.", "усл."]),
    amount,
    input("supplier", "Поставщик"),
    reference("task", "Связанная задача", "tasks", false),
    notes,
  ],
  ledger: [
    select("kind", "Тип операции", ["Доход", "Расход"]),
    building,
    input("name", "Назначение"),
    input("date", "Дата операции", "date"),
    amount,
    input("category", "Категория"),
    reference("lease", "Договор", "leases", false),
    reference("request", "Закупка", "requests", false),
  ],
  staff: [
    input("name", "Имя и фамилия"),
    select("role", "Роль", ROLES),
    email,
    phone,
    reference("supervisor", "Руководитель", "staff", false),
    select("status", "Статус", ["Работает", "Неактивен"]),
  ],
  docs: [
    building,
    select("entity", "Связать с", [
      "buildings",
      "rooms",
      "tasks",
      "requests",
      "leases",
      "ledger",
    ]),
    reference("link", "Запись", "buildings"),
    select("category", "Категория", [
      "Документ",
      "Фото",
      "Договор",
      "Акт",
      "Накладная",
      "Счёт",
    ]),
  ],
};
export const fieldNames = Object.fromEntries(
  Object.values(fields)
    .flat()
    .map((f) => [f.key, f.title]),
);
Object.assign(fieldNames, {
  name: "Название",
  status: "Статус",
  author: "Инициатор",
  created: "Создано",
  link: "Связь",
  category: "Категория",
  date: "Дата",
  cost: "Фактическая стоимость, ₽",
});
