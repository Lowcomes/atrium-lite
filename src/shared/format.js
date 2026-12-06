export const uid = () => crypto.randomUUID();
export const fmt = (n) => Number(n || 0).toLocaleString("ru-RU");
export const rub = (n) => fmt(n) + " ₽";
export const compact = (n) =>
  Math.abs(n) >= 1e6
    ? (n / 1e6).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " млн ₽"
    : rub(n);
export const day = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return iso(d);
};
export function iso(d) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const date = (d) =>
  d
    ? new Date(d.length === 10 ? d + "T12:00:00" : d)
        .toLocaleDateString("ru-RU", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
        .replace(" г.", "")
    : "—";
