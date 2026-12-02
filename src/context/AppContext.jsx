import { createContext, useContext } from "react";

// Shared by every rendered element: send widget values / triggers to the backend,
// remember client-only UI state (open expanders, selected tabs) and the active theme.
export const AppContext = createContext({
  setWidget: () => {},
  trigger: () => {},
  navigate: () => {},
  running: false,
  theme: "light",
  uiState: new Map(),
});

export const useApp = () => useContext(AppContext);

// Forms collect their widget values locally and send them together on submit (st.form semantics).
export const FormContext = createContext(null);
export const useForm = () => useContext(FormContext);
