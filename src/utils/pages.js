// Presentation metadata for the navigation and the top bar (labels only — the pages themselves,
// their order and their URLs still come from the backend's st.navigation).

export const PAGE_META = {
  assistant: { icon: "sparkles", group: "Analyze", blurb: "Ask questions in plain English and explore the live portfolio." },
  "deep-dive": { icon: "layers", group: "Analyze", blurb: "Slice performance, trends and credit risk across every dimension." },
  intelligence: { icon: "lightbulb", group: "Analyze", blurb: "Credit decisions, disbursals and portfolio mix at a glance." },
  risk: { icon: "shield", group: "Monitor", blurb: "Findings, risk register, watchlist and anomaly detection." },
  explorer: { icon: "table", group: "Data", blurb: "Filter, preview and export the loan-level dataset." },
  documentation: { icon: "book", group: "Help", blurb: "How DataTalk.AI works — metrics, rules and architecture." },
};

export const metaFor = (page) => PAGE_META[page && (page.path || page.url_path)] || { icon: null, group: "Pages", blurb: "" };
