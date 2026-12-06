import React from "react";
import { useApp, Empty } from "../shared/ui";
import { fieldNames } from "./fields";
import { labels, name } from "./model";
function value(s, key, item) {
  if (item === "") return "—";
  const table = {
    building: "buildings",
    worker: "staff",
    manager: "staff",
    author: "staff",
    tenant: "tenants",
    room: "rooms",
    request: "requests",
    task: "tasks",
    lease: "leases",
    supervisor: "staff",
  }[key];
  return table ? name(s, table, item) : String(item);
}
export default function History({ rows }) {
  const { s } = useApp();
  return rows.length ? (
    <div className="timeline">
      {rows.map((entry) => (
        <div key={entry.id}>
          <i />
          <section>
            <b>
              {entry.action} · {entry.name}
            </b>
            <small>
              {entry.by} · {new Date(entry.time).toLocaleString("ru-RU")} ·{" "}
              {labels[entry.type]}
            </small>
            {entry.comment && <p>{entry.comment}</p>}
            {entry.changes.length > 0 && (
              <details>
                <summary>Изменения</summary>
                {entry.changes.map(({ key, old, value: next }) => (
                  <p key={key}>
                    {fieldNames[key] || key} · {value(s, key, old)} →{" "}
                    {value(s, key, next)}
                  </p>
                ))}
              </details>
            )}
          </section>
        </div>
      ))}
    </div>
  ) : (
    <Empty
      title="История пока пуста"
      text="Здесь появятся действия с этой записью."
    />
  );
}
