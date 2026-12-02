import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";

let plotlyPromise = null;
function loadPlotly() {
  if (!plotlyPromise) plotlyPromise = import("plotly.js-dist-min").then((m) => m.default || m);
  return plotlyPromise;
}

// Default colour sequence of the design system. Only used where a figure does not set its own colours —
// every colour, axis, label and value that the Python code sets is kept exactly as produced.
const COLORWAY = ["#2563eb", "#7c3aed", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#14b8a6", "#8b5cf6", "#64748b"];

function cssVar(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

// Equivalent of st.plotly_chart(theme="streamlit"): a theme-aware default template.
// Explicit figure settings (colours, fonts set by style_figure, …) still win.
function appTemplate(dark) {
  const text = cssVar("--text", dark ? "#e6eaf2" : "#0f172a");
  const muted = cssVar("--text-2", dark ? "#a3adc2" : "#475569");
  const grid = dark ? "rgba(148,163,184,0.14)" : "rgba(15,23,42,0.07)";
  const line = dark ? "rgba(148,163,184,0.28)" : "rgba(15,23,42,0.16)";
  const font = cssVar("--font-sans", "Inter, system-ui, sans-serif");
  const axis = {
    gridcolor: grid, linecolor: line, zerolinecolor: line, tickcolor: line, automargin: true,
    title: { font: { color: muted, size: 12 } }, tickfont: { color: muted, size: 11 },
  };
  return {
    data: {},
    layout: {
      font: { family: font, color: text, size: 12 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      colorway: COLORWAY,
      title: { font: { color: text, size: 15 }, x: 0.01, xanchor: "left" },
      legend: { font: { color: muted, size: 11 }, bgcolor: "rgba(0,0,0,0)" },
      hoverlabel: {
        bgcolor: dark ? "#0f172a" : "#ffffff",
        bordercolor: dark ? "#334155" : "#e2e8f0",
        font: { color: text, family: font, size: 12 },
      },
      xaxis: axis,
      yaxis: axis,
      polar: { bgcolor: "rgba(0,0,0,0)" },
      coloraxis: { colorbar: { tickfont: { color: muted }, title: { font: { color: muted } }, outlinewidth: 0 } },
    },
  };
}

function prepare(figure, themeName, dark, stretch) {
  const data = figure.data || [];
  const layout = { ...(figure.layout || {}) };
  if (themeName === "streamlit") layout.template = appTemplate(dark);
  if (stretch) {
    delete layout.width;
    layout.autosize = true;
  }
  if (!layout.height) layout.height = 450;
  return { data, layout };
}

function toPoint(p) {
  return {
    x: p.x, y: p.y, z: p.z, curve_number: p.curveNumber, point_number: p.pointNumber,
    point_index: p.pointIndex ?? p.pointNumber, label: p.label, value: p.value, customdata: p.customdata,
  };
}

export default function PlotlyChart({ node }) {
  const { theme, trigger } = useApp();
  const ref = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const p = node.p;

  useEffect(() => {
    let alive = true;
    const el = ref.current;
    loadPlotly()
      .then((Plotly) => {
        if (!alive || !el) return;
        const fig = prepare(p.figure, p.theme, theme === "dark", p.stretch !== false);
        const config = { displaylogo: false, responsive: true, ...(p.config || {}) };
        return Plotly.react(el, fig.data, fig.layout, config).then(() => {
          if (!alive) return;
          setReady(true);
          if (p.selectable && typeof el.removeAllListeners === "function") {
            el.removeAllListeners("plotly_click");
            el.removeAllListeners("plotly_selected");
            const send = (ev) => {
              if (!ev || !ev.points || !ev.points.length) return;
              trigger(p.id, { points: ev.points.map(toPoint) });
            };
            el.on("plotly_click", send);
            el.on("plotly_selected", send);
          }
        });
      })
      .catch((err) => setError(String(err)));
    return () => {
      alive = false;
    };
  }, [p.figure, p.config, p.theme, p.selectable, p.id, theme, trigger, p.stretch]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => {
      loadPlotly().then((Plotly) => {
        if (el && el.data) Plotly.Plots.resize(el);
      });
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      loadPlotly().then((Plotly) => Plotly.purge(el));
    };
  }, []);

  const height = (p.figure && p.figure.layout && p.figure.layout.height) || 450;
  return (
    <div className={`stPlotlyChart${p.selectable ? " is-selectable" : ""}`} data-testid="stPlotlyChart">
      {error ? <div className="chart-error">Chart could not be rendered: {error}</div> : null}
      {!ready && !error ? <div className="chart-skeleton" style={{ height }} aria-hidden="true" /> : null}
      <div ref={ref} className="plotly-host" />
    </div>
  );
}
