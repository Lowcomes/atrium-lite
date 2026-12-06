import React, { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useApp, PageTop, Badge, Empty } from "../shared/ui";
import { day, date, iso } from "../shared/format";
import { name, visible, eventList } from "../entities/model";
export function MapView({ params }) {
  const { s, r, go } = useApp(),
    bs = visible(s, r, "buildings"),
    [pick, setPick] = useState(params.building || bs[0]?.id),
    [stat, ss] = useState(""),
    [cond, sc] = useState(""),
    [offline, off] = useState(false),
    holder = useRef(),
    map = useRef(),
    layer = useRef(),
    initial = useRef(true);
  const rows = bs.filter(
      (x) => (!stat || x.status === stat) && (!cond || x.condition === cond),
    ),
    sel = rows.find((x) => x.id === pick);
  useEffect(() => {
    const m = L.map(holder.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    }).setView([55.75, 37.61], 10);
    map.current = m;
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    ).addTo(m);
    tiles.on("tileerror", () => off(true));
    tiles.on("tileload", () => off(false));
    layer.current = L.layerGroup().addTo(m);
    return () => {
      m.stop();
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    const points = [];
    rows.forEach((x) => {
      if (!Number.isFinite(x.lat) || !Number.isFinite(x.lng)) return;
      points.push([x.lat, x.lng]);
      const c =
        x.id === pick
          ? "#d48142"
          : x.status === "Строится"
            ? "#b98b42"
            : "#246455";
      const m = L.circleMarker([x.lat, x.lng], {
        radius: x.id === pick ? 11 : 7,
        weight: 2,
        color: "white",
        fillColor: c,
        fillOpacity: 1,
      }).addTo(layer.current);
      const label = document.createElement("span");
      label.textContent = x.name;
      m.bindTooltip(label);
      m.on("click", () => setPick(x.id));
    });
    if (initial.current && points.length) {
      if (params.building && sel) map.current.setView([sel.lat, sel.lng], 14);
      else map.current.fitBounds(points, { padding: [30, 30], maxZoom: 14 });
      initial.current = false;
    }
  }, [s, stat, cond, pick, r]);
  return (
    <>
      <PageTop
        title="Карта объектов"
        hint="Расположение и состояние недвижимости"
      />
      <section className="panel">
        <div className="filters">
          <select
            aria-label="Статус объекта"
            value={stat}
            onChange={(e) => ss(e.target.value)}
          >
            <option value="">Все статусы</option>
            {[...new Set(bs.map((x) => x.status))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label="Состояние объекта"
            value={cond}
            onChange={(e) => sc(e.target.value)}
          >
            <option value="">Любое состояние</option>
            {[...new Set(bs.map((x) => x.condition))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <span className="count">{rows.length} объектов</span>
        </div>
        <div className="map-layout">
          <div className="mapbox" ref={holder} />
          <div className="map-list">
            {sel && (
              <div className="map-card">
                <img src={sel.photo || "./media/building-2.jpg"} alt="" />
                <h3>{sel.name}</h3>
                <p>{sel.address}</p>
                <Badge value={sel.status} />
                <p>
                  {sel.condition} · {name(s, "staff", sel.manager)}
                </p>
                <button
                  className="btn primary"
                  onClick={() => go("buildings", sel.id)}
                >
                  Карточка объекта <ArrowUpRight size={15} />
                </button>
              </div>
            )}
            {rows.map((x) => (
              <button
                className={"map-row " + (pick === x.id ? "selected" : "")}
                key={x.id}
                onClick={() => {
                  setPick(x.id);
                  map.current.setView([x.lat, x.lng], 14, { animate: false });
                }}
              >
                <MapPin size={14} />
                {x.name}
              </button>
            ))}
          </div>
        </div>
        {offline && (
          <p className="note">
            Для картографической подложки требуется доступ к OpenStreetMap.
            Метки объектов доступны.
          </p>
        )}
      </section>
    </>
  );
}
export function Calendar() {
  const { s, r, go } = useApp(),
    [mode, setMode] = useState("Месяц"),
    [sel, setSel] = useState(day()),
    [anchor, setAnchor] = useState(day());
  const all = eventList(s, r),
    d = new Date(anchor + "T12:00:00"),
    month = d.getMonth(),
    year = d.getFullYear(),
    start = new Date(d);
  if (mode === "Месяц") start.setDate(1);
  if (mode !== "День")
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const count =
      mode === "День"
        ? 1
        : mode === "Неделя"
          ? 7
          : Math.ceil(
              (((new Date(year, month, 1).getDay() + 6) % 7) +
                new Date(year, month + 1, 0).getDate()) /
                7,
            ) * 7,
    dates = Array.from({ length: count }, (_, i) => {
      const dt = new Date(start);
      dt.setDate(start.getDate() + i);
      return iso(dt);
    });
  const move = (n) => {
    const c = new Date(d);
    if (mode === "Месяц") c.setMonth(month + n, 1);
    else c.setDate(c.getDate() + n * (mode === "Неделя" ? 7 : 1));
    setAnchor(iso(c));
    setSel(iso(c));
  };
  const items = all.filter((x) => x.date === sel);
  return (
    <>
      <PageTop title="Календарь" hint="Сроки задач и окончания договоров" />
      <section className="panel">
        <div className="panel-title wrap">
          <div className="inline">
            <button
              className="iconbtn"
              aria-label="Назад"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={16} />
            </button>
            <h2 className="capitalize">
              {mode === "День"
                ? date(anchor)
                : d.toLocaleDateString("ru-RU", {
                    month: "long",
                    year: "numeric",
                  })}
            </h2>
            <button
              className="iconbtn"
              aria-label="Вперёд"
              onClick={() => move(1)}
            >
              <ChevronRight size={16} />
            </button>
            <button
              className="plain"
              onClick={() => {
                setAnchor(day());
                setSel(day());
              }}
            >
              Сегодня
            </button>
          </div>
          <div className="segmented">
            {["День", "Неделя", "Месяц"].map((v) => (
              <button
                key={v}
                className={v === mode ? "active" : ""}
                onClick={() => {
                  setMode(v);
                  setAnchor(sel);
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        {mode !== "День" && (
          <div className="calendar-grid">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((w) => (
              <b key={w}>{w}</b>
            ))}
            {dates.map((d) => {
              const es = all.filter((x) => x.date === d);
              return (
                <button
                  key={d}
                  className={
                    (d === sel ? "chosen " : "") +
                    (d.slice(5, 7) !== anchor.slice(5, 7) ? "muted " : "") +
                    (d === day() ? "today" : "")
                  }
                  onClick={() => setSel(d)}
                >
                  <b>{Number(d.slice(-2))}</b>
                  {es.length > 0 && <small>{es.length} событий</small>}
                </button>
              );
            })}
          </div>
        )}
      </section>
      <section className="panel">
        <div className="panel-title">
          <h2>{date(sel)}</h2>
          <span className="count">{items.length}</span>
        </div>
        {items.length ? (
          items.map((x) => (
            <button
              className="line-link"
              key={x.key}
              onClick={() => go(x.type, x.id)}
            >
              <span>
                {x.title}
                <small>{x.label}</small>
              </span>
              <ChevronRight size={15} />
            </button>
          ))
        ) : (
          <Empty
            title="Нет событий на этот день"
            text="Выберите другую дату в календаре."
          />
        )}
      </section>
    </>
  );
}
