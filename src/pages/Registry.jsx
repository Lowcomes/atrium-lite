import React, { useState } from "react";
import {
  Search,
  Plus,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import { Records, headers, cellData } from "../entities/Records";
import {
  visible,
  canCreate,
  active,
  overdue,
  expiring,
  statusOf,
  titles,
  sumMoney,
} from "../entities/model";
import { useApp, PageTop, csv } from "../shared/ui";
import { rub } from "../shared/format";

function matches(s, type, x, filter) {
  switch (filter) {
    case "":
      return true;
    case "Занятые":
      return ["Арендуется", "Используется компанией"].includes(x.status);
    case "Активные":
      return active(x);
    case "Просроченные":
      return overdue(x);
    case "Скоро истекают":
      return expiring(x);
    default:
      return statusOf(s, type, x) === filter;
  }
}
function Totals({ rows }) {
  const income = sumMoney(rows, "Доход"),
    expense = sumMoney(rows, "Расход");
  return (
    <div className="cash-summary">
      {[
        ["Доходы", income],
        ["Расходы", expense],
        ["Разница", Math.round((income - expense) * 100) / 100],
      ].map(([label, total]) => (
        <div key={label}>
          <small>{label}</small>
          <b>{rub(total)}</b>
        </div>
      ))}
    </div>
  );
}
export default function Registry({ type, params }) {
  const { s, r, modal } = useApp();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState(params.status || ""),
    [building, setBuilding] = useState(params.building || ""),
    [sort, setSort] = useState(0),
    [page, setPage] = useState(1);
  const [category, setCategory] = useState(""),
    [worker, setWorker] = useState(""),
    [from, setFrom] = useState(params.month ? params.month + "-01" : ""),
    [to, setTo] = useState(
      params.month
        ? params.month +
            "-" +
            new Date(
              Number(params.month.slice(0, 4)),
              Number(params.month.slice(5)),
              0,
            ).getDate()
        : "",
    );
  const list = visible(s, r, type);
  const statusList = [
    ...new Set(
      [
        ...list.map((row) => statusOf(s, type, row)),
        ...({
          tasks: ["Активные", "Просроченные"],
          leases: ["Скоро истекают"],
          rooms: ["Занятые"],
        }[type] || []),
        params.status,
      ].filter(Boolean),
    ),
  ];
  const rows = list.filter(
    (x) =>
      (!building || x.building === building) &&
      matches(s, type, x, status) &&
      (!category || x.category === category) &&
      (!worker || x.worker === worker) &&
      (!from || x.date >= from) &&
      (!to || x.date <= to) &&
      cellData(s, r, type, x)
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  if (sort)
    rows.sort(
      (a, b) => sort * a.name.localeCompare(b.name, "ru", { numeric: true }),
    );
  else if (type === "ledger") rows.sort((a, b) => b.date.localeCompare(a.date));
  const pages = Math.max(1, Math.ceil(rows.length / 12)),
    currentPage = Math.min(page, pages);
  const update = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };
  return (
    <>
      <PageTop
        title={titles[type]}
        hint={
          {
            tasks: "Поручения, ремонты и обслуживание в одном списке",
            requests: "От черновика до решения директора и покупки",
            ledger: "Фактические доходы и расходы в рублях",
            leases: "Сроки, стоимость и файлы аренды",
          }[type]
        }
      >
        <button
          className="btn secondary"
          onClick={() =>
            csv(
              titles[type],
              headers(type),
              rows.map((x) => cellData(s, r, type, x)),
            )
          }
        >
          <Download size={15} />
          Экспорт
        </button>
        {canCreate(r, type) && (
          <button
            className="btn primary"
            onClick={() =>
              modal({
                kind: "edit",
                type,
                context: building ? { building } : {},
              })
            }
          >
            <Plus size={16} />
            Добавить
          </button>
        )}
      </PageTop>
      {type === "ledger" && <Totals rows={rows} />}
      <section className="panel">
        <div className="filters">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Поиск по реестру"
              placeholder="Поиск по реестру"
              value={query}
              onChange={update(setQuery)}
            />
          </label>
          {["rooms", "leases", "ledger", "tasks", "requests", "docs"].includes(
            type,
          ) && (
            <select
              aria-label="Объект"
              value={building}
              onChange={update(setBuilding)}
            >
              <option value="">Все объекты</option>
              {s.buildings
                .filter(
                  (x) =>
                    list.some((y) => y.building === x.id) || x.id === building,
                )
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          )}
          <select
            value={status}
            aria-label="Статус"
            onChange={update(setStatus)}
          >
            <option value="">
              {type === "ledger"
                ? "Все операции"
                : type === "docs"
                  ? "Все категории"
                  : "Все статусы"}
            </option>
            {statusList.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          {["tasks", "ledger"].includes(type) && (
            <select
              aria-label="Категория"
              value={category}
              onChange={update(setCategory)}
            >
              <option value="">Все категории</option>
              {[...new Set(list.map((x) => x.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          {type === "tasks" && (
            <select
              aria-label="Исполнитель"
              value={worker}
              onChange={update(setWorker)}
            >
              <option value="">Все исполнители</option>
              {s.staff
                .filter((user) => list.some((t) => t.worker === user.id))
                .map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
            </select>
          )}
          {type === "ledger" && (
            <>
              <label>
                С{" "}
                <input
                  type="date"
                  max={to}
                  value={from}
                  onChange={update(setFrom)}
                />
              </label>
              <label>
                По{" "}
                <input
                  type="date"
                  min={from}
                  value={to}
                  onChange={update(setTo)}
                />
              </label>
            </>
          )}
          <button
            className="filter-sort"
            onClick={() => setSort(sort === 1 ? -1 : 1)}
          >
            <ArrowUpDown size={14} />
            {sort === 0 ? "Сортировка" : sort === 1 ? "А–Я" : "Я–А"}
          </button>
          <span className="count">{rows.length}</span>
          {(query ||
            status ||
            category ||
            worker ||
            from ||
            to ||
            building ||
            sort !== 0) && (
            <button
              className="plain"
              onClick={() => {
                [
                  setQuery,
                  setStatus,
                  setBuilding,
                  setFrom,
                  setTo,
                  setCategory,
                  setWorker,
                ].forEach((fn) => fn(""));
                setSort(0);
                setPage(1);
              }}
            >
              Сбросить
            </button>
          )}
        </div>
        <Records
          type={type}
          rows={rows.slice(12 * (currentPage - 1), 12 * currentPage)}
        />
        {pages > 1 && (
          <div className="pagination">
            <button
              className="iconbtn"
              aria-label="Предыдущая страница"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <b>
              {currentPage} / {pages}
            </b>
            <button
              className="iconbtn"
              aria-label="Следующая страница"
              disabled={currentPage === pages}
              onClick={() => setPage(currentPage + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </section>
    </>
  );
}
