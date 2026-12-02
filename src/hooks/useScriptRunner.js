import { useCallback, useEffect, useRef, useState } from "react";
import { SessionExpiredError, createSession, runScript } from "../services/api";
import { mergeTree } from "../utils/tree";

const THEME_KEY = "datatalk.theme";

function pageFromLocation() {
  return decodeURIComponent(window.location.pathname.replace(/^\/+|\/+$/g, ""));
}

export function initialTheme() {
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Owns the browser session and the run loop (unchanged behaviour).
 * Interactions are queued and sent one at a time (the backend runs one script per session at a time),
 * consecutive plain value changes are merged into one request, exactly one trigger per request.
 */
export function useScriptRunner() {
  const [tree, setTree] = useState(null);
  const [running, setRunning] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [fatal, setFatal] = useState(null);
  const [theme, setThemeState] = useState(initialTheme);

  const sessionRef = useRef(null);
  const queueRef = useRef([]);
  const busyRef = useRef(false);
  const pageRef = useRef(pageFromLocation());
  const themeRef = useRef(theme);
  const treeRef = useRef(null);

  const process = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setRunning(true);
    try {
      while (queueRef.current.length) {
        const item = queueRef.current.shift();
        const payload = { page: pageRef.current, theme: themeRef.current, updates: item.updates || {}, trigger: item.trigger || null };
        let attempts = 0;
        for (;;) {
          try {
            if (!sessionRef.current) sessionRef.current = await createSession();
            await runScript(sessionRef.current, payload, (msg) => {
              if (msg.type === "snapshot") {
                const merged = mergeTree(msg.tree, treeRef.current);
                setTree({ ...merged, partial: true });
              } else if (msg.type === "final") {
                treeRef.current = msg.tree;
                setTree(msg.tree);
                if (msg.toasts && msg.toasts.length) setToasts((t) => [...t, ...msg.toasts]);
                const nav = msg.tree.nav;
                if (nav && nav.current !== undefined) syncUrl(nav, pageRef);
              } else if (msg.type === "fatal") {
                setFatal(msg.message);
              }
            });
            setFatal(null);
            break;
          } catch (err) {
            if (err instanceof SessionExpiredError && attempts === 0) {
              // Like a Streamlit reconnect: a fresh session starts from the initial state.
              sessionRef.current = null;
              payload.updates = {};
              payload.trigger = null;
              attempts += 1;
              continue;
            }
            setFatal(err.message || String(err));
            break;
          }
        }
      }
    } finally {
      busyRef.current = false;
      setRunning(false);
    }
  }, []);

  const enqueue = useCallback((item) => {
    const q = queueRef.current;
    const last = q[q.length - 1];
    if (last && !last.trigger && !item.trigger) {
      last.updates = { ...last.updates, ...item.updates };
    } else {
      q.push({ updates: item.updates || {}, trigger: item.trigger || null });
    }
    process();
  }, [process]);

  const setWidget = useCallback((id, value) => enqueue({ updates: { [id]: value } }), [enqueue]);
  const trigger = useCallback((id, value = true, updates = {}) => enqueue({ updates, trigger: { id, value } }), [enqueue]);
  const rerun = useCallback(() => enqueue({ updates: {} }), [enqueue]);

  const navigate = useCallback((urlPath) => {
    const path = urlPath ? `/${urlPath}` : "/";
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
    pageRef.current = urlPath || "";
    enqueue({ updates: {} });
  }, [enqueue]);

  const setTheme = useCallback((value) => {
    window.localStorage.setItem(THEME_KEY, value);
    themeRef.current = value;
    setThemeState(value);
    enqueue({ updates: {} });  // st.context.theme changed → rerun, like Streamlit
  }, [enqueue]);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  useEffect(() => {
    const onPop = () => {
      pageRef.current = pageFromLocation();
      enqueue({ updates: {} });
    };
    window.addEventListener("popstate", onPop);
    enqueue({ updates: {} });
    return () => window.removeEventListener("popstate", onPop);
  }, [enqueue]);

  return { tree, running, toasts, fatal, theme, setWidget, trigger, rerun, navigate, setTheme, dismissToast };
}

function syncUrl(nav, pageRef) {
  // Keep the address bar on the page the server actually rendered (unknown paths fall back to the default page).
  const wanted = pageRef.current;
  const page = nav.pages.find((p) => p.url_path === nav.current);
  if (!page) return;
  const valid = nav.pages.some((p) => p.url_path === wanted || p.path === wanted);
  if (!valid && wanted) {
    pageRef.current = page.url_path;
    window.history.replaceState({}, "", page.url_path ? `/${page.url_path}` : "/");
  }
}
