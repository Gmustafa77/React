import { useMemo, useState } from "react";
import { compareValues, formatCell, formatNumber, toCsv } from "../utils/format";
import Icon from "./Icon";

// st.dataframe: sortable table with a toolbar (search, download as CSV, fullscreen).
// The toolbar keeps Streamlit's data-testid / aria-labels, so the app's export-lock CSS
// (which hides the "Download as CSV" button while downloads are locked) still applies.
export default function DataFrame({ node }) {
  const p = node.p;
  const [sort, setSort] = useState(null); // {i, dir}
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const config = p.column_config || {};
  const visible = useMemo(
    () => p.columns.map((c, i) => ({ ...c, i })).filter((c) => !(config[c.name] && config[c.name].hidden)),
    [p.columns, config],
  );

  const rows = useMemo(() => {
    let out = p.rows;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      out = out.filter((r) => r.some((v) => v !== null && String(v).toLowerCase().includes(q)));
    }
    if (sort) {
      const { i, dir } = sort;
      out = [...out].sort((a, b) => dir * compareValues(a[i], b[i]));
    }
    return out;
  }, [p.rows, query, sort]);

  const download = () => {
    const cols = visible;
    const csv = toCsv(cols.map((c) => ({ name: (config[c.name] && config[c.name].label) || c.name })),
      rows.map((r) => cols.map((c) => r[c.i])));
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}_export.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const height = p.height ? `${p.height}px` : rows.length > 10 ? "420px" : undefined;
  const header = (c) => {
    const cfg = config[c.name];
    const label = (cfg && cfg.label) || c.name;
    const active = sort && sort.i === c.i;
    const numeric = c.kind === "number" || c.kind === "integer";
    const toggle = () => setSort((s) => (s && s.i === c.i ? (s.dir > 0 ? { i: c.i, dir: -1 } : null) : { i: c.i, dir: 1 }));
    return (
      <th key={c.i} className={[c.index ? "index-col" : "", numeric ? "num" : "", active ? "sorted" : ""].filter(Boolean).join(" ")}
        title={(cfg && cfg.help) || undefined} scope="col"
        aria-sort={active ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
        <button type="button" className="th-btn" onClick={toggle}>
          <span>{label}</span>
          <span className="sort-ind" aria-hidden="true">{active ? (sort.dir > 0 ? "▲" : "▼") : "↕"}</span>
        </button>
      </th>
    );
  };

  const filtered = query.trim() ? ` · ${rows.length.toLocaleString()} match` : "";
  return (
    <div className={`stDataFrame${fullscreen ? " fullscreen" : ""}`} data-testid="stDataFrame">
      {fullscreen ? <div className="df-backdrop" onClick={() => setFullscreen(false)} aria-hidden="true" /> : null}
      <div className="df-card">
        <div className="df-toolbar" data-testid="stElementToolbar">
          {searching ? (
            <input className="df-search" autoFocus placeholder="Search table…" value={query} aria-label="Search table"
              onChange={(e) => setQuery(e.target.value)} onBlur={() => !query && setSearching(false)}
              onKeyDown={(e) => e.key === "Escape" && (setQuery(""), setSearching(false))} />
          ) : null}
          <button type="button" aria-label="Search" title="Search" onClick={() => setSearching((s) => !s)}><Icon name="search" size={15} /></button>
          <button type="button" aria-label="Download as CSV" title="Download as CSV" onClick={download}><Icon name="download" size={15} /></button>
          <button type="button" aria-label="Fullscreen" title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={() => setFullscreen((f) => !f)}><Icon name={fullscreen ? "minimize" : "maximize"} size={15} /></button>
        </div>
        <div className="df-scroll" style={{ maxHeight: fullscreen ? undefined : height }}>
          <table>
            <thead>
              <tr>{visible.map(header)}</tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {visible.map((c) => (
                    <Cell key={c.i} value={r[c.i]} column={c} cfg={config[c.name]} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? (
            <div className="df-empty"><Icon name="inbox" size={22} /><span>No rows to display</span></div>
          ) : null}
        </div>
        <div className="df-foot">
          <span>{p.total_rows.toLocaleString()} row{p.total_rows === 1 ? "" : "s"} · {visible.filter((c) => !c.index).length} columns{filtered}</span>
          {p.truncated ? <span>Showing the first {p.rows.length.toLocaleString()} rows</span> : null}
        </div>
      </div>
    </div>
  );
}

function Cell({ value, column, cfg }) {
  const type = cfg && cfg.type;
  if (type === "checkbox" || (!type && column.kind === "bool")) {
    return (
      <td className="center">
        <span className={`bool-pill${value ? " on" : ""}`} aria-label={value ? "true" : "false"}>{value ? "✓" : ""}</span>
      </td>
    );
  }
  if (type === "progress") {
    const min = cfg.min_value ?? 0;
    const max = cfg.max_value ?? 1;
    const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));
    return (
      <td className="progress-cell">
        <div className="progress-wrap">
          <div className="progress-track"><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
          <span>{value === null || value === undefined ? "" : formatNumber(value, cfg.format, column.kind)}</span>
        </div>
      </td>
    );
  }
  if (type === "link" && value) {
    return <td><a href={String(value)} target="_blank" rel="noopener noreferrer">{cfg.display_text || String(value)}</a></td>;
  }
  const numeric = column.kind === "number" || column.kind === "integer";
  return <td className={column.index ? "index-col" : numeric ? "num" : undefined}>{formatCell(value, column, cfg)}</td>;
}
