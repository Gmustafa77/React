import { useEffect, useMemo, useRef, useState } from "react";
import { useApp, useForm } from "../context/AppContext";
import { triggerDownload } from "../services/api";
import { blobToWavBase64 } from "../utils/wav";
import Icon from "./Icon";

// ─────────────────────────────────────────────────────────────────────────────
// shared helpers (behaviour unchanged — only the presentation is new)
// ─────────────────────────────────────────────────────────────────────────────
const valueKey = (v) => JSON.stringify(v ?? null);

/** Local value that follows the server value; commits go to the form (if any) or straight to the backend. */
function useWidget(p) {
  const { setWidget } = useApp();
  const form = useForm();
  const inForm = !!(form && p.form);
  const [local, setLocal] = useState(p.value);
  const serverKey = valueKey(p.value) + (p.nonce || "");
  useEffect(() => {
    setLocal(p.value);
    if (inForm) form.register(p.id, p.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverKey, p.id]);
  const commit = (v) => {
    setLocal(v);
    if (inForm) form.set(p.id, v);
    else if (valueKey(v) !== valueKey(p.value)) setWidget(p.id, v);
  };
  return { local, setLocal, commit, inForm, form };
}

export function WidgetLabel({ p, htmlFor }) {
  if (p.label_visibility === "collapsed") return null;
  const hidden = p.label_visibility === "hidden";
  return (
    <label className="widget-label" htmlFor={htmlFor} data-testid="stWidgetLabel" style={hidden ? { visibility: "hidden" } : undefined}>
      <span>{p.label}</span>
      {p.help ? <span className="help-dot" title={p.help} aria-label={p.help}>?</span> : null}
    </label>
  );
}

const widthStyle = (p) => (p.width ? { width: `${p.width}px` } : undefined);
const btnClass = (p) => `st-btn ${p.kind || "secondary"}${p.stretch ? " stretch" : ""}`;

function MarkdownLabel({ text }) {
  // Button labels support **bold**; render that subset without a full markdown pass.
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className="btn-label">
      {parts.map((part, i) => (part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : part))}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// buttons
// ─────────────────────────────────────────────────────────────────────────────
export function Button({ node }) {
  const p = node.p;
  const { trigger } = useApp();
  return (
    <div className="stButton" data-testid="stButton">
      <button type="button" className={btnClass(p)} data-testid={`stBaseButton-${p.kind || "secondary"}`} disabled={p.disabled}
        title={p.help || undefined} style={widthStyle(p)} onClick={() => trigger(p.id, true)}>
        {p.icon ? <span className="btn-icon">{p.icon}</span> : null}
        <MarkdownLabel text={p.label} />
      </button>
    </div>
  );
}

export function DownloadButton({ node }) {
  const p = node.p;
  const { trigger } = useApp();
  const onClick = () => {
    triggerDownload(p.token, p.file_name);
    if (p.rerun) trigger(p.id, true);
  };
  return (
    <div className="stDownloadButton" data-testid="stDownloadButton">
      <button type="button" className={btnClass(p)} disabled={p.disabled} title={p.help || p.file_name || undefined}
        style={widthStyle(p)} onClick={onClick}>
        {p.icon ? <span className="btn-icon">{p.icon}</span> : null}
        <MarkdownLabel text={p.label} />
      </button>
    </div>
  );
}

export function LinkButton({ node }) {
  const p = node.p;
  return (
    <div className="stLinkButton" data-testid="stLinkButton">
      <a className={btnClass(p)} href={p.url} target="_blank" rel="noopener noreferrer" title={p.help || undefined}
        aria-disabled={p.disabled}>
        <span className="btn-label">{p.label}</span>
        <Icon name="external" size={14} />
      </a>
    </div>
  );
}

export function FormSubmitButton({ node }) {
  const p = node.p;
  const form = useForm();
  const { trigger } = useApp();
  useEffect(() => {
    if (form) form.registerSubmit(p.id);
  }, [form, p.id]);
  const submit = () => (form ? form.submit(p.id) : trigger(p.id, true));
  return (
    <div className="stFormSubmitButton stButton" data-testid="stFormSubmitButton">
      <button type="button" className={btnClass(p)} disabled={p.disabled} title={p.help || undefined} style={widthStyle(p)}
        onClick={submit}>
        {p.icon ? <span className="btn-icon">{p.icon}</span> : null}
        <MarkdownLabel text={p.label} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// text
// ─────────────────────────────────────────────────────────────────────────────
export function TextInput({ node }) {
  const p = node.p;
  const { local, setLocal, commit, inForm, form } = useWidget(p);
  const [show, setShow] = useState(false);
  const id = `ti-${p.id}`;
  return (
    <div className="stTextInput" data-testid="stTextInput">
      <WidgetLabel p={p} htmlFor={id} />
      <div className="input-wrap">
        <input id={id} className={`st-input${p.password ? " has-trailing" : ""}`} type={p.password && !show ? "password" : "text"}
          value={local ?? ""} maxLength={p.max_chars || undefined} placeholder={p.placeholder || ""} disabled={p.disabled}
          autoComplete={p.autocomplete || (p.password ? "new-password" : "off")}
          onChange={(e) => (inForm ? commit(e.target.value) : setLocal(e.target.value))}
          onBlur={() => !inForm && commit(local ?? "")}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            if (inForm) {
              e.preventDefault();
              form.submitDefault();
            } else {
              commit(local ?? "");
            }
          }} />
        {p.password ? (
          <button type="button" className="input-trailing" aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow((s) => !s)}><Icon name={show ? "eyeOff" : "eye"} size={16} /></button>
        ) : null}
      </div>
      {p.max_chars && !inForm ? <div className="input-count">{(local || "").length}/{p.max_chars}</div> : null}
    </div>
  );
}

export function TextArea({ node }) {
  const p = node.p;
  const { local, setLocal, commit, inForm } = useWidget(p);
  const id = `ta-${p.id}`;
  return (
    <div className="stTextArea" data-testid="stTextArea">
      <WidgetLabel p={p} htmlFor={id} />
      <textarea id={id} className="st-input" value={local ?? ""} placeholder={p.placeholder || ""} disabled={p.disabled}
        maxLength={p.max_chars || undefined} style={{ height: p.height ? `${p.height}px` : undefined }}
        onChange={(e) => (inForm ? commit(e.target.value) : setLocal(e.target.value))}
        onBlur={() => !inForm && commit(local ?? "")}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !inForm) commit(local ?? "");
        }} />
    </div>
  );
}

export function NumberInput({ node }) {
  const p = node.p;
  const { local, setLocal, commit } = useWidget(p);
  return (
    <div className="stNumberInput" data-testid="stNumberInput">
      <WidgetLabel p={p} />
      <input className="st-input" type="number" value={local ?? ""} min={p.min ?? undefined} max={p.max ?? undefined}
        step={p.step || 1} disabled={p.disabled} placeholder={p.placeholder || ""}
        onChange={(e) => setLocal(e.target.value)} onBlur={() => commit(local === "" ? null : Number(local))}
        onKeyDown={(e) => e.key === "Enter" && commit(local === "" ? null : Number(local))} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// toggles
// ─────────────────────────────────────────────────────────────────────────────
export function Toggle({ node, checkbox = false }) {
  const p = node.p;
  const { local, commit } = useWidget(p);
  return (
    <div className={checkbox ? "stCheckbox" : "stToggle"} data-testid={checkbox ? "stCheckbox" : "stToggle"}>
      <label className={`toggle-row${p.disabled ? " disabled" : ""}`} title={p.help || undefined}>
        <input type="checkbox" checked={!!local} disabled={p.disabled} onChange={(e) => commit(e.target.checked)}
          className={checkbox ? "st-checkbox" : "st-switch"} role={checkbox ? undefined : "switch"} />
        {p.label_visibility === "collapsed" ? null : <span className="toggle-text">{p.label}</span>}
        {p.help ? <span className="help-dot" title={p.help} aria-label={p.help}>?</span> : null}
      </label>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// selection
// ─────────────────────────────────────────────────────────────────────────────
export function Selectbox({ node }) {
  const p = node.p;
  const { local, commit } = useWidget(p);
  const id = `sb-${p.id}`;
  return (
    <div className="stSelectbox" data-testid="stSelectbox">
      <WidgetLabel p={p} htmlFor={id} />
      <div data-baseweb="select" className="select-wrap">
        <select id={id} className="st-input st-select" value={local === null || local === undefined ? "" : String(local)}
          disabled={p.disabled} onChange={(e) => commit(e.target.value === "" ? null : Number(e.target.value))}>
          {local === null || local === undefined ? <option value="" disabled>{p.placeholder || "Choose an option"}</option> : null}
          {p.options.map((o, i) => (
            <option key={i} value={i}>{o}</option>
          ))}
        </select>
        <Icon name="chevronDown" size={16} className="select-chevron" />
      </div>
    </div>
  );
}

export function Radio({ node }) {
  const p = node.p;
  const { local, commit } = useWidget(p);
  // Horizontal radios render as a segmented control; vertical ones as option cards.
  return (
    <div className="stRadio" data-testid="stRadio" role="radiogroup" aria-label={p.label}>
      <WidgetLabel p={p} />
      <div className={`radio-options${p.horizontal ? " segmented" : ""}`}>
        {p.options.map((o, i) => (
          <label key={i} className={`radio-option${local === i ? " checked" : ""}${p.disabled ? " disabled" : ""}`}>
            <input type="radio" name={p.id} checked={local === i} disabled={p.disabled} onChange={() => commit(i)} />
            {p.horizontal ? null : <span className="radio-dot" aria-hidden="true" />}
            <span className="radio-text">{o}</span>
            {p.captions && p.captions[i] ? <small className="radio-caption">{p.captions[i]}</small> : null}
          </label>
        ))}
      </div>
    </div>
  );
}

export function Multiselect({ node }) {
  const p = node.p;
  const { local, commit } = useWidget(p);
  const selected = Array.isArray(local) ? local : [];
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const available = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return p.options.map((label, i) => ({ label, i }))
      .filter((o) => !selected.includes(o.i) && (!f || o.label.toLowerCase().includes(f)));
  }, [p.options, selected, filter]);

  useEffect(() => setActive(0), [filter, open]);

  const maxed = p.max_selections && selected.length >= p.max_selections;
  const add = (i) => {
    if (maxed) return;
    commit([...selected, i]);
    setFilter("");
  };
  const remove = (i) => commit(selected.filter((x) => x !== i));

  return (
    <div className="stMultiSelect" data-testid="stMultiSelect" ref={boxRef}>
      <WidgetLabel p={p} />
      <div data-baseweb="select" className={`ms${open ? " open" : ""}${p.disabled ? " disabled" : ""}`}>
        <div className="ms-control" onClick={() => {
          if (p.disabled) return;
          setOpen(true);
          if (inputRef.current) inputRef.current.focus();
        }}>
          <div className="ms-values">
            {selected.map((i) => (
              <span key={i} className="ms-chip" data-baseweb="tag">
                <span className="ms-chip-text" title={p.options[i]}>{p.options[i]}</span>
                {!p.disabled ? (
                  <button type="button" aria-label={`Remove ${p.options[i]}`} onClick={(e) => {
                    e.stopPropagation();
                    remove(i);
                  }}><Icon name="x" size={12} stroke={2.4} /></button>
                ) : null}
              </span>
            ))}
            <input ref={inputRef} className="ms-input" value={filter} disabled={p.disabled}
              placeholder={selected.length ? "" : p.placeholder || "Choose options"}
              aria-label={p.label} aria-expanded={open} role="combobox"
              onChange={(e) => {
                setFilter(e.target.value);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setOpen(true);
                  setActive((a) => Math.min(a + 1, Math.max(0, available.length - 1)));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter" && available.length) {
                  e.preventDefault();
                  add(available[Math.min(active, available.length - 1)].i);
                } else if (e.key === "Backspace" && !filter && selected.length) {
                  remove(selected[selected.length - 1]);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }} />
          </div>
          <div className="ms-actions">
            {selected.length && !p.disabled ? (
              <button type="button" className="ms-clear" aria-label="Clear all" title="Clear all" onClick={(e) => {
                e.stopPropagation();
                commit([]);
              }}><Icon name="x" size={14} /></button>
            ) : null}
            <Icon name="chevronDown" size={16} className="ms-chevron" />
          </div>
        </div>
        {open ? (
          <ul className="ms-menu" role="listbox">
            {maxed ? <li className="ms-empty">You can only select up to {p.max_selections} options.</li> : null}
            {!maxed && available.length === 0 ? <li className="ms-empty">No results</li> : null}
            {!maxed && available.map((o, k) => (
              <li key={o.i} role="option" aria-selected="false" className={k === active ? "active" : undefined}
                onMouseEnter={() => setActive(k)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(o.i);
                }}>{o.label}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// sliders / dates
// ─────────────────────────────────────────────────────────────────────────────
function fmtSlider(v, format) {
  if (v === null || v === undefined) return "";
  if (format && format.includes("%")) {
    const m = format.match(/%(?:\.(\d+))?([df])/);
    if (m) return format.replace(m[0], m[2] === "d" ? String(Math.round(v)) : Number(v).toFixed(Number(m[1] ?? 2)));
  }
  return String(v);
}

const pct = (v, min, max) => (max > min ? ((Number(v) - min) / (max - min)) * 100 : 0);

/** One track with one or two thumbs (both thumbs share the track, like Streamlit's range slider). */
function RangeTrack({ min, max, step, values, disabled, label, onChange, onDone }) {
  const dual = values.length === 2;
  const lo = dual ? pct(values[0], min, max) : 0;
  const hi = pct(dual ? values[1] : values[0], min, max);
  return (
    <div className={`range${dual ? " dual" : ""}${disabled ? " disabled" : ""}`}>
      <div className="range-rail" />
      <div className="range-fill" style={{ left: `${lo}%`, width: `${Math.max(0, hi - lo)}%` }} />
      {values.map((v, k) => (
        <input key={k} type="range" min={min} max={max} step={step} value={v} disabled={disabled}
          aria-label={dual ? `${label} ${k === 0 ? "minimum" : "maximum"}` : label}
          onChange={(e) => onChange(k, Number(e.target.value))} onPointerUp={onDone} onKeyUp={onDone} onBlur={onDone} />
      ))}
    </div>
  );
}

export function Slider({ node }) {
  const p = node.p;
  const { local, setLocal, commit } = useWidget(p);
  const done = () => commit(local);
  if (p.range) {
    const [a, b] = Array.isArray(local) ? local : [p.min, p.max];
    return (
      <div className="stSlider" data-testid="stSlider">
        <WidgetLabel p={p} />
        <div className="slider-values"><span className="slider-chip">{fmtSlider(a, p.format)}</span><span className="slider-chip">{fmtSlider(b, p.format)}</span></div>
        <RangeTrack min={p.min} max={p.max} step={p.step} values={[a, b]} disabled={p.disabled} label={p.label} onDone={done}
          onChange={(k, v) => setLocal(k === 0 ? [Math.min(v, b), b] : [a, Math.max(v, a)])} />
        <div className="slider-bounds"><span>{fmtSlider(p.min, p.format)}</span><span>{fmtSlider(p.max, p.format)}</span></div>
      </div>
    );
  }
  return (
    <div className="stSlider" data-testid="stSlider">
      <WidgetLabel p={p} />
      <div className="slider-values"><span className="slider-chip">{fmtSlider(local, p.format)}</span></div>
      <RangeTrack min={p.min} max={p.max} step={p.step} values={[local ?? p.min]} disabled={p.disabled} label={p.label}
        onDone={done} onChange={(_k, v) => setLocal(v)} />
      <div className="slider-bounds"><span>{fmtSlider(p.min, p.format)}</span><span>{fmtSlider(p.max, p.format)}</span></div>
    </div>
  );
}

export function SelectSlider({ node }) {
  const p = node.p;
  const { local, setLocal, commit } = useWidget(p);
  const max = Math.max(0, p.options.length - 1);
  const done = () => commit(local);
  if (p.range) {
    const [a, b] = Array.isArray(local) ? local : [0, max];
    return (
      <div className="stSlider" data-testid="stSelectSlider">
        <WidgetLabel p={p} />
        <div className="slider-values"><span className="slider-chip">{p.options[a]}</span><span className="slider-chip">{p.options[b]}</span></div>
        <RangeTrack min={0} max={max} step={1} values={[a, b]} disabled={p.disabled} label={p.label} onDone={done}
          onChange={(k, v) => setLocal(k === 0 ? [Math.min(v, b), b] : [a, Math.max(v, a)])} />
        <div className="slider-bounds"><span>{p.options[0]}</span><span>{p.options[max]}</span></div>
      </div>
    );
  }
  return (
    <div className="stSlider" data-testid="stSelectSlider">
      <WidgetLabel p={p} />
      <div className="slider-values"><span className="slider-chip">{p.options[local ?? 0]}</span></div>
      <RangeTrack min={0} max={max} step={1} values={[local ?? 0]} disabled={p.disabled} label={p.label} onDone={done}
        onChange={(_k, v) => setLocal(v)} />
      <div className="slider-bounds"><span>{p.options[0]}</span><span>{p.options[max]}</span></div>
    </div>
  );
}

export function DateInput({ node }) {
  const p = node.p;
  const { local, commit } = useWidget(p);
  if (p.range) {
    const [a, b] = Array.isArray(local) ? [local[0] || "", local[1] || ""] : ["", ""];
    const send = (na, nb) => commit([na, nb].filter(Boolean));
    return (
      <div className="stDateInput" data-testid="stDateInput">
        <WidgetLabel p={p} />
        <div className="date-range">
          <input type="date" className="st-input" value={a} min={p.min || undefined} max={p.max || undefined}
            disabled={p.disabled} aria-label={`${p.label} start`} onChange={(e) => send(e.target.value, b)} />
          <span className="date-sep" aria-hidden="true">→</span>
          <input type="date" className="st-input" value={b} min={p.min || undefined} max={p.max || undefined}
            disabled={p.disabled} aria-label={`${p.label} end`} onChange={(e) => send(a, e.target.value)} />
        </div>
      </div>
    );
  }
  return (
    <div className="stDateInput" data-testid="stDateInput">
      <WidgetLabel p={p} />
      <input type="date" className="st-input" value={local || ""} min={p.min || undefined} max={p.max || undefined}
        disabled={p.disabled} onChange={(e) => e.target.value && commit(e.target.value)} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// chat input + microphone
// ─────────────────────────────────────────────────────────────────────────────
export function ChatInput({ node }) {
  const p = node.p;
  const { trigger } = useApp();
  const [text, setText] = useState("");
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);
  const send = () => {
    if (p.disabled || !text.trim()) return;
    trigger(p.id, text);
    setText("");
  };
  return (
    <div className={`stChatInput${p.disabled ? " disabled" : ""}`} data-testid="stChatInput">
      <Icon name="sparkles" size={18} className="chat-leading" />
      <textarea ref={ref} rows={1} value={text} placeholder={p.placeholder} disabled={p.disabled}
        maxLength={p.max_chars || undefined} aria-label={p.placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }} />
      <button type="button" className="chat-send" aria-label="Send" title="Send (Enter)" disabled={p.disabled || !text.trim()}
        onClick={send}><Icon name="arrowUp" size={18} stroke={2.4} /></button>
    </div>
  );
}

export function MicRecorder({ node }) {
  const p = node.p;
  const { trigger } = useApp();
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef(null);

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setBusy(true);
        try {
          const b64 = await blobToWavBase64(new Blob(chunks, { type: rec.mimeType }));
          trigger(p.id, b64);
        } catch (err) {
          setError("The recording could not be processed.");
        } finally {
          setBusy(false);
        }
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch (err) {
      setError("Microphone access was denied or is not available.");
    }
  };
  const stop = () => {
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
    setRecording(false);
  };
  return (
    <div className="stMicRecorder" data-testid="stMicRecorder">
      <button type="button" className={`mic-btn${recording ? " recording" : ""}${p.stretch ? " stretch" : ""}`}
        disabled={busy} onClick={recording ? stop : start} aria-label={recording ? "Stop recording" : "Start voice input"}
        title={recording ? "Stop recording" : "Voice input"}>
        {busy ? <span className="spinner small" /> : <Icon name={recording ? "stop" : "mic"} size={16} />}
        <span>{busy ? "Transcribing…" : recording ? "Listening… tap to stop" : "Voice input"}</span>
        {recording ? <span className="mic-wave" aria-hidden="true"><i /><i /><i /></span> : null}
      </button>
      {error ? <span className="mic-error" role="alert">{error}</span> : null}
    </div>
  );
}
