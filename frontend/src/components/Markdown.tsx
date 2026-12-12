import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

const SAFE_LINK = /^(https:\/\/|mailto:|\/(?!\/)|#)/i;
const SAFE_IMAGE = /^(https:\/\/|\/api\/public\/media\/)/i;

const components: Components = {
  // Sayfanın kendi h1'i var: Markdown başlıkları bir kademe aşağı kayar.
  h1: ({ children }) => <h2 className="mt-10 mb-4 text-2xl font-semibold tracking-tight">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-8 mb-3 text-xl font-semibold tracking-tight">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-6 mb-2 text-lg font-semibold">{children}</h4>,
  h4: ({ children }) => <h5 className="mt-4 mb-2 font-semibold">{children}</h5>,
  h5: ({ children }) => <h6 className="mt-4 mb-2 font-semibold">{children}</h6>,
  h6: ({ children }) => <h6 className="mt-4 mb-2 text-sm font-semibold text-muted">{children}</h6>,
  p: ({ children }) => <p className="my-4 leading-7">{children}</p>,
  ul: ({ children }) => <ul className="my-4 list-disc space-y-1 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-4 list-decimal space-y-1 pl-6">{children}</ol>,
  li: ({ children }) => <li className="leading-7">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-6 border-l-4 border-border pl-4 text-muted">{children}</blockquote>
  ),
  hr: () => <hr className="my-8 border-border" />,
  a: ({ href, children }) => {
    if (!href || !SAFE_LINK.test(href)) {
      return <span>{children}</span>;
    }
    const external = href.startsWith("https://");
    return (
      <a
        href={href}
        className="text-accent underline underline-offset-2 hover:opacity-80"
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  },
  img: ({ src, alt }) => {
    if (typeof src !== "string" || !SAFE_IMAGE.test(src)) {
      return null;
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ""} loading="lazy" className="my-6 h-auto max-w-full rounded-lg border border-border" />
    );
  },
  pre: ({ children }) => (
    <pre className="my-6 overflow-x-auto rounded-lg border border-border bg-surface p-4 font-mono text-sm leading-6 [&>code]:bg-transparent [&>code]:p-0">
      {children}
    </pre>
  ),
  // Dil belirtilmiş bloklarda (className var) renklendirme sınıfları korunur, satır içi kodda kutu stili verilir.
  code: ({ className, children }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded bg-surface px-1 py-0.5 font-mono text-[0.9em]">{children}</code>
    ),
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-border bg-surface px-3 py-2 text-left font-semibold">{children}</th>,
  td: ({ children }) => <td className="border border-border px-3 py-2">{children}</td>,
};

export function Markdown({ content }: { content: string }) {
  return (
    <div className="break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
