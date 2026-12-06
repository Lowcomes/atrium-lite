import { day, uid } from "../shared/format";

export const ROLES = [
  "Директор",
  "Управляющий",
  "Технический специалист",
  "Бухгалтер",
  "Снабжение",
];
export const titles = {
  home: "Обзор",
  buildings: "Объекты",
  rooms: "Помещения",
  tenants: "Арендаторы",
  leases: "Договоры",
  tasks: "Задачи и ремонты",
  requests: "Закупки",
  ledger: "Финансы",
  docs: "Документы",
  staff: "Сотрудники",
  map: "Карта объектов",
  calendar: "Календарь",
  audit: "Журнал действий",
  notifications: "Уведомления",
};
export const labels = {
  buildings: "Объект",
  rooms: "Помещение",
  tenants: "Арендатор",
  leases: "Договор",
  tasks: "Задача",
  requests: "Заявка",
  ledger: "Операция",
  staff: "Сотрудник",
  docs: "Документ",
};
export const entities = [...Object.keys(labels), "notifications", "audit"];
export const condition = ["Хорошее", "Удовлетворительное", "Требует ремонта"];
export const buildStatus = [
  "Сдаётся в аренду",
  "Частично сдается",
  "Используется компанией",
  "Простаивает",
  "Требует ремонта",
  "На реконструкции",
  "Строится",
];
export const lookup = (s, type, id) => s[type]?.find((row) => row.id === id);
export const name = (s, type, id) => lookup(s, type, id)?.name || "—";
export const financial = (role) => role === 0 || role === 3;
export const active = (task) => ["Новая", "В работе"].includes(task.status);
export const overdue = (task) => active(task) && task.due < day();
export const current = (lease) =>
  lease.status !== "Расторгнут" && lease.start <= day() && lease.end >= day();
export const expiring = (lease) => current(lease) && lease.end <= day(30);
export function sumMoney(rows, kind) {
  return (
    rows.reduce(
      (cents, row) =>
        row.kind === kind ? cents + Math.round(row.amount * 100) : cents,
      0,
    ) / 100
  );
}
export function occupancy(rooms) {
  const offline = rooms.filter(
    (room) => room.status === "Вне эксплуатации",
  ).length;
  const available = rooms.length - offline;
  const occupied = rooms.filter((room) =>
    ["Арендуется", "Используется компанией"].includes(room.status),
  ).length;
  return {
    offline,
    occupied,
    available,
    percent: available ? Math.round((occupied * 100) / available) + "%" : "—",
  };
}
export function statusOf(s, t, x) {
  if (t === "leases") {
    if (x.status === "Расторгнут") return x.status;
    return x.start > day()
      ? "Предстоит"
      : x.end < day()
        ? "Истёк"
        : "Действует";
  }
  if (t === "ledger") return x.kind;
  return x.status || x.category;
}
const workspaces = [
  Object.keys(titles),
  [
    "home",
    "buildings",
    "rooms",
    "tasks",
    "requests",
    "docs",
    "map",
    "calendar",
    "staff",
    "notifications",
  ],
  [
    "home",
    "buildings",
    "rooms",
    "tasks",
    "requests",
    "docs",
    "map",
    "calendar",
    "notifications",
  ],
  [
    "home",
    "buildings",
    "rooms",
    "tenants",
    "leases",
    "ledger",
    "docs",
    "map",
    "calendar",
    "notifications",
    "requests",
  ],
  ["home", "requests", "docs", "notifications"],
];
export const allowed = (role, type) => workspaces[role].includes(type);
export function canSee(s, r, t, x) {
  if (!x || !allowed(r, t)) return false;
  if (t === "notifications") return x.to === s.viewer;
  if (r === 0) return true;
  if (t === "docs")
    return (
      x.entity !== "docs" && canSee(s, r, x.entity, lookup(s, x.entity, x.link))
    );
  if (r === 3) return t !== "requests" || x.status === "Закуплено";
  if (r === 4)
    return t === "requests" && ["Согласовано", "Закуплено"].includes(x.status);
  if (r === 1) {
    if (t === "staff") return x.id === s.viewer || x.supervisor === s.viewer;
    return (
      lookup(s, "buildings", t === "buildings" ? x.id : x.building)?.manager ===
      s.viewer
    );
  }
  if (t === "tasks") return x.worker === s.viewer;
  if (t === "requests") return x.author === s.viewer;
  return s.tasks.some(
    (task) =>
      task.worker === s.viewer &&
      (t === "rooms" ? task.room === x.id : task.building === x.id),
  );
}
export const visible = (s, r, t) => s[t].filter((x) => canSee(s, r, t, x));
export function canCreate(r, t) {
  if (!labels[t]) return false;
  if (r === 0 || t === "docs") return true;
  if (r === 1) return ["tasks", "requests", "rooms"].includes(t);
  if (r === 2) return t === "requests";
  return r === 3 && ["ledger", "tenants", "leases"].includes(t);
}
export function canEdit(s, r, t, x) {
  if (!canSee(s, r, t, x) || t === "docs") return false;
  if (t === "requests" && ["Закуплено", "Отменено"].includes(x.status))
    return false;
  if (t === "requests" && r !== 0 && x.author !== s.viewer) return false;
  if (t === "tasks" && !active(x)) return false;
  return canCreate(r, t);
}
export function notices(s, r) {
  return visible(s, r, "notifications").filter((item) =>
    canSee(s, r, item.type, lookup(s, item.type, item.ref)),
  );
}
export function eventList(s, r) {
  const tasks = visible(s, r, "tasks")
    .filter(active)
    .map((x) => ({
      type: "tasks",
      id: x.id,
      key: x.id,
      title: x.name,
      date: x.due,
      label: x.category,
    }));
  const leases = visible(s, r, "leases")
    .filter((x) => x.status !== "Расторгнут")
    .map((x) => ({
      type: "leases",
      id: x.id,
      key: x.id,
      title: x.name,
      date: x.end,
      label: "Окончание аренды",
    }));
  return [...tasks, ...leases];
}
export function notify(s, to, type, row, text) {
  s.notifications.unshift({
    id: uid(),
    to,
    type,
    ref: row.id,
    text,
    title: row.name,
    time: new Date().toISOString(),
    read: false,
  });
}
export function log(s, type, row, action, before, comment = "") {
  const fields = [
    ...new Set([...Object.keys(before || {}), ...Object.keys(row)]),
  ].filter(
    (k) => !["id", "file", "photo"].includes(k) && before?.[k] !== row[k],
  );
  const changes = fields.map((key) => ({
    key,
    old: before?.[key] ?? "",
    value: row[key] ?? "",
  }));
  s.audit.unshift({
    id: uid(),
    type,
    ref: row.id,
    name: row.name,
    by: name(s, "staff", s.viewer),
    actor: s.viewer,
    time: new Date().toISOString(),
    action,
    changes,
    comment,
  });
}
