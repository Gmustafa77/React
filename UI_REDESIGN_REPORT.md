# UI redesign — change & verification report

## Scope
Frontend only. **No backend, API, business-logic, SQL, prompt or Python file was changed.**
The request/stream protocol, widget ids and payload formats are identical to v1.

| Kept unchanged (logic) | Changed (presentation) |
|---|---|
| `services/api.js`, `hooks/useScriptRunner.js`, `context/AppContext.jsx`, `utils/format.js`, `utils/tree.js`, `utils/wav.js` | `App.jsx`, `components/*` (markup + classes), all CSS (new design system), `index.html` |
| Widget behaviour: values, forms, triggers, downloads, chart clicks, voice recording, theme rerun, URL routing | New: `components/Icon.jsx` (inline SVG icons), `utils/pages.js` (page icon/group/description labels) |

Every element type the backend can send is still rendered (same 40-entry registry). The Streamlit sidebar is now the
**Workspace** drawer (same content); top navigation is now the left rail (same pages, order and URLs).
Brand text in the Python status strip (badge + title) is hidden because it is shown in the rail; its status line and all
telemetry pills remain.

## Verification performed
| Check | Result |
|---|---|
| All 18 source files compile (TypeScript JSX parser) | ✅ 0 errors |
| `npm test` equivalent (`node --test tests/utils.test.js`) | ✅ 7/7 passed |
| Rendered in Microsoft Edge 158 (Playwright) at 1440×900 and 390×844, light and dark: AI Assistant, Deep Dive, Risk & Findings, Data Explorer, Documentation, login screen, Workspace drawer, collapsed rail, ⋮ menu, mobile navigation, multiselect menu, toast | ✅ no page or console errors |
| Protocol check in the browser: chat send, button, toggle, multiselect, theme switch, page navigation, segmented radio, PIN form submit | ✅ identical payloads to v1 (`{page, theme, updates, trigger}`) |

The browser checks used representative page trees (built from the app's real CSS/HTML for the header, KPI cards and
AI Assistant), served by a stub of the same endpoints, because the sandbox could not run your full backend or
`npm install` (registry blocked). Fonts/emoji in that sandbox differed from Windows.

## Please verify on your machine
1. `npm install` then `npm run dev` with the backend running.
2. Click through each page (checklist: filters, tabs, chart click-to-filter on Deep Dive, chat + voice, downloads after PIN, login/sign out, theme toggle).
3. `npm run build` if you serve the built app from FastAPI.
