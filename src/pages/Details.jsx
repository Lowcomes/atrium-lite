import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Download,
  Pencil,
  Trash2,
  MapPin,
} from "lucide-react";
import { useApp, PageTop, Empty, Badge, download } from "../shared/ui";
import { fields } from "../entities/fields";
import {
  canSee,
  allowed,
  canEdit,
  canCreate,
  name,
  lookup,
  visible,
  titles,
  labels,
  statusOf,
  financial,
} from "../entities/model";
import { actions } from "../entities/operations";
import { Records } from "../entities/Records";
import History from "../entities/History";
import { fmt, rub, date } from "../shared/format";
const tabs = {
  buildings: ["rooms", "leases", "tasks", "requests", "ledger", "docs"],
  rooms: ["leases", "tasks", "docs"],
  tenants: ["leases"],
  leases: ["ledger", "docs"],
  tasks: ["requests", "docs"],
  requests: ["ledger", "docs"],
  staff: ["tasks"],
  ledger: ["docs"],
  docs: [],
};
const links = {
  buildings: "building",
  rooms: "room",
  tenants: "tenant",
  leases: "lease",
  tasks: "task",
  requests: "request",
  staff: "worker",
};
function related(s, r, type, id, sub) {
  return visible(s, r, sub).filter((x) =>
    sub === "docs" && type !== "buildings"
      ? x.entity === type && x.link === id
      : x[links[type]] === id,
  );
}
function Attachment({ row }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (
      !row.file ||
      !["image/png", "image/jpeg", "application/pdf"].includes(row.file.type)
    )
      return;
    const url = URL.createObjectURL(row.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [row]);
  return (
    <section className="panel decision">
      {row.file?.type === "application/pdf" ? (
        <iframe title={row.name} className="pdf-preview" src={preview} />
      ) : (
        (preview || row.url) && (
          <img
            className="detail-photo"
            src={preview || row.url}
            alt={row.name}
          />
        )
      )}
      {row.file && <p>{fmt(Math.ceil(row.file.size / 1024))} КБ</p>}
      {row.file ? (
        <button
          className="btn secondary"
          onClick={() => download(row.name, row.file)}
        >
          <Download size={15} /> Скачать
        </button>
      ) : (
        <a className="btn secondary" href={row.url} download={row.name}>
          <Download size={15} /> Скачать
        </a>
      )}
    </section>
  );
}
export default function Details({ type, id }) {
  const { s, r, go, modal } = useApp();
  const [tab, setTab] = useState("overview");
  const x = lookup(s, type, id);
  if (!canSee(s, r, type, x))
    return (
      <Empty
        title="Запись недоступна"
        text="Вернитесь в реестр и выберите доступную запись."
      />
    );
  const choices = actions(s, r, type, x);
  const relatedTabs = tabs[type].filter((key) => allowed(r, key));
  const events = s.audit.filter((e) => e.type === type && e.ref === id);
  const building = type === "buildings" ? id : x.building;
  const context = { ...(building ? { building } : {}), [links[type]]: id };
  if (type === "requests")
    Object.assign(context, {
      kind: "Расход",
      category: "Закупка",
      amount: x.amount,
      name: x.name,
    });
  const canAdd = canCreate(r, tab) && type !== "staff";
  const mayAdd =
    canAdd &&
    (type !== "requests" || tab !== "ledger" || x.status === "Закуплено") &&
    !(tab === "docs" && type === "requests" && x.status === "Согласовано");
  const mayRemove =
    r === 0 &&
    (type !== "requests" || x.status === "Черновик") &&
    (type !== "tasks" || x.status === "Новая") &&
    (type !== "staff" || x.persona === undefined);
  const showHistory = type !== "docs";
  function format(field) {
    const value = x[field.key];
    if (field.type === "ref") {
      const table = field.key === "link" ? x.entity : field.table;
      const display = name(s, table, value);
      return canSee(s, r, table, lookup(s, table, value)) ? (
        <button className="plain" onClick={() => go(table, value)}>
          {display}
          <ArrowRight size={13} />
        </button>
      ) : (
        display
      );
    }
    if (field.key === "entity") return labels[value];
    if (field.type === "date") return date(value);
    if (field.type === "number")
      return field.title.includes("₽") ? rub(value) : fmt(value);
    return value;
  }
  return (
    <>
      <button className="back" onClick={() => go(type)}>
        <ArrowLeft size={15} />
        {titles[type]}
      </button>
      <PageTop
        title={x.name}
        hint={
          type === "buildings"
            ? x.address
            : building
              ? name(s, "buildings", building)
              : labels[type]
        }
      >
        {canEdit(s, r, type, x) && (
          <button
            className="btn secondary"
            onClick={() => modal({ kind: "edit", type, id })}
          >
            <Pencil size={15} />
            Изменить
          </button>
        )}
        {mayRemove && (
          <button
            className="iconbtn"
            aria-label="Удалить"
            onClick={() =>
              modal({ kind: "decision", type, id, action: "Удалить" })
            }
          >
            <Trash2 size={16} />
          </button>
        )}
      </PageTop>
      <div className="detail-strip">
        <Badge value={statusOf(s, type, x)} />
        {x.author && <span>Создал · {name(s, "staff", x.author)}</span>}
        {x.created && <span>{date(x.created)}</span>}
        {type === "buildings" && (
          <button
            className="plain"
            onClick={() => go("map", "", { building: id })}
          >
            <MapPin size={15} />
            На карте
          </button>
        )}
      </div>
      <div className="workflow-actions">
        {choices.map((a, i) => (
          <button
            key={a.label}
            className={"btn " + (i ? "secondary" : "primary")}
            onClick={() =>
              modal({ kind: "decision", type, id, action: a.label })
            }
          >
            {a.label}
          </button>
        ))}
        {type === "tasks" && canCreate(r, "requests") && (
          <button
            className="btn secondary"
            onClick={() =>
              modal({
                kind: "edit",
                type: "requests",
                context: { building, task: id },
              })
            }
          >
            <Plus size={15} />
            Заявка на закупку
          </button>
        )}
        {type === "requests" &&
          x.status === "Закуплено" &&
          financial(r) &&
          !s.ledger.some((v) => v.request === id) && (
            <button
              className="btn primary"
              onClick={() => modal({ kind: "edit", type: "ledger", context })}
            >
              Внести расход
            </button>
          )}
      </div>
      <div className="tabs">
        {["overview", ...relatedTabs, ...(showHistory ? ["history"] : [])].map(
          (key) => (
            <button
              key={key}
              className={tab === key ? "active" : ""}
              onClick={() => setTab(key)}
            >
              {key === "overview"
                ? "Обзор"
                : key === "history"
                  ? "История"
                  : titles[key]}
            </button>
          ),
        )}
      </div>
      {tab === "overview" ? (
        <>
          <div className="detail-layout">
            <section className="panel">
              <div className="panel-title">
                <h2>Общая информация</h2>
              </div>
              <div className="data-grid">
                {fields[type]
                  .filter(
                    (f) =>
                      !["name", "status"].includes(f.key) &&
                      x[f.key] !== "" &&
                      x[f.key] != null,
                  )
                  .map((field) => (
                    <div key={field.key}>
                      <small>{field.title}</small>
                      <div className="field-value">{format(field)}</div>
                    </div>
                  ))}
              </div>
            </section>
            <aside>
              {type === "buildings" && (
                <img
                  className="detail-photo"
                  alt={x.name}
                  src={x.photo || "./media/building-2.jpg"}
                />
              )}
              {type === "docs" && <Attachment row={x} />}
            </aside>
          </div>
          {["requests", "tasks"].includes(type) && events.length > 0 && (
            <section className="panel">
              <div className="panel-title">
                <h2>Последние действия</h2>
              </div>
              <History rows={events.slice(0, 3)} />
            </section>
          )}
        </>
      ) : tab === "history" ? (
        <section className="panel">
          <History rows={events} />
        </section>
      ) : (
        <section className="panel">
          <div className="panel-title">
            <h2>{titles[tab]}</h2>
            {mayAdd && (
              <button
                className="btn secondary"
                onClick={() =>
                  modal({
                    kind: "edit",
                    type: tab,
                    context:
                      tab === "docs"
                        ? { building, entity: type, link: id }
                        : context,
                  })
                }
              >
                <Plus size={15} />
                Добавить
              </button>
            )}
          </div>
          <Records type={tab} rows={related(s, r, type, id, tab)} />
        </section>
      )}
    </>
  );
}
