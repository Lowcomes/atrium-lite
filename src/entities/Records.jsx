import React from "react";
import { ChevronRight } from "lucide-react";
import { useApp, Badge, Empty } from "../shared/ui";
import { fmt, rub, date } from "../shared/format";
import { statusOf, name } from "./model";
export function cellData(s, r, t, x) {
  switch (t) {
    case "buildings":
      return [
        x.name,
        x.address,
        name(s, "staff", x.manager),
        fmt(x.area) + " м²",
        statusOf(s, t, x),
      ];
    case "rooms":
      return [
        x.name,
        name(s, "buildings", x.building),
        x.purpose,
        fmt(x.area) + " м²",
        x.status,
      ];
    case "tenants":
      return [x.name, x.contact, x.phone, x.email, x.status];
    case "leases":
      return [
        x.name,
        name(s, "tenants", x.tenant),
        name(s, "buildings", x.building),
        date(x.end),
        statusOf(s, t, x),
      ];
    case "ledger":
      return [
        x.name,
        name(s, "buildings", x.building),
        date(x.date),
        rub(x.amount),
        x.kind,
      ];
    case "tasks":
      return [
        x.name,
        name(s, "buildings", x.building),
        x.category + " · " + name(s, "staff", x.worker),
        date(x.due),
        x.status,
      ];
    case "requests":
      return [
        x.name,
        name(s, "buildings", x.building),
        x.supplier || "—",
        rub(x.amount),
        x.status,
      ];
    case "staff":
      return [x.name, x.role, x.email || "—", x.phone || "—", x.status];
    case "docs":
      return [
        x.name,
        name(s, "buildings", x.building),
        name(s, "staff", x.author),
        date(x.date),
        x.category,
      ];
    default:
      return [x.name, "", "", "", x.status];
  }
}
export function headers(t) {
  return {
    buildings: ["Объект", "Адрес", "Управляющий", "Площадь", "Статус"],
    rooms: ["Помещение", "Объект", "Назначение", "Площадь", "Статус"],
    tenants: ["Арендатор", "Контактное лицо", "Телефон", "Почта", "Статус"],
    leases: ["Договор", "Арендатор", "Объект", "Окончание", "Статус"],
    ledger: ["Операция", "Объект", "Дата", "Сумма", "Тип"],
    tasks: ["Задача", "Объект", "Тип и исполнитель", "Срок", "Статус"],
    requests: ["Заявка", "Объект", "Поставщик", "Сумма", "Статус"],
    staff: ["Сотрудник", "Роль", "Почта", "Телефон", "Статус"],
    docs: ["Документ", "Объект", "Загрузил", "Дата", "Категория"],
  }[t];
}
export function Records({ type, rows, compact = false }) {
  const { s, r, go } = useApp();
  if (!rows.length)
    return (
      <Empty
        title="Записей не найдено"
        text="Попробуйте изменить фильтры или добавьте запись."
      />
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {headers(type).map((h, i) => (
              <th key={h} className={compact && i === 2 ? "hide-sm" : ""}>
                {h}
              </th>
            ))}
            <th aria-label="Открыть" />
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr
              key={x.id}
              tabIndex={0}
              onClick={() => go(type, x.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") go(type, x.id);
              }}
            >
              {cellData(s, r, type, x).map((v, i) => (
                <td
                  key={i}
                  className={
                    (i === 0 ? "first-cell " : "") +
                    (compact && i === 2 ? "hide-sm" : "")
                  }
                >
                  {i === 4 ? (
                    <Badge value={v} />
                  ) : i === 0 ? (
                    <div className="record-name">
                      {type === "buildings" && (
                        <img src={x.photo || "./media/building-2.jpg"} alt="" />
                      )}
                      {v}
                    </div>
                  ) : (
                    v
                  )}
                </td>
              ))}
              <td>
                <ChevronRight size={14} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
