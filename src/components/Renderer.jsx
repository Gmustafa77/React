import DataFrame from "./DataFrame";
import Markdown, { isStyleOnly } from "./Markdown";
import PlotlyChart from "./PlotlyChart";
import { Alert, Code, ExceptionBox, Html, Iframe, IframeHtml, Metric, PageLink, Spinner, Text } from "./elements";
import { ChatMessage, Columns, Container, Empty, Expander, Form, Popover, Status, Tabs } from "./layout";
import {
  Button, ChatInput, DateInput, DownloadButton, FormSubmitButton, LinkButton, MicRecorder, Multiselect, NumberInput,
  Radio, Selectbox, SelectSlider, Slider, TextArea, TextInput, Toggle,
} from "./widgets";

const MarkdownNode = ({ node }) => <Markdown body={node.p.body} html={node.p.html} caption={node.p.caption} help={node.p.help} />;
const CheckboxNode = ({ node }) => <Toggle node={node} checkbox />;

// Element type (as produced by the backend — unchanged protocol) → React component.
const REGISTRY = {
  markdown: MarkdownNode,
  html: Html,
  text: Text,
  code: Code,
  alert: Alert,
  exception: ExceptionBox,
  metric: Metric,
  dataframe: DataFrame,
  plotly: PlotlyChart,
  spinner: Spinner,
  iframe_html: IframeHtml,
  iframe: Iframe,
  page_link: PageLink,
  button: Button,
  download_button: DownloadButton,
  link_button: LinkButton,
  form_submit_button: FormSubmitButton,
  text_input: TextInput,
  text_area: TextArea,
  number_input: NumberInput,
  checkbox: CheckboxNode,
  toggle: Toggle,
  selectbox: Selectbox,
  radio: Radio,
  multiselect: Multiselect,
  slider: Slider,
  select_slider: SelectSlider,
  date_input: DateInput,
  chat_input: ChatInput,
  mic_recorder: MicRecorder,
  columns: Columns,
  tabs: Tabs,
  expander: Expander,
  popover: Popover,
  container: Container,
  chat_message: ChatMessage,
  form: Form,
  status: Status,
  empty: Empty,
};

// Layout nodes render their own wrapper (keyed containers carry the st-key-<key> class themselves).
const LAYOUT = new Set(["columns", "tabs", "expander", "container", "chat_message", "form", "status", "empty", "popover"]);

export function Element({ node }) {
  const Comp = REGISTRY[node.t];
  if (!Comp) return null;
  if (node.t === "empty" && !node.c.length) return null;
  if (LAYOUT.has(node.t)) {
    return node.stale ? <div className="stale-element"><Comp node={node} /></div> : <Comp node={node} />;
  }
  const hidden = (node.t === "markdown" || node.t === "html") && isStyleOnly(node.p.body);
  const cls = ["element-container", `el-${node.t}`, node.p.key ? `st-key-${node.p.key}` : "", node.stale ? "stale-element" : "",
    hidden ? "style-only" : ""].filter(Boolean).join(" ");
  return (
    <div className={cls} data-testid="stElementContainer">
      <Comp node={node} />
    </div>
  );
}

/** Vertical stack of child elements (Streamlit's stVerticalBlock). */
export function Block({ node, bare = false }) {
  const children = (node.c || []).map((c) => <Element key={c.id} node={c} />);
  if (bare) return <>{children}</>;
  return <div className="stVerticalBlock" data-testid="stVerticalBlock">{children}</div>;
}
