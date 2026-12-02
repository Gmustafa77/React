import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

const REMARK = [remarkGfm];
const REHYPE_HTML = [rehypeRaw];
const REHYPE_SAFE = [];

const COMPONENTS = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  table: ({ node, ...props }) => (
    <div className="md-table-wrap"><table {...props} /></div>
  ),
};

// st.markdown / st.caption — react-markdown + GFM, raw HTML when the page allows it (same as before).
export default function Markdown({ body, html = false, caption = false, help }) {
  return (
    <div className={caption ? "stCaption" : "stMarkdown"} data-testid={caption ? "stCaption" : "stMarkdown"}>
      <div data-testid="stMarkdownContainer" className={caption ? "caption-text" : "md"}>
        <ReactMarkdown remarkPlugins={REMARK} rehypePlugins={html ? REHYPE_HTML : REHYPE_SAFE} components={COMPONENTS}>
          {body || ""}
        </ReactMarkdown>
      </div>
      {help ? <span className="help-dot" title={help} aria-label={help}>?</span> : null}
    </div>
  );
}

export function isStyleOnly(body) {
  if (!body) return false;
  const stripped = String(body).replace(/<style[\s\S]*?<\/style>/gi, "").trim();
  return stripped === "" && /<style/i.test(body);
}
