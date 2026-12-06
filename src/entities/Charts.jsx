import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useApp } from "../shared/ui";
import { fmt, rub, iso, compact } from "../shared/format";
import { sumMoney } from "./model";
export function Metric({ title, value, sub, icon: I, tone, onClick }) {
  return (
    <button className="metric" onClick={onClick}>
      <div className="metric-head">
        <span className={"metric-icon " + tone}>
          <I size={18} />
        </span>
        <ArrowUpRight size={15} />
      </div>
      <span className="metric-label">{title}</span>
      <strong>{value}</strong>
      <small>{sub}</small>
    </button>
  );
}
export function FlowChart({ building }) {
  const { s, go } = useApp();
  const [months, setMonths] = useState(6),
    [hover, setHover] = useState(null);
  const now = new Date();
  const series = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1),
      pref = iso(d).slice(0, 7),
      rows = s.ledger.filter(
        (x) =>
          (!building || x.building === building) && x.date.startsWith(pref),
      ),
      sum = (k) => sumMoney(rows, k);
    return {
      p: pref,
      label: d.toLocaleString("ru-RU", { month: "short" }).replace(".", ""),
      income: sum("Доход"),
      expense: sum("Расход"),
    };
  });
  const max = Math.max(1, ...series.map((x) => Math.max(x.income, x.expense))),
    step =
      max > 1500000
        ? 1000000
        : max > 300000
          ? 250000
          : max > 60000
            ? 50000
            : Math.max(1, 10 ** Math.floor(Math.log10(max))),
    upper = Math.ceil(max / step) * step;
  const money = (n) =>
    n >= 1e6
      ? (n / 1e6).toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " млн"
      : n >= 1000
        ? Math.round(n / 1000) + " тыс."
        : fmt(Math.round(n));
  return (
    <section className="panel flow">
      <div className="panel-title">
        <div>
          <h2>Денежный поток</h2>
          <small>Поступления и расходы, ₽</small>
        </div>
        <select
          aria-label="Период графика"
          value={months}
          onChange={(e) => {
            setMonths(+e.target.value);
            setHover(null);
          }}
        >
          <option value={6}>6 месяцев</option>
          <option value={3}>3 месяца</option>
          <option value={12}>12 месяцев</option>
        </select>
      </div>
      <div className="chart">
        <div className="y-axis">
          {[1, 0.75, 0.5, 0.25, 0].map((f) => (
            <span key={f}>{money(upper * f)}</span>
          ))}
        </div>
        <div className="plot">
          <div className="grid-lines">
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} />
            ))}
          </div>
          <div className="bars">
            {series.map((x, i) => (
              <button
                key={x.p}
                aria-label={
                  x.label +
                  " — поступления " +
                  rub(x.income) +
                  ", расходы " +
                  rub(x.expense)
                }
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => go("ledger", "", { month: x.p, building })}
              >
                <i style={{ height: (x.income / upper) * 100 + "%" }} />
                <i style={{ height: (x.expense / upper) * 100 + "%" }} />
                <small>{x.label}</small>
              </button>
            ))}
          </div>
          {hover !== null && (
            <div className="chart-tip">
              {series[hover].label} · {compact(series[hover].income)} /{" "}
              {compact(series[hover].expense)}
            </div>
          )}
        </div>
      </div>
      <div className="legend">
        <span>
          <i />
          Поступления
        </span>
        <span>
          <i />
          Расходы
        </span>
      </div>
    </section>
  );
}
