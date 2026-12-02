import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import App from "./App";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/components.css";
import "./styles/app-skin.css";

// No React.StrictMode: its double-invoked effects would start two script runs on load.
createRoot(document.getElementById("root")).render(<App />);
