import React, { useContext } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  FolderClosed,
  X,
  Activity,
  LayoutDashboard,
  Building2,
  DoorOpen,
  Users,
  ScrollText,
  Wallet,
  ClipboardList,
  Package,
  Map,
  CalendarDays,
  History,
  Bell,
} from "lucide-react";
export const C = React.createContext(null);
export const useApp = () => useContext(C);
export const icons = {
  home: LayoutDashboard,
  buildings: Building2,
  rooms: DoorOpen,
  tenants: Users,
  leases: ScrollText,
  ledger: Wallet,
  tasks: ClipboardList,
  requests: Package,
  staff: Users,
  docs: FolderClosed,
  map: Map,
  calendar: CalendarDays,
  audit: History,
  notifications: Bell,
};
export function Icon({ type, size = 18, ...props }) {
  const I = icons[type] || Activity;
  return <I size={size} strokeWidth={1.7} {...props} />;
}
export function Badge({ value }) {
  let tone = "neutral";
  if (
    /согласовано|закуплено|выполнена|доход|сдаётся|арендуется|свободно|хорошее|действует|работает|завершён|погашено|активен/i.test(
      value,
    )
  )
    tone = "green";
  if (/ремонт|согласовании|удовлет|частично|строится|запланирован/i.test(value))
    tone = "amber";
  if (/отклонено|отменено|просроч|расход|высокий/i.test(value)) tone = "red";
  if (/новая|в работе|компанией/i.test(value)) tone = "blue";
  return (
    <span className={"badge " + tone}>
      <i />
      {value || "—"}
    </span>
  );
}
export function Empty({
  title = "Записей пока нет",
  text = "Здесь появятся записи раздела.",
}) {
  return (
    <div className="empty">
      <FolderClosed size={25} />
      <b>{title}</b>
      <span>{text}</span>
    </div>
  );
}
export function Modal({ title, description, children, onClose, wide = false }) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={"modal " + (wide ? "wide" : "")}
          aria-describedby={description ? "modal-desc" : undefined}
        >
          <div className="modal-head">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              {description && (
                <Dialog.Description id="modal-desc">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close className="iconbtn" aria-label="Закрыть">
              <X size={19} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function download(filename, content, type = "text/plain") {
  const url = URL.createObjectURL(
    content instanceof Blob ? content : new Blob([content], { type }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function csv(filename, headers, rows) {
  const cell = (v) => {
    let t = String(v ?? "");
    if (/^[=+@\-]/.test(t)) t = "'" + t;
    return '"' + t.replaceAll('"', '""') + '"';
  };
  download(
    filename + ".csv",
    "\uFEFF" +
      [headers, ...rows].map((r) => r.map(cell).join(";")).join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
export function PageTop({ title, hint, children }) {
  return (
    <section className="page-title">
      <div>
        <h1>{title}</h1>
        {hint && <p>{hint}</p>}
      </div>
      <div className="actions">{children}</div>
    </section>
  );
}
