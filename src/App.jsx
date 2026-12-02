import { useCallback, useEffect, useMemo, useState } from "react";
import { AppContext } from "./context/AppContext";
import { useScriptRunner } from "./hooks/useScriptRunner";
import { Block } from "./components/Renderer";
import Icon from "./components/Icon";
import { Booting, Dialog, NavRail, Toasts, TopBar, WorkspaceDrawer } from "./components/Shell";

const RAIL_KEY = "datatalk.rail";

export default function App() {
  const runner = useScriptRunner();
  const { tree, running, toasts, fatal, theme, setWidget, trigger, rerun, navigate, setTheme, dismissToast } = runner;
  const [uiState] = useState(() => new Map());
  const [workspace, setWorkspace] = useState(null);
  const [collapsed, setCollapsed] = useState(() => window.localStorage.getItem(RAIL_KEY) === "1");
  const [mobileNav, setMobileNav] = useState(false);

  // Page title / icon (st.set_page_config) and theme.
  useEffect(() => {
    const cfg = tree && tree.page_config;
    if (cfg && cfg.page_title) document.title = cfg.page_title;
  }, [tree]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.body.classList.toggle("theme-dark", theme === "dark");
    document.body.classList.toggle("theme-light", theme !== "dark");
  }, [theme]);
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (e.key === "r" && !e.ctrlKey && !e.metaKey && !e.altKey && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)
        && !(e.target && e.target.isContentEditable)) rerun();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rerun]);

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      window.localStorage.setItem(RAIL_KEY, c ? "0" : "1");
      return !c;
    });
  }, []);
  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [setTheme, theme]);

  // Navigating from inside the workspace panel (e.g. the documentation link) closes the panel.
  const navigateAndClose = useCallback((p) => {
    setWorkspace(false);
    navigate(p);
  }, [navigate]);

  const ctx = useMemo(() => ({ setWidget, trigger, navigate: navigateAndClose, running, theme, uiState }),
    [setWidget, trigger, navigateAndClose, running, theme, uiState]);

  const nav = tree && tree.nav;
  const hasWorkspace = !!(tree && tree.sidebar && tree.sidebar.c && tree.sidebar.c.length);
  const initialOpen = tree && tree.page_config && tree.page_config.initial_sidebar_state === "expanded";
  const workspaceOpen = hasWorkspace && (workspace === null ? !!initialOpen : workspace);
  const auth = !!tree && !nav; // login / registration screens: no navigation yet
  const page = nav ? nav.pages.find((p) => p.url_path === nav.current) : null;

  return (
    <AppContext.Provider value={ctx}>
      <div className={`dt-shell stApp${auth ? " auth" : ""}${nav ? " has-nav" : ""}${collapsed ? " rail-collapsed" : ""}`}
        data-testid="stApp" data-page={page ? page.path : ""}>
        {nav ? (
          <NavRail nav={nav} collapsed={collapsed} mobileOpen={mobileNav} onCollapse={toggleCollapse}
            onCloseMobile={() => setMobileNav(false)} onOpenWorkspace={() => setWorkspace(true)} hasWorkspace={hasWorkspace} />
        ) : null}
        <div className="shell-main">
          {tree ? (
            <TopBar nav={nav} auth={auth} onOpenMobileNav={() => setMobileNav(true)} onOpenWorkspace={() => setWorkspace(true)}
              hasWorkspace={hasWorkspace} onRerun={rerun} onToggleTheme={toggleTheme} />
          ) : null}
          <main className="block-container stMainBlockContainer dt-content" data-testid="stMainBlockContainer" id="main">
            {fatal ? (
              <div className="connection-error" role="alert">
                <Icon name="alert" size={20} />
                <div>
                  <b>We can't reach the DataTalk.AI server.</b>
                  <div className="ce-sub">{fatal}</div>
                </div>
                <button type="button" className="st-btn primary" onClick={rerun}><Icon name="refresh" size={16} /> Retry</button>
              </div>
            ) : null}
            {tree ? <Block node={tree.main} /> : fatal ? null : <Booting />}
          </main>
        </div>
        {hasWorkspace ? <WorkspaceDrawer node={tree.sidebar} open={workspaceOpen} onClose={() => setWorkspace(false)} /> : null}
        {tree && tree.dialog ? <Dialog node={tree.dialog} /> : null}
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </div>
    </AppContext.Provider>
  );
}
