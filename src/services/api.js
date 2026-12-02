// REST / streaming client for the FastAPI backend (protocol unchanged).

const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || "";

export class SessionExpiredError extends Error {}

export async function createSession() {
  const res = await fetch(`${BASE}/api/session`, { method: "POST" });
  if (!res.ok) throw new Error(`Could not start a session (HTTP ${res.status}).`);
  const data = await res.json();
  return data.session_id;
}

/**
 * Run the page once (with widget changes / one trigger) and stream the result.
 * The backend answers with newline-delimited JSON: zero or more {type:"snapshot"} messages
 * (progress while the script is still running) and one {type:"final"} message.
 */
export async function runScript(sessionId, payload, onMessage) {
  const res = await fetch(`${BASE}/api/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Session-Id": sessionId },
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new SessionExpiredError("session_expired");
  if (!res.ok || !res.body) throw new Error(`The server returned HTTP ${res.status}.`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx = buffer.indexOf("\n");
    while (idx >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (line.trim()) onMessage(JSON.parse(line));
      idx = buffer.indexOf("\n");
    }
  }
  if (buffer.trim()) onMessage(JSON.parse(buffer));
}

export function downloadUrl(token) {
  return `${BASE}/api/download/${encodeURIComponent(token)}`;
}

export function triggerDownload(token, fileName) {
  const a = document.createElement("a");
  a.href = downloadUrl(token);
  a.download = fileName || "";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
