import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { metaFor } from "../utils/pages";
import Icon from "./Icon";
import { Block } from "./Renderer";

// ─────────────────────────────────────────────────────────────────────────────
// Brand
// ─────────────────────────────────────────────────────────────────────────────
export function BrandMark({ size = 34 }) {
  return (
    <span className="brand-mark" style={{ height: size, minWidth: size * 1.35 }} aria-label="EXL">
      <span className="brand-exl" style={{ fontSize: size * 0.46 }}>EXL</span>
    </span>
  );
}

function Brand({ collapsed }) {
  return (
    <div className="brand">
      <BrandMark />
      {collapsed ? null : (
        <div className="brand-text">
          <div className="brand-name">DataTalk<span>.AI</span></div>
          <div className="brand-sub">Loan Portfolio Intelligence</div>
        </div>
      )}
    </div>
  );
}

function NavIcon({ page }) {
  const meta = metaFor(page);
  if (meta.icon) return <Icon name={meta.icon} size={18} />;
  return <span className="nav-emoji">{page.icon || "•"}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Left navigation (st.navigation pages)
// ─────────────────────────────────────────────────────────────────────────────
export function NavRail({ nav, collapsed, mobileOpen, onCollapse, onCloseMobile, onOpenWorkspace, hasWorkspace }) {
  const { navigate } = useApp();
  const groups = [];
  for (const page of nav.pages) {
    const g = metaFor(page).group;
    let grp = groups.find((x) => x.name === g);
    if (!grp) {
      grp = { name: g, pages: [] };
      groups.push(grp);
    }
    grp.pages.push(page);
  }
  return (
    <>
      {mobileOpen ? <div className="rail-scrim" onClick={onCloseMobile} aria-hidden="true" /> : null}
      <aside className={`nav-rail${collapsed ? " collapsed" : ""}${mobileOpen ? " mobile-open" : ""}`} aria-label="Main navigation">
        <div className="rail-head">
          <Brand collapsed={collapsed} />
          <button type="button" className="icon-btn rail-close" aria-label="Close navigation" onClick={onCloseMobile}>
            <Icon name="x" />
          </button>
        </div>
        <nav className="rail-nav" data-testid="stTopNavLinkContainer">
          {groups.map((g) => (
            <div key={g.name} className="rail-group">
              {collapsed ? <div className="rail-divider" /> : <div className="rail-group-label">{g.name}</div>}
              {g.pages.map((p) => {
                const active = p.url_path === nav.current;
                return (
                  <a key={p.path} href={p.url_path ? `/${p.url_path}` : "/"} data-testid="stTopNavLink"
                    className={`rail-link${active ? " active" : ""}`} aria-current={active ? "page" : undefined}
                    title={collapsed ? p.title : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(p.url_path);
                      onCloseMobile();
                    }}>
                    <span className="rail-icon"><NavIcon page={p} /></span>
                    {collapsed ? null : <span className="rail-text">{p.title}</span>}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="rail-foot">
          {hasWorkspace ? (
            <button type="button" className="rail-link as-button" onClick={onOpenWorkspace} title={collapsed ? "Workspace" : undefined}>
              <span className="rail-icon"><Icon name="sliders" size={18} /></span>
              {collapsed ? null : <span className="rail-text">Workspace</span>}
            </button>
          ) : null}
          <button type="button" className="rail-link as-button rail-collapse" onClick={onCollapse}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} title={collapsed ? "Expand" : undefined}>
            <span className="rail-icon"><Icon name={collapsed ? "chevronsRight" : "chevronsLeft"} size={18} /></span>
            {collapsed ? null : <span className="rail-text">Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Top bar
// ─────────────────────────────────────────────────────────────────────────────
export function TopBar({ nav, onOpenMobileNav, onOpenWorkspace, hasWorkspace, onRerun, onToggleTheme, auth }) {
  const { running, theme } = useApp();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
    };
    const esc = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const page = nav ? nav.pages.find((p) => p.url_path === nav.current) : null;
  const meta = page ? metaFor(page) : null;
  return (
    <header className="topbar" data-testid="stHeader">
      <div className={`topbar-progress${running ? " on" : ""}`} aria-hidden="true" />
      <div className="topbar-left">
        {auth ? (
          <Brand />
        ) : (
          <>
            <button type="button" className="icon-btn mobile-only" aria-label="Open navigation" onClick={onOpenMobileNav}>
              <Icon name="menu" />
            </button>
            {page ? (
              <div className="page-heading">
                <div className="crumbs"><span>DataTalk.AI</span><Icon name="chevronRight" size={12} /><span>{meta.group}</span></div>
                <h1 className="page-title">{page.title}</h1>
                {meta.blurb ? <p className="page-blurb">{meta.blurb}</p> : null}
              </div>
            ) : null}
          </>
        )}
      </div>
      <div className="topbar-right">
        <span className={`run-pill${running ? " busy" : ""}`} data-testid="stStatusWidget" role="status" aria-live="polite">
          {running ? <><span className="spinner small" /> Updating…</> : <><span className="live-dot" /> Live</>}
        </span>
        <button type="button" className="icon-btn" onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        {hasWorkspace ? (
          <button type="button" className="st-btn secondary workspace-btn" onClick={onOpenWorkspace}>
            <Icon name="sliders" size={16} /> <span className="btn-label">Workspace</span>
          </button>
        ) : null}
        <div className="menu-wrap" ref={menuRef}>
          <button type="button" className="icon-btn" aria-label="More options" aria-haspopup="menu" aria-expanded={menu}
            onClick={() => setMenu(!menu)}><Icon name="more" /></button>
          {menu ? (
            <div className="main-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => { setMenu(false); onRerun(); }}>
                <Icon name="refresh" size={16} /> Rerun page <kbd>R</kbd>
              </button>
              <button type="button" role="menuitem" onClick={() => { setMenu(false); onToggleTheme(); }}>
                <Icon name={theme === "dark" ? "sun" : "moon"} size={16} /> {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
              <button type="button" role="menuitem" onClick={() => { setMenu(false); window.print(); }}>
                <Icon name="printer" size={16} /> Print page
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Workspace drawer (st.sidebar content: account, download PIN, session, rules)
// ─────────────────────────────────────────────────────────────────────────────
export function WorkspaceDrawer({ node, open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);
  return (
    <>
      <div className={`drawer-scrim${open ? " on" : ""}`} onClick={onClose} aria-hidden="true" />
      <aside className={`stSidebar drawer${open ? " open" : ""}`} data-testid="stSidebar" aria-hidden={!open}
        aria-label="Workspace" inert={!open || undefined}>
        <div className="drawer-head">
          <div>
            <div className="drawer-title">Workspace</div>
            <div className="drawer-sub">Account, downloads, session and business rules</div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close workspace panel" onClick={onClose}><Icon name="x" /></button>
        </div>
        <div className="drawer-body sidebar-content" data-testid="stSidebarContent">
          <Block node={node} />
        </div>
      </aside>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Toasts, dialogs, boot screen
// ─────────────────────────────────────────────────────────────────────────────
export function Toasts({ toasts, onDismiss }) {
  return (
    <div className="toast-stack" data-testid="stToastContainer" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    const id = setTimeout(() => onDismiss(toast.id), 4500);
    return () => clearTimeout(id);
  }, [toast.id, onDismiss]);
  return (
    <div className="toast" data-testid="stToast" role="status">
      <span className="toast-icon">{toast.icon ? toast.icon : <Icon name="checkCircle" size={18} />}</span>
      <span className="toast-body">{toast.body}</span>
      <button type="button" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}><Icon name="x" size={14} /></button>
      <span className="toast-timer" aria-hidden="true" />
    </div>
  );
}

export function Dialog({ node }) {
  const { trigger } = useApp();
  const close = () => trigger("__dialog_close__", true);
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && trigger("__dialog_close__", true);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [trigger]);
  return (
    <div className="modal-backdrop" role="presentation" onClick={close}>
      <div className={`modal dialog-${node.p.width || "small"}`} role="dialog" aria-modal="true" aria-label={node.p.title}
        data-testid="stDialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{node.p.title}</h3>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}><Icon name="x" /></button>
        </div>
        <div className="modal-body"><Block node={node} /></div>
      </div>
    </div>
  );
}

export function Booting() {
  return (
    <div className="booting" role="status" aria-live="polite">
      <BrandMark size={52} />
      <div className="booting-title">DataTalk<span>.AI</span></div>
      <div className="booting-sub">Connecting to your workspace…</div>
      <div className="booting-bar"><i /></div>
    </div>
  );
}
