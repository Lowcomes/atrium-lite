import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Layout } from "./Layout";
import { C } from "../shared/ui";
import { storage } from "../shared/storage";
import { allowed, ROLES, labels } from "../entities/model";
import { syncRooms } from "../entities/operations";
import { seed } from "../entities/seed";
import Dashboard from "../pages/Dashboard";
import Registry from "../pages/Registry";
import Details from "../pages/Details";
import { MapView, Calendar } from "../pages/Location";
import { Audit, Notifications } from "../pages/Updates";
import { Editor, Decision } from "../features/Editor";
import { Demo, Picker, Profile } from "../features/Tools";
import "./base.css";
import "./lite.css";

const actorKey = "atrium-lite.viewer";
function route() {
  const [part, query] = location.hash.slice(2).split("?");
  const [t, id] = part.split("/");
  const params = Object.fromEntries(new URLSearchParams(query));
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(params.month)) delete params.month;
  return { t: t || "home", id, params };
}
function initial() {
  const state = seed();
  syncRooms(state);
  return state;
}
function Screen({ path }) {
  const { t, id, params } = path;
  if (labels[t])
    return id ? (
      <Details type={t} id={id} />
    ) : (
      <Registry type={t} params={params} />
    );
  switch (t) {
    case "map":
      return <MapView params={params} />;
    case "calendar":
      return <Calendar />;
    case "notifications":
      return <Notifications />;
    case "audit":
      return <Audit />;
    default:
      return <Dashboard />;
  }
}
function App({ initialState }) {
  const [data, setData] = useState(initialState),
    [viewer, setViewer] = useState(
      () => sessionStorage.getItem(actorKey) || "u0",
    );
  const [path, setPath] = useState(route),
    [dialog, modal] = useState(null),
    [message, toast] = useState("");
  const me =
    data.staff.find((x) => x.id === viewer && x.status === "Работает") ||
    data.staff.find((x) => x.persona === 0);
  const r = ROLES.indexOf(me.role);
  const s = { ...data, viewer: me.id };
  const screen = allowed(r, path.t) ? path : { t: "home", params: {} };
  function go(type, id = "", params = {}) {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v),
    );
    const hash =
      "#/" + type + (id ? "/" + id : "") + (query.size ? "?" + query : "");
    modal(null);
    if (hash === location.hash) setPath(route());
    else location.hash = hash;
    window.scrollTo(0, 0);
  }
  function changeUser(id) {
    sessionStorage.setItem(actorKey, id);
    setViewer(id);
    go("home");
  }
  async function commit(change, showToast = true) {
    try {
      const updated = await storage("save", data.revision, (state) => {
        state.viewer = me.id;
        syncRooms(state);
        change(state);
        return state;
      });
      setData(updated);
      if (showToast) toast("Сохранено");
    } catch (error) {
      if (error.message.includes("другой вкладке")) {
        setData(await storage("read"));
        modal(null);
        toast(error.message);
      }
      throw error;
    }
  }
  async function maintenance(operation) {
    if (r !== 0) throw Error("Доступно директору.");
    const next = await storage(operation, data.revision, initial);
    setData(next);
    changeUser("u0");
    toast(
      {
        restore: "Данные восстановлены",
        reset: "Учебные данные восстановлены",
        backup: "Копия сохранена в браузере",
      }[operation],
    );
  }
  useEffect(() => {
    function navigate() {
      setPath(route());
      modal(null);
      window.scrollTo(0, 0);
    }
    function handleKey(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!document.querySelector('[role="dialog"]'))
          modal({ kind: "search" });
      }
    }
    async function refresh() {
      if (document.querySelector('[role="dialog"]')) return;
      const current = await storage("read");
      if (document.querySelector('[role="dialog"]')) return;
      syncRooms(current);
      setData((previous) =>
        previous.revision <= current.revision ? current : previous,
      );
    }
    addEventListener("hashchange", navigate);
    addEventListener("keydown", handleKey);
    addEventListener("focus", refresh);
    const interval = setInterval(refresh, 60000);
    return () => {
      removeEventListener("hashchange", navigate);
      removeEventListener("keydown", handleKey);
      removeEventListener("focus", refresh);
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => toast(""), 2700);
    return () => clearTimeout(timeout);
  }, [message]);
  return (
    <C.Provider
      value={{ s, r, me, go, commit, modal, toast, changeUser, maintenance }}
    >
      <Layout path={screen}>
        <Screen path={screen} />
      </Layout>
      {dialog?.kind === "edit" && <Editor {...dialog} />}
      {dialog?.kind === "decision" && <Decision {...dialog} />}
      {dialog?.kind === "role" && <Profile />}
      {dialog?.kind === "guide" && <Demo />}
      {["create", "search"].includes(dialog?.kind) && (
        <Picker kind={dialog.kind} />
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </C.Provider>
  );
}
const root = createRoot(document.getElementById("root"));
storage("init", 0, initial)
  .then((state) => {
    syncRooms(state);
    root.render(<App initialState={state} />);
  })
  .catch(() =>
    root.render(
      <div className="fatal">
        <h1>Не удалось загрузить данные</h1>
        <p>Разрешите браузеру хранить данные сайта и обновите страницу.</p>
      </div>,
    ),
  );
