import React, { useState } from "react";
import { Check } from "lucide-react";
import { useApp, Modal } from "../shared/ui";
import { day, rub } from "../shared/format";
import { fields } from "../entities/fields";
import { labels, lookup } from "../entities/model";
import {
  initialValues,
  optionsFor,
  saveRecord,
  updateField,
  transition,
  removeRecord,
} from "../entities/operations";

function Upload({ setFile, required = false }) {
  return (
    <label className="span2">
      Вложение{required ? " *" : ""}
      <input
        type="file"
        required={required}
        accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx"
        onChange={(event) => setFile(event.target.files[0])}
      />
      <small>PDF, Word, Excel, JPG или PNG до 15 МБ</small>
    </label>
  );
}
function Form({
  title,
  description,
  onSave,
  submitLabel,
  children,
  wide = false,
}) {
  const { modal } = useApp();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onSave();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <Modal
      title={title}
      description={description}
      onClose={() => modal(null)}
      wide={wide}
    >
      <form onSubmit={submit}>
        <div className="modal-scroll form-grid">{children}</div>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        <div className="modal-foot">
          <button
            type="button"
            className="btn secondary"
            onClick={() => modal(null)}
          >
            Назад
          </button>
          <button className="btn primary" disabled={busy}>
            <Check size={16} />
            {busy ? "Сохранение…" : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Editor({ type, id, context = {} }) {
  const { s, r, commit, go } = useApp();
  const original = lookup(s, type, id);
  const [values, setValues] = useState(() =>
    initialValues(s, r, type, context, original),
  );
  const [file, setFile] = useState(null);
  async function save() {
    let saved;
    await commit((state) => {
      saved = saveRecord(state, r, type, values, id, file);
    });
    go(type, saved.id);
  }
  return (
    <Form
      wide
      title={(id ? "Изменить" : "Добавить") + " · " + labels[type]}
      onSave={save}
      submitLabel={
        type === "requests" && !id ? "Сохранить черновик" : "Сохранить"
      }
    >
      {fields[type].map((field) => {
        const { key, title, type: inputType, required } = field;
        const locked =
          !!id &&
          ((key === "building" &&
            ["rooms", "tasks", "leases", "requests"].includes(type)) ||
            (key === "role" && original.persona !== undefined));
        const props = {
          required,
          disabled: locked,
          value: values[key] ?? "",
          onChange: (event) =>
            setValues(updateField(s, r, type, values, key, event.target.value)),
        };
        return (
          <label key={key} className={inputType === "textarea" ? "span2" : ""}>
            {title}
            {required ? " *" : ""}
            {["ref", "select"].includes(inputType) ? (
              <select {...props}>
                <option value="">
                  {required ? "Выберите…" : "Без привязки"}
                </option>
                {optionsFor(s, r, field, values).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            ) : inputType === "textarea" ? (
              <textarea {...props} rows={3} />
            ) : (
              <input
                type={inputType}
                {...props}
                step={field.step}
                min={field.min}
                max={type === "ledger" && key === "date" ? day() : field.max}
              />
            )}
          </label>
        );
      })}
      {[
        "docs",
        "leases",
        "tasks",
        "requests",
        "buildings",
        "rooms",
        "ledger",
      ].includes(type) && (
        <Upload setFile={setFile} required={type === "docs"} />
      )}
      {type === "requests" && original?.status === "Согласовано" && (
        <div className="note span2">
          После изменения заявки директору потребуется повторно её согласовать.
        </div>
      )}
      {type === "ledger" && (
        <small className="span2">
          Договор или закупка нужны только для связи с записью. Сумму укажите по
          фактической операции.
        </small>
      )}
    </Form>
  );
}
export function Decision({ type, id, action }) {
  const { s, r, commit, go, modal } = useApp();
  const row = lookup(s, type, id);
  const [comment, setComment] = useState("");
  const [cost, setCost] = useState(row.cost ?? 0);
  const [file, setFile] = useState(null);
  const deleting = action === "Удалить";
  async function save() {
    await commit((state) =>
      deleting
        ? removeRecord(state, r, type, id)
        : transition(state, r, type, id, action, comment, Number(cost), file),
    );
    if (deleting) go(type);
    else modal(null);
  }
  return (
    <Form
      title={action}
      description={row.name}
      submitLabel={deleting ? "Удалить" : "Подтвердить"}
      onSave={save}
    >
      {deleting ? (
        <p className="note span2">Удалить эту запись из реестра?</p>
      ) : (
        <>
          {type === "requests" && (
            <div className="note span2">
              {row.supplier} · {rub(row.amount)}
              {action === "Отметить закупку" && (
                <p>
                  Если деньги уже перечислены, внесите расход вручную в разделе
                  «Финансы».
                </p>
              )}
            </div>
          )}
          {action === "Завершить задачу" && (
            <>
              <label className="span2">
                Фактическая стоимость, ₽
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                />
              </label>
              <Upload setFile={setFile} />
            </>
          )}
          <label className="span2">
            {action === "Отклонить" ? "Причина отклонения" : "Комментарий"}
            <textarea
              rows={3}
              required={["Комментарий", "Отклонить"].includes(action)}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </label>
        </>
      )}
    </Form>
  );
}
