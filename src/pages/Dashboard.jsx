import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  MapPin,
  Plus,
  Building2,
  DoorOpen,
  ClipboardList,
  Clock3,
  ShoppingBag,
  ScrollText,
  CheckCircle2,
} from "lucide-react";
import { useApp, PageTop, Empty } from "../shared/ui";
import { fmt, date } from "../shared/format";
import { Metric, FlowChart } from "../entities/Charts";
import { Records } from "../entities/Records";
import {
  visible,
  allowed,
  financial,
  active,
  overdue,
  expiring,
  occupancy,
  name,
} from "../entities/model";

export default function Dashboard() {
  const { s, r, go, modal, me } = useApp();
  const [building, setBuilding] = useState("");
  const buildings = visible(s, r, "buildings");
  const filter = (type) =>
    visible(s, r, type).filter((x) => !building || x.building === building);
  const rooms = filter("rooms"),
    tasks = filter("tasks"),
    orders = filter("requests"),
    leases = filter("leases");
  const stats = occupancy(rooms);
  const open = tasks.filter(active).sort((a, b) => a.due.localeCompare(b.due));
  const queue = orders.filter((x) => x.status === "На согласовании");
  const supply = r === 4;
  const show = (type, status = "") => go(type, "", { building, status });
  const focus = [];
  if (allowed(r, "tasks"))
    focus.push([
      "Просроченные задачи",
      open.filter(overdue).length,
      "tasks",
      "Просроченные",
      Clock3,
      "rose",
    ]);
  if (r < 3)
    focus.push([
      "На согласовании",
      queue.length,
      "requests",
      "На согласовании",
      ShoppingBag,
      "sand",
    ]);
  if (financial(r))
    focus.push([
      "Договоры до 30 дней",
      leases.filter(expiring).length,
      "leases",
      "Скоро истекают",
      ScrollText,
      "blueish",
    ]);
  if (!supply)
    focus.push([
      "Вне эксплуатации",
      stats.offline,
      "rooms",
      "Вне эксплуатации",
      DoorOpen,
      "mint",
    ]);
  else
    focus.push(
      [
        "Можно закупать",
        orders.filter((x) => x.status === "Согласовано").length,
        "requests",
        "Согласовано",
        ShoppingBag,
        "sand",
      ],
      [
        "Завершённые закупки",
        orders.filter((x) => x.status === "Закуплено").length,
        "requests",
        "Закуплено",
        CheckCircle2,
        "mint",
      ],
    );
  const overview = building
    ? buildings.filter((b) => b.id === building)
    : buildings;
  const listType = supply ? "requests" : r === 3 ? "leases" : "tasks";
  const records = supply
    ? orders
    : r === 3
      ? [...leases].sort((a, b) => a.end.localeCompare(b.end))
      : open;
  return (
    <>
      <PageTop
        title={r === 0 ? "Обзор портфеля" : me.role}
        hint={new Date().toLocaleDateString("ru-RU", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      >
        {!supply && (
          <select
            aria-label="Выбор объекта"
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
          >
            <option value="">Все объекты</option>
            {buildings.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        )}
        <button
          className="btn primary"
          onClick={() => modal({ kind: "create" })}
        >
          <Plus size={16} /> Создать
        </button>
      </PageTop>
      <section className="portfolio-hero">
        <div className="hero-photo" />
        <div className="hero-veil" />
        <div className="hero-body">
          <span className="hero-location">
            <MapPin size={14} />
            {supply
              ? "Заявки объектов"
              : building
                ? overview[0]?.address
                : "Москва и область"}
          </span>
          <h2>
            {supply
              ? "Закупки"
              : building
                ? overview[0]?.name
                : fmt(overview.reduce((sum, x) => sum + x.area, 0)) +
                  " м² в управлении"}
          </h2>
          <button
            onClick={() => go(supply ? "requests" : "map", "", { building })}
          >
            {supply ? "Открыть закупки" : "Открыть карту"}{" "}
            <ArrowUpRight size={14} />
          </button>
        </div>
      </section>
      {!supply && (
        <div className="metrics">
          <Metric
            title="Объекты"
            value={overview.length}
            sub={
              "Строится · " +
              overview.filter((b) => b.status === "Строится").length
            }
            icon={Building2}
            tone="mint"
            onClick={() =>
              building ? go("buildings", building) : go("buildings")
            }
          />
          <Metric
            title="Помещения"
            value={rooms.length}
            sub={"Вне эксплуатации · " + stats.offline}
            icon={DoorOpen}
            tone="blueish"
            onClick={() => show("rooms")}
          />
          <Metric
            title="Заполняемость"
            value={stats.percent}
            sub={
              "Занято " +
              stats.occupied +
              " из " +
              stats.available +
              " доступных"
            }
            icon={CheckCircle2}
            tone="sand"
            onClick={() => show("rooms", "Занятые")}
          />
          {r === 3 ? (
            <Metric
              title="Договоры до 30 дней"
              value={leases.filter(expiring).length}
              sub="Скоро истекают"
              icon={ScrollText}
              tone="lilac"
              onClick={() => show("leases", "Скоро истекают")}
            />
          ) : (
            <Metric
              title="Активные задачи"
              value={open.length}
              sub={"Просрочено · " + open.filter(overdue).length}
              icon={ClipboardList}
              tone="lilac"
              onClick={() => show("tasks", "Активные")}
            />
          )}
        </div>
      )}
      <div className="dash-split">
        {financial(r) ? (
          <FlowChart building={building} />
        ) : (
          <section className="panel">
            <div className="panel-title">
              <h2>{supply ? "К закупке" : "Ближайшие задачи"}</h2>
            </div>
            {(supply ? orders.filter((x) => x.status === "Согласовано") : open)
              .slice(0, 4)
              .map((x) => (
                <button
                  className="line-link"
                  key={x.id}
                  onClick={() => go(listType, x.id)}
                >
                  <span>
                    <b>{x.name}</b>
                    <small>{name(s, "buildings", x.building)}</small>
                  </span>
                  <small>{supply ? x.supplier : date(x.due)}</small>
                </button>
              ))}
            {!(supply
              ? orders.some((x) => x.status === "Согласовано")
              : open.length) && (
              <Empty title="Всё выполнено" text="Новых поручений пока нет." />
            )}
          </section>
        )}
        <section className="panel attention">
          <div className="panel-title">
            <h2>Требует внимания</h2>
          </div>
          <div className="attention-body">
            {focus.map(([text, count, type, status, Icon, tone]) => (
              <button key={text} onClick={() => show(type, status)}>
                <span className={"attention-icon " + tone}>
                  <Icon size={18} />
                </span>
                <span className="grow">
                  <b>{text}</b>
                </span>
                <strong>{count}</strong>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-title">
          <h2>
            {supply
              ? "Все закупки"
              : r === 3
                ? "Договоры аренды"
                : "Задачи и ремонты"}
          </h2>
          <button className="plain" onClick={() => show(listType)}>
            Открыть список <ArrowRight size={15} />
          </button>
        </div>
        <Records type={listType} rows={records.slice(0, 5)} />
      </section>
    </>
  );
}
