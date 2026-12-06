import React, { useState, useEffect } from "react";
import {
  Bell,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Menu,
  Presentation,
} from "lucide-react";
import TutorialButton from "../features/Tutorial";
import { Icon, useApp } from "../shared/ui";
import { titles, allowed, notices } from "../entities/model";
const groups = [
  ["Портфель", ["home", "buildings", "rooms", "tenants", "leases"]],
  ["Работа", ["tasks", "requests", "ledger", "docs"]],
  ["Инструменты", ["map", "calendar", "staff", "audit"]],
];
function Brand() {
  return (
    <div className="brand">
      <span className="brandmark">
        <i />
        <i />
        <i />
      </span>
      <strong>Атриум</strong>
      <span className="lite">Лайт</span>
    </div>
  );
}

export function Layout({ path, children }) {
  const { s, r, go, modal, me } = useApp();
  const [mobile, setMobile] = useState(false);
  const t = path.t,
    id = path.id;
  const unread = notices(s, r).some((n) => !n.read);
  const badge =
    r === 0
      ? s.requests.filter((x) => x.status === "На согласовании").length
      : 0;
  useEffect(() => setMobile(false), [path]);
  return (
    <div className="app">
      {mobile && (
        <div className="mobile-overlay" onClick={() => setMobile(false)} />
      )}
      <aside className={"sidebar " + (mobile ? "open" : "")}>
        <button
          className="brand-link"
          aria-label="Атриум — главная"
          onClick={() => go("home")}
        >
          <Brand />
        </button>
        <nav>
          {groups.map(
            ([label, items]) =>
              items.some((k) => allowed(r, k)) && (
                <div className="navgroup" key={label}>
                  <small>{label}</small>
                  {items
                    .filter((k) => allowed(r, k))
                    .map((k) => (
                      <button
                        key={k}
                        className={"navitem " + (t === k ? "active" : "")}
                        onClick={() => go(k)}
                      >
                        <Icon type={k} size={17} />
                        <span>{titles[k]}</span>
                        {k === "requests" && badge > 0 && <em>{badge}</em>}
                      </button>
                    ))}
                </div>
              ),
          )}
        </nav>
        <div className="side-foot">
          <button onClick={() => modal({ kind: "guide" })}>
            <Presentation size={16} /> Данные и демо
          </button>
          <button className="profile" onClick={() => modal({ kind: "role" })}>
            <span className="avatar">
              {me.name
                .split(" ")
                .map((x) => x[0])
                .join("")}
            </span>
            <span>
              <b>{me.name}</b>
              <small>{me.role}</small>
            </span>
            <ChevronsUpDown size={15} />
          </button>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <button
            className="iconbtn mobile-menu"
            aria-label="Открыть меню"
            onClick={() => setMobile(true)}
          >
            <Menu size={21} />
          </button>
          <div className="crumb">
            <span>Рабочее пространство</span>
            <ChevronRight size={14} />
            <b>{titles[t]}</b>
          </div>
          <div className="tools">
            <TutorialButton
              key={JSON.stringify(path) + me.id}
              section={t}
              detail={Boolean(id)}
            />
            <button
              className="global-search"
              onClick={() => modal({ kind: "search" })}
            >
              <Search size={15} />
              <span>Поиск</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="bell iconbtn"
              aria-label="Уведомления"
              onClick={() => go("notifications")}
            >
              <Bell size={18} />
              {unread && <i />}
            </button>
            <span className="vline" />
            <button
              className="header-profile"
              aria-label="Сменить роль"
              title="Сменить роль"
              onClick={() => modal({ kind: "role" })}
            >
              <span className="avatar small">
                {me.name
                  .split(" ")
                  .map((x) => x[0])
                  .join("")}
              </span>
              <ChevronDown size={13} />
            </button>
          </div>
        </header>
        <div className="content" key={JSON.stringify(path) + me.id}>
          {children}
        </div>
      </main>
    </div>
  );
}
