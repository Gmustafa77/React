import { useState } from "react";
import { useApp } from "../context/AppContext";
import Icon from "./Icon";
import Markdown from "./Markdown";

export function Html({ node }) {
  return <div className="stHtml" data-testid="stHtml" dangerouslySetInnerHTML={{ __html: node.p.body }} />;
}

const ALERT_TEST_IDS = { info: "stAlertContentInfo", success: "stAlertContentSuccess", warning: "stAlertContentWarning", error: "stAlertContentError" };
const ALERT_ICONS = { info: "info", success: "checkCircle", warning: "alert", error: "xCircle" };

export function Alert({ node }) {
  const p = node.p;
  return (
    <div className={`stAlert alert-${p.kind}`} data-testid="stAlert" role={p.kind === "error" || p.kind === "warning" ? "alert" : "status"}>
      <div className="alert-inner" data-testid={ALERT_TEST_IDS[p.kind]}>
        <span className="alert-icon" aria-hidden="true">{p.icon ? p.icon : <Icon name={ALERT_ICONS[p.kind] || "info"} size={18} />}</span>
        <div className="alert-body"><Markdown body={p.body} /></div>
      </div>
    </div>
  );
}

export function ExceptionBox({ node }) {
  const p = node.p;
  const [open, setOpen] = useState(false);
  return (
    <div className="stException alert-error" data-testid="stException" role="alert">
      <div className="exc-head">
        <Icon name="xCircle" size={18} />
        <div><b>{p.type}</b><div className="exc-msg">{p.message}</div></div>
      </div>
      {p.traceback ? (
        <>
          <button type="button" className="exc-toggle" onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"} technical details</button>
          {open ? <pre className="exc-trace">{p.traceback}</pre> : null}
        </>
      ) : null}
    </div>
  );
}

export function Code({ node }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(node.p.body).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };
  return (
    <div className="stCode" data-testid="stCode">
      <div className="code-head">
        <span>{node.p.language || "text"}</span>
        <button type="button" className="code-copy" onClick={copy} aria-label="Copy to clipboard">
          <Icon name={copied ? "check" : "copy"} size={14} /> {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre><code className={node.p.language ? `language-${node.p.language}` : undefined}>{node.p.body}</code></pre>
    </div>
  );
}

export function Text({ node }) {
  return <div className="stText" data-testid="stText">{node.p.body}</div>;
}

export function Metric({ node }) {
  const p = node.p;
  let deltaClass = "neutral";
  const negative = p.delta ? String(p.delta).trim().startsWith("-") : false;
  if (p.delta) {
    const good = p.delta_color === "inverse" ? negative : !negative;
    deltaClass = p.delta_color === "off" ? "neutral" : good ? "good" : "bad";
  }
  return (
    <div className={`stMetric${p.border ? " bordered" : ""}`} data-testid="stMetric" title={p.help || undefined}>
      {p.label_visibility === "collapsed" ? null : <div className="metric-label" data-testid="stMetricLabel">{p.label}</div>}
      <div className="metric-value" data-testid="stMetricValue">{p.value}</div>
      {p.delta ? (
        <div className={`metric-delta ${deltaClass}`} data-testid="stMetricDelta">
          {negative ? "↓" : "↑"} {p.delta}
        </div>
      ) : null}
    </div>
  );
}

export function Spinner({ node }) {
  return (
    <div className="stSpinner" data-testid="stSpinner" role="status">
      <span className="spinner" /> <span>{node.p.text}</span>
    </div>
  );
}

const SANDBOX = "allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-downloads";

export function IframeHtml({ node }) {
  const p = node.p;
  return (
    <iframe className="stIFrame" data-testid="stIFrame" title="component" srcDoc={p.html} sandbox={SANDBOX}
      allow="clipboard-write; clipboard-read; autoplay; microphone"
      scrolling={p.scrolling ? "yes" : "no"}
      style={{ width: p.width ? `${p.width}px` : "100%", height: p.height ? `${p.height}px` : 150, border: "none" }} />
  );
}

export function Iframe({ node }) {
  const p = node.p;
  return (
    <iframe className="stIFrame" data-testid="stIFrame" title="embedded page" src={p.src} sandbox={SANDBOX}
      scrolling={p.scrolling ? "yes" : "no"}
      style={{ width: p.width ? `${p.width}px` : "100%", height: p.height ? `${p.height}px` : 150, border: "none" }} />
  );
}

export function PageLink({ node }) {
  const p = node.p;
  const { navigate } = useApp();
  return (
    <div className="stPageLink" data-testid="stPageLink">
      <a href={p.url_path ? `/${p.url_path}` : "/"} className={p.disabled ? "disabled" : undefined} title={p.help || undefined}
        onClick={(e) => {
          e.preventDefault();
          if (!p.disabled) navigate(p.url_path);
        }}>
        {p.icon ? <span className="page-link-icon">{p.icon}</span> : null}
        <span>{p.label}</span>
        <Icon name="chevronRight" size={14} className="page-link-arrow" />
      </a>
    </div>
  );
}
