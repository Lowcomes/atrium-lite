import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Search,
  RotateCcw,
  Save,
  DatabaseBackup,
} from "lucide-react";
import { Modal, Icon, useApp, Empty } from "../shared/ui";
import { canCreate, visible, labels, allowed, titles } from "../entities/model";
export function Picker({ kind }) {
  const { s, r, modal, go } = useApp();
  const [q, setQ] = useState("");
  const create = kind === "create";
  const types = Object.keys(labels).filter((type) =>
    create ? canCreate(r, type) : allowed(r, type),
  );
  const results = q.trim()
    ? types.flatMap((type) =>
        visible(s, r, type)
          .filter((x) =>
            [x.name, x.address, x.supplier]
              .join(" ")
              .toLowerCase()
              .includes(q.trim().toLowerCase()),
          )
          .slice(0, 10)
          .map((row) => ({ type, row })),
      )
    : types.map((type) => ({ type }));
  return (
    <Modal
      title={create ? "Создать запись" : "Поиск по портфелю"}
      onClose={() => modal(null)}
    >
      {!create && (
        <label className="search-dialog">
          <Search size={17} />
          <input
            autoFocus
            value={q}
            placeholder="Название, номер или адрес"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      )}
      <div className="picker-list">
        {results.map(({ type, row }) => (
          <button
            key={type + (row?.id || "")}
            onClick={() =>
              create ? modal({ kind: "edit", type }) : go(type, row?.id)
            }
          >
            <Icon type={type} />
            <span>
              {create ? labels[type] : row?.name || titles[type]}
              {row && <small>{titles[type]}</small>}
            </span>
            <ArrowRight size={15} />
          </button>
        ))}
        {!results.length && (
          <Empty title="Совпадений нет" text="Уточните запрос." />
        )}
      </div>
    </Modal>
  );
}
export function Profile() {
  const { s, me, changeUser, modal } = useApp();
  return (
    <Modal
      title="Сменить роль"
      description="Выберите сотрудника для демонстрации."
      onClose={() => modal(null)}
    >
      <div className="picker-list">
        {s.staff
          .filter((u) => u.status === "Работает")
          .map((user) => (
            <button key={user.id} onClick={() => changeUser(user.id)}>
              <span className="avatar small">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <span>
                {user.role}
                <small>{user.name}</small>
              </span>
              {user.id === me.id ? (
                <Check size={15} />
              ) : (
                <ArrowRight size={16} />
              )}
            </button>
          ))}
      </div>
    </Modal>
  );
}
export function Demo() {
  const { r, modal, maintenance } = useApp();
  const [pending, setPending] = useState(""),
    [error, setError] = useState("");
  const options = [
    [
      "backup",
      "Сохранить копию",
      Save,
      "Заменить локальную копию текущими записями и файлами?",
    ],
    [
      "restore",
      "Восстановить копию",
      DatabaseBackup,
      "Заменить текущие данные последней сохранённой копией?",
    ],
    [
      "reset",
      "Восстановить примеры",
      RotateCcw,
      "Заменить записи и файлы этой версии начальными примерами?",
    ],
  ];
  return (
    <Modal
      title="Данные и демо"
      description="Изменения и вложения сохраняются в этом браузере. Каждый посетитель начинает со своей копией учебных данных."
      onClose={() => modal(null)}
    >
      <div className="guide">
        <button
          className="btn secondary"
          onClick={() => modal({ kind: "role" })}
        >
          Сменить роль
        </button>
        {r === 0 && (
          <div className="reset">
            {options.map(([id, title, Icon, question]) => (
              <div key={id}>
                {pending === id && <p>{question}</p>}
                <button
                  className="btn secondary"
                  onClick={async () => {
                    setError("");
                    if (pending !== id) {
                      setPending(id);
                      return;
                    }
                    try {
                      await maintenance(id);
                    } catch (e) {
                      setError(e.message);
                    }
                  }}
                >
                  <Icon size={16} />
                  {pending === id ? "Подтвердить" : title}
                </button>
              </div>
            ))}
          </div>
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}
