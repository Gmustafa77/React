// Number / date formatting for tables, mirroring the printf-style formats used by
// st.column_config (e.g. "%.1f%%", "%d d", "%.0f", "%.3f").

const NUM = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
const INT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function sprintf(fmt, value) {
  if (value === null || value === undefined || value === "") return "";
  const num = Number(value);
  return fmt.replace(/%(\d*)(?:\.(\d+))?([dfisx%])/g, (match, _w, prec, type) => {
    if (type === "%") return "%";
    if (type === "s") return String(value);
    if (!Number.isFinite(num)) return String(value);
    if (type === "d" || type === "i") return String(Math.trunc(num));
    if (type === "f") return num.toFixed(prec === undefined ? 6 : Number(prec));
    if (type === "x") return Math.round(num).toString(16);
    return match;
  });
}

const NAMED = {
  plain: (v) => String(v),
  localized: (v) => Number(v).toLocaleString(),
  percent: (v) => `${(Number(v) * 100).toFixed(2)}%`,
  dollar: (v) => `$${Number(v).toFixed(2)}`,
  euro: (v) => `€${Number(v).toFixed(2)}`,
  accounting: (v) => Number(v).toFixed(2),
  compact: (v) => new Intl.NumberFormat("en-US", { notation: "compact" }).format(Number(v)),
  scientific: (v) => Number(v).toExponential(2),
};

export function formatNumber(value, fmt, kind) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (fmt) {
    if (NAMED[fmt]) return NAMED[fmt](value);
    if (fmt.includes("%")) return sprintf(fmt, value);
  }
  if (typeof value === "boolean") return String(value);
  if (kind === "integer" || Number.isInteger(value)) return INT.format(value);
  return NUM.format(value);
}

export function formatCell(value, column, config) {
  if (value === null || value === undefined) return "";
  const type = config?.type;
  if (type === "number" || type === "progress") return formatNumber(value, config.format, column.kind);
  if (type === "date" || type === "datetime") return formatDate(value, config.format, type);
  if (column.kind === "integer" || column.kind === "number") return formatNumber(value, null, column.kind);
  if (column.kind === "bool") return value ? "true" : "false";
  return String(value);
}

export function formatDate(value, fmt, type) {
  const text = String(value);
  if (!fmt) return type === "date" ? text.slice(0, 10) : text;
  const d = new Date(text.length <= 10 ? `${text}T00:00:00` : text.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return text;
  const pad = (n) => String(n).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return fmt
    .replace("YYYY", d.getFullYear())
    .replace("MMM", months[d.getMonth()])
    .replace("MM", pad(d.getMonth() + 1))
    .replace("DD", pad(d.getDate()))
    .replace("HH", pad(d.getHours()))
    .replace("mm", pad(d.getMinutes()));
}

export function compareValues(a, b) {
  if (a === null || a === undefined) return b === null || b === undefined ? 0 : 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

export function toCsv(columns, rows) {
  const esc = (v) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = columns.map((c) => esc(c.name)).join(",");
  return [head, ...rows.map((r) => r.map(esc).join(","))].join("\n");
}
