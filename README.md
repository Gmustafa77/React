# DataTalk.AI — React front end (v2 · redesigned UI)

Modern, enterprise-grade interface for DataTalk.AI. It renders the pages produced by the **unchanged** Python/FastAPI
backend: same API (`/api/session`, `/api/run`, `/api/download/{token}`), same request payloads, same behaviour.

## Install & run

Requirements: Node.js **20.19+** (22 LTS recommended), backend running on `http://127.0.0.1:8000`.

```powershell
cd frontend
npm install          # installs the new font package (@fontsource-variable/inter) as well
npm run dev          # http://localhost:5173
```

Production build (served by FastAPI from `frontend/dist`):
```powershell
npm run build
```

Tests: `npm test` (formatting, stale-tree merge, WAV encoder, navigation metadata).

## What's new in the UI

| Area | Before | Now |
|---|---|---|
| Navigation | Streamlit-style top links | Dark left navigation rail with grouped pages (Analyze · Monitor · Data · Help), icons, active indicator, collapsible to an icon rail (remembered), slide-in drawer on tablets/phones |
| Header | Plain bar | Sticky glass top bar: breadcrumb, page title + description, live/updating status, light/dark toggle, Workspace button, ⋮ menu (Rerun, theme, Print), progress line while the page updates |
| Sidebar | Streamlit sidebar | **Workspace** drawer (account, download PIN, refresh data, documentation link, business rules) |
| Theme | Streamlit light/dark | Design-token system (colour, type, radius, elevation, motion) with polished light and dark themes; no flash on load |
| Typography | Source Sans | Inter Variable, tuned sizes, tabular numbers for figures |
| Controls | Streamlit defaults | Gradient primary buttons, refined inputs with focus rings, chip multiselect with keyboard navigation, segmented control for horizontal radios, iOS-style switches, dual-thumb range sliders with value chips |
| Data | Basic grid | Card tables: sticky uppercase headers, sort indicators, zebra/hover rows, progress bars, check pills, row/column footer, search · CSV · fullscreen toolbar |
| Charts | Streamlit template | Design-system Plotly template (fonts, grid, hover labels), loading shimmer, auto-hiding modebar — figure data and colours from Python are untouched |
| Feedback | Plain boxes | Icon alerts, toasts with timer, branded boot screen, connection-error card with Retry, dimmed stale content while updating |
| App HTML | — | Python-generated status strip, KPI flip cards, section labels, cards and footer are re-skinned via CSS tokens (no Python change) |

See `DESIGN_SYSTEM.md` for tokens and conventions.
