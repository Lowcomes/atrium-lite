import { uid, day } from "../shared/format";
import {
  canSee,
  canCreate,
  canEdit,
  visible,
  lookup,
  notify,
  log,
  ROLES,
  labels,
  current,
  active,
} from "./model";
import { fields } from "./fields";

export function optionsFor(s, r, field, data) {
  if (field.type === "select")
    return field.options
      .filter(
        (value) =>
          field.key !== "entity" ||
          visible(s, r, value).some(
            (row) =>
              (value === "buildings" ? row.id : row.building) === data.building,
          ),
      )
      .map((value) => ({
        id: value,
        name: field.key === "entity" ? labels[value] : value,
      }));
  const table = field.key === "link" ? data.entity : field.table;
  if (table === "staff") {
    const role = field.key === "worker" ? ROLES[2] : ROLES[1];
    return s.staff.filter(
      (user) =>
        user.status === "Работает" &&
        user.role === role &&
        (r !== 1 || user.supervisor === s.viewer || user.id === s.viewer),
    );
  }
  if (table === "buildings" && field.key !== "link" && r === 4)
    return s.buildings.filter((b) =>
      visible(s, r, "requests").some((q) => q.building === b.id),
    );
  const options = visible(s, r, table).filter((row) => {
    if (table === "buildings")
      return field.key !== "link" || row.id === data.building;
    if (field.key === "request" && row.status !== "Закуплено") return false;
    return !row.building || row.building === data.building;
  });
  if (table === "rooms")
    return options
      .map((room) => ({ ...room, name: room.name + " · " + room.status }))
      .sort(
        (a, b) =>
          Number(b.status === "Свободно") - Number(a.status === "Свободно"),
      );
  return options;
}

export function initialValues(s, r, type, context, original) {
  const building =
    context.building ||
    visible(s, r, "buildings")[0]?.id ||
    visible(s, r, "requests")[0]?.building;
  const data = {
    building,
    lat: 55.75,
    lng: 37.61,
    quantity: 1,
    cost: 0,
    entity: r === 4 ? "requests" : "buildings",
    date: day(),
    due: day(7),
    start: day(),
    end: day(365),
    ...context,
    ...original,
  };
  for (const field of fields[type]) {
    if (
      data[field.key] != null ||
      !field.required ||
      !["select", "ref"].includes(field.type)
    )
      continue;
    data[field.key] = optionsFor(s, r, field, data)[0]?.id || "";
  }
  return data;
}
export function updateField(s, r, type, values, key, value) {
  const next = { ...values, [key]: value };
  if (key === "building") {
    for (const link of ["lease", "request", "room", "task", "link"])
      next[link] = "";
    if (type === "docs")
      next.entity =
        optionsFor(s, r, fields.docs[1], next)[0]?.id || "buildings";
  }
  if (type === "docs" && ["entity", "building"].includes(key))
    next.link = optionsFor(s, r, fields.docs[2], next)[0]?.id || "";
  if (key === "lease" && value) next.request = "";
  if (key === "request" && value) next.lease = "";
  return next;
}

function verify(condition, message) {
  if (!condition) throw Error(message);
}
export function attach(s, r, entity, owner, file, category) {
  if (!file) return;
  verify(canSee(s, r, entity, owner), "Запись недоступна.");
  verify(
    file.size > 0 &&
      file.size <= 15 * 1024 * 1024 &&
      /\.(png|jpe?g|pdf|docx?|xlsx?)$/i.test(file.name),
    "Выберите непустой PDF, Word, Excel, PNG или JPG до 15 МБ.",
  );
  const doc = {
    id: uid(),
    name: file.name,
    entity,
    link: owner.id,
    building: entity === "buildings" ? owner.id : owner.building,
    author: s.viewer,
    category:
      category || (/\.(png|jpe?g)$/i.test(file.name) ? "Фото" : "Документ"),
    date: day(),
    file,
  };
  s.docs.unshift(doc);
  log(s, "docs", doc, "Загружен файл");
  return doc;
}
function checkLease(s, lease) {
  verify(lease.end >= lease.start, "Проверьте даты аренды.");
  if (lease.status === "Расторгнут") return;
  verify(
    !s.leases.some(
      (x) =>
        x.id !== lease.id &&
        x.room === lease.room &&
        x.status !== "Расторгнут" &&
        x.start <= lease.end &&
        x.end >= lease.start,
    ),
    "На эти даты у помещения уже есть договор.",
  );
  verify(
    lookup(s, "rooms", lease.room)?.status !== "Вне эксплуатации",
    "Помещение выведено из эксплуатации.",
  );
}
export function syncRooms(s) {
  for (const room of s.rooms) {
    const lease = s.leases.find((x) => x.room === room.id && current(x));
    if (lease) {
      room.status = "Арендуется";
      room.lease = lease.id;
    } else if (room.lease) {
      room.status = "Свободно";
      delete room.lease;
    }
  }
}

export function saveRecord(s, r, type, values, originalId, file) {
  const prior = lookup(s, type, originalId);
  verify(
    originalId ? canEdit(s, r, type, prior) : canCreate(r, type),
    "Действие недоступно для этой роли.",
  );
  const record = prior
    ? { ...prior }
    : { id: uid(), created: day(), author: s.viewer };
  for (const field of fields[type]) {
    let value = values[field.key] ?? "";
    if (typeof value === "string") value = value.trim();
    verify(
      !field.required || value !== "",
      "Заполните поле «" + field.title + "».",
    );
    if (field.type === "number") {
      value = Number(value);
      verify(
        Number.isFinite(value) && value >= field.min && value <= field.max,
        "Проверьте поле «" + field.title + "».",
      );
    }
    if (["select", "ref"].includes(field.type) && value)
      verify(
        optionsFor(s, r, field, values).some((x) => x.id === value),
        "Проверьте поле «" + field.title + "».",
      );
    record[field.key] = value;
  }
  if (type === "docs") {
    verify(file, "Выберите файл.");
    return attach(
      s,
      r,
      record.entity,
      lookup(s, record.entity, record.link),
      file,
      record.category,
    );
  }
  if (type === "leases") checkLease(s, record);
  if (type === "rooms") {
    verify(
      !s.rooms.some(
        (x) =>
          x.id !== record.id &&
          x.building === record.building &&
          x.name.toLowerCase() === record.name.toLowerCase(),
      ),
      "В здании уже есть такое помещение.",
    );
    verify(
      !prior?.lease || record.status === "Арендуется",
      "Сначала завершите действующий договор.",
    );
  }
  if (
    type === "staff" &&
    prior &&
    (prior.role !== record.role || prior.status !== record.status)
  ) {
    verify(
      prior.persona === undefined &&
        prior.id !== s.viewer &&
        !s.buildings.some((b) => b.manager === prior.id) &&
        !s.tasks.some((x) => x.worker === prior.id && active(x)),
      "Сначала передайте активные работы. Основные профили используются для демонстрации.",
    );
  }
  if (type === "ledger") {
    verify(record.date <= day(), "Укажите дату фактической операции.");
    verify(
      !record.request || !record.lease,
      "Выберите одну связь с договором или закупкой.",
    );
  }
  if (type === "requests") {
    if (!prior) record.status = "Черновик";
    else if (
      prior.status !== "Черновик" &&
      (file ||
        fields.requests.some((f) => (prior[f.key] ?? "") !== record[f.key]))
    )
      record.status = "На согласовании";
  }
  if (type === "tasks" && !prior) record.status = "Новая";
  if (prior) s[type][s[type].indexOf(prior)] = record;
  else s[type].unshift(record);
  if (type === "tasks" && prior?.worker !== record.worker)
    notify(s, record.worker, type, record, "Вам назначена задача");
  if (type === "leases") syncRooms(s);
  if (prior && prior.building !== record.building) {
    for (const doc of s.docs)
      if (doc.entity === type && doc.link === record.id)
        doc.building = record.building;
  }
  log(s, type, record, prior ? "Исправлена запись" : "Создана запись", prior);
  if (file)
    attach(s, r, type, record, file, type === "leases" ? "Договор" : undefined);
  return record;
}

export function actions(s, r, type, row) {
  if (!canSee(s, r, type, row)) return [];
  const list = [];
  const add = (label, status) => list.push({ label, status });
  if (type === "tasks") {
    if (row.status === "Новая") add("Начать работу", "В работе");
    if (row.status === "В работе") add("Завершить задачу", "Выполнена");
    if (active(row) && [0, 1].includes(r)) add("Отменить задачу", "Отменена");
    if (active(row)) add("Комментарий", row.status);
  }
  if (type === "requests") {
    const own = row.author === s.viewer || r === 0;
    if (own && ["Черновик", "Отклонено"].includes(row.status))
      add("На согласование", "На согласовании");
    if (r === 0 && row.status === "На согласовании") {
      add("Согласовать", "Согласовано");
      add("Отклонить", "Отклонено");
    }
    if ([0, 4].includes(r) && row.status === "Согласовано")
      add("Отметить закупку", "Закуплено");
    if (own && !["Закуплено", "Отменено"].includes(row.status))
      add("Отменить заявку", "Отменено");
  }
  return list;
}
export function transition(s, r, type, id, label, comment, cost, file) {
  const row = lookup(s, type, id);
  const action = actions(s, r, type, row).find((x) => x.label === label);
  verify(action, "Статус уже изменился или действие недоступно для этой роли.");
  const before = { ...row };
  if (["Отклонить", "Комментарий"].includes(label))
    verify(comment.trim(), "Напишите комментарий.");
  row.status = action.status;
  if (label === "Завершить задачу") {
    verify(
      Number.isFinite(cost) && cost >= 0,
      "Укажите фактическую стоимость.",
    );
    row.cost = cost;
  }
  if (["Согласовать", "Отклонить"].includes(label))
    notify(s, row.author, type, row, "Решение по закупке · " + row.status);
  log(
    s,
    type,
    row,
    label === "Комментарий" ? label : row.status,
    before,
    comment.trim(),
  );
  if (file) attach(s, r, type, row, file);
}

export function removeRecord(s, r, type, id) {
  const row = lookup(s, type, id);
  verify(r === 0 && row, "Удаление доступно директору.");
  if (type === "requests")
    verify(row.status === "Черновик", "Используйте отмену заявки.");
  if (type === "tasks")
    verify(row.status === "Новая", "Используйте отмену задачи.");
  if (type === "staff")
    verify(
      row.persona === undefined && row.id !== s.viewer,
      "Основные профили нужны для презентации.",
    );
  const related = [
    "building",
    "room",
    "tenant",
    "lease",
    "worker",
    "manager",
    "supervisor",
    "author",
    "task",
    "request",
    "link",
    "staff",
  ];
  for (const list of Object.keys(labels))
    verify(
      !s[list].some((x) => related.some((key) => x[key] === id)),
      "Есть связанные записи. Сначала измените их связь.",
    );
  s[type] = s[type].filter((x) => x.id !== id);
  s.notifications = s.notifications.filter((n) => n.ref !== id && n.to !== id);
  if (type === "leases") syncRooms(s);
  log(s, type, { id, name: row.name }, "Удалена запись", row);
}
