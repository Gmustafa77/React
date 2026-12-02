import { useEffect, useMemo, useRef, useState } from "react";
import { FormContext, useApp } from "../context/AppContext";
import Icon from "./Icon";
import { Block } from "./Renderer";

/** Client-only UI state (open expander, selected tab…) that survives reruns, keyed by element id.
 *  When the script changes the requested state (e.g. expanded=True → False) the new value is followed. */
function useUiState(id, initial, syncProp) {
  const { uiState } = useApp();
  const stored = uiState.get(id);
  let start = initial;
  if (stored) start = syncProp !== undefined && stored.prop !== syncProp ? syncProp : stored.value;
  const [value, setValue] = useState(start);
  const propRef = useRef(syncProp);
  useEffect(() => {
    if (syncProp !== undefined && propRef.current !== syncProp) {
      propRef.current = syncProp;
      setValue(syncProp);
    }
  }, [syncProp]);
  useEffect(() => {
    uiState.set(id, { value, prop: syncProp });
  }, [uiState, id, value, syncProp]);
  return [value, setValue];
}

const GAPS = { small: "var(--gap-sm)", medium: "var(--gap-md)", large: "var(--gap-lg)" };

export function Columns({ node }) {
  const p = node.p;
  const align = { top: "flex-start", center: "center", bottom: "flex-end" }[p.valign] || "flex-start";
  return (
    <div className="stHorizontalBlock" data-testid="stHorizontalBlock" style={{ gap: GAPS[p.gap] || GAPS.small, alignItems: align }}>
      {node.c.map((col) => (
        <div key={col.id} className={`stColumn${p.border ? " bordered" : ""}`} data-testid="stColumn"
          style={{ flex: `${col.p.weight} 1 0%` }}>
          <Block node={col} />
        </div>
      ))}
    </div>
  );
}

export function Tabs({ node }) {
  const [active, setActive] = useUiState(node.id, 0);
  const [mounted, setMounted] = useState(() => new Set([active]));
  const idx = Math.min(active, Math.max(0, node.c.length - 1));
  const listRef = useRef(null);
  const select = (i) => {
    setActive(i);
    setMounted((m) => new Set(m).add(i));
  };
  const onKey = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = (idx + (e.key === "ArrowRight" ? 1 : -1) + node.c.length) % node.c.length;
    select(next);
    const btn = listRef.current && listRef.current.querySelectorAll("[role=tab]")[next];
    if (btn) btn.focus();
  };
  return (
    <div className="stTabs" data-testid="stTabs">
      <div data-baseweb="tab-list" role="tablist" className="tab-list" ref={listRef} onKeyDown={onKey}>
        {node.c.map((tab, i) => (
          <button key={tab.id} type="button" role="tab" data-baseweb="tab" aria-selected={i === idx} tabIndex={i === idx ? 0 : -1}
            className={i === idx ? "active" : undefined} onClick={() => select(i)}>
            {tab.p.label}
          </button>
        ))}
        <div data-baseweb="tab-highlight" className="tab-highlight" />
      </div>
      <div data-baseweb="tab-border" className="tab-border" />
      {node.c.map((tab, i) => (
        <div key={tab.id} data-baseweb="tab-panel" role="tabpanel" hidden={i !== idx} className="tab-panel">
          {i === idx || mounted.has(i) ? <Block node={tab} /> : null}
        </div>
      ))}
    </div>
  );
}

export function Expander({ node }) {
  const p = node.p;
  const [open, setOpen] = useUiState(node.id, p.expanded, p.expanded);
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);
  return (
    <div className={`stExpander${open ? " is-open" : ""}`} data-testid="stExpander">
      <details open={open}>
        <summary onClick={(e) => {
          e.preventDefault();
          setOpen(!open);
        }}>
          {p.icon ? <span className="exp-icon">{p.icon}</span> : null}
          <span className="exp-label">{p.label}</span>
          <Icon name="chevronDown" size={16} className="exp-chevron" />
        </summary>
        <div className="exp-body">{mounted ? <Block node={node} /> : null}</div>
      </details>
    </div>
  );
}

export function Popover({ node }) {
  const p = node.p;
  const [open, setOpen] = useUiState(node.id, false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEsc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <div className="stPopover" data-testid="stPopover" ref={ref}>
      <button type="button" className={`st-btn secondary${p.stretch ? " stretch" : ""}${open ? " pressed" : ""}`} disabled={p.disabled}
        title={p.help || undefined} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        {p.icon ? <span className="btn-icon">{p.icon}</span> : null}
        <span className="btn-label">{p.label}</span>
        <Icon name="chevronDown" size={14} className="pop-chevron" />
      </button>
      {open ? (
        <div className="popover-body" data-testid="stPopoverBody" role="dialog" aria-label={p.label}>
          <Block node={node} />
        </div>
      ) : null}
    </div>
  );
}

export function Container({ node }) {
  const p = node.p;
  const cls = ["stVerticalBlock", p.border ? "bordered" : "", p.key ? `st-key-${p.key}` : "", p.horizontal ? "horizontal" : ""]
    .filter(Boolean).join(" ");
  const style = p.height ? { height: `${p.height}px`, overflowY: "auto" } : undefined;
  return (
    <div className={cls} data-testid={p.border ? "stVerticalBlockBorderWrapper" : "stVerticalBlock"} style={style}>
      <Block node={node} bare />
    </div>
  );
}

export function ChatMessage({ node }) {
  const p = node.p;
  const role = (p.name || "").toLowerCase();
  const avatarTestId = role === "user" ? "stChatMessageAvatarUser" : role === "assistant" ? "stChatMessageAvatarAssistant" : "stChatMessageAvatarCustom";
  let avatar;
  if (p.avatar) avatar = p.avatar;
  else if (role === "user") avatar = <Icon name="user" size={16} />;
  else if (role === "assistant") avatar = <Icon name="sparkles" size={16} />;
  else avatar = (p.name || "?").slice(0, 1).toUpperCase();
  return (
    <div className={`stChatMessage role-${role || "custom"}`} data-testid="stChatMessage">
      <div className="chat-avatar" data-testid={avatarTestId}>{avatar}</div>
      <div className="chat-content" data-testid="stChatMessageContent"><Block node={node} /></div>
    </div>
  );
}

export function Form({ node }) {
  const p = node.p;
  const { trigger } = useApp();
  const values = useRef(new Map());
  const submits = useRef([]);
  const ctx = useMemo(() => ({
    register: (id, v) => values.current.set(id, v),
    set: (id, v) => values.current.set(id, v),
    registerSubmit: (id) => {
      if (!submits.current.includes(id)) submits.current.push(id);
    },
    submit: (id) => trigger(id, true, Object.fromEntries(values.current)),
    submitDefault: () => {
      if (p.enter_to_submit !== false && submits.current.length) trigger(submits.current[0], true, Object.fromEntries(values.current));
    },
  }), [trigger, p.enter_to_submit]);
  return (
    <FormContext.Provider value={ctx}>
      <form className={`stForm${p.border ? " bordered" : ""}`} data-testid="stForm" onSubmit={(e) => e.preventDefault()}>
        <Block node={node} />
      </form>
    </FormContext.Provider>
  );
}

export function Status({ node }) {
  const p = node.p;
  const [open, setOpen] = useUiState(node.id, p.expanded, p.expanded);
  let icon = <span className="spinner small" />;
  if (p.state === "complete") icon = <Icon name="checkCircle" size={18} className="ok" />;
  if (p.state === "error") icon = <Icon name="xCircle" size={18} className="err" />;
  return (
    <div className={`stStatus stExpander state-${p.state}${open ? " is-open" : ""}`} data-testid="stExpander">
      <details open={open}>
        <summary onClick={(e) => {
          e.preventDefault();
          setOpen(!open);
        }}>
          <span className="status-icon">{icon}</span>
          <span className="exp-label">{p.label}</span>
          <Icon name="chevronDown" size={16} className="exp-chevron" />
        </summary>
        <div className="exp-body"><Block node={node} /></div>
      </details>
      {p.state === "running" ? <div className="status-progress" aria-hidden="true" /> : null}
    </div>
  );
}

export function Empty({ node }) {
  if (!node.c.length) return null;
  return <Block node={node} bare />;
}
