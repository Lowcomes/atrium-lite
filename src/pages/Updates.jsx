import React, { useState } from "react";
import { CheckCheck, ChevronRight, Search } from "lucide-react";
import { PageTop, Empty, useApp } from "../shared/ui";
import History from "../entities/History";
import { notices } from "../entities/model";
export function Notifications() {
  const { s, r, commit, go, toast } = useApp();
  const [only, setOnly] = useState(false);
  const items = notices(s, r);
  const unread = items.filter((n) => !n.read);
  async function read(item) {
    try {
      if (!item?.read)
        await commit((state) => {
          for (const msg of state.notifications)
            if (msg.to === state.viewer && (!item || item.id === msg.id))
              msg.read = true;
        }, false);
      if (item) go(item.type, item.ref);
    } catch (error) {
      toast(error.message);
    }
  }
  return (
    <>
      <PageTop
        title="Уведомления"
        hint="Назначения задач и решения по вашим закупкам"
      >
        <button
          className="btn secondary"
          disabled={!unread.length}
          onClick={() => read()}
        >
          <CheckCheck size={16} />
          Прочитать все
        </button>
      </PageTop>
      <section className="panel">
        <div className="filters">
          <button
            className={"btn " + (only ? "secondary" : "primary")}
            onClick={() => setOnly(false)}
          >
            Все
          </button>
          <button
            className={"btn " + (only ? "primary" : "secondary")}
            onClick={() => setOnly(true)}
          >
            Непрочитанные · {unread.length}
          </button>
        </div>
        {(only ? unread : items).map((n) => (
          <button key={n.id} className="line-link" onClick={() => read(n)}>
            <span className="inline">
              <span className={"notification-dot " + (n.read ? "read" : "")} />
              <span>
                <b>{n.title}</b>
                <small>
                  {n.text} · {new Date(n.time).toLocaleString("ru-RU")}
                </small>
              </span>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
        {!(only ? unread : items).length && (
          <Empty
            title="Новых уведомлений нет"
            text="Здесь появятся назначения и решения по закупкам."
          />
        )}
      </section>
    </>
  );
}
export function Audit() {
  const { s } = useApp();
  const [q, setQ] = useState("");
  return (
    <>
      <PageTop
        title="Журнал действий"
        hint="Изменения записей и решения директора"
      />
      <section className="panel">
        <div className="filters">
          <label className="search">
            <Search size={15} />
            <input
              aria-label="Поиск в журнале"
              placeholder="Сотрудник, запись или действие"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>
        <History
          rows={s.audit.filter((x) =>
            [x.action, x.by, x.name, x.comment]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()),
          )}
        />
      </section>
    </>
  );
}
