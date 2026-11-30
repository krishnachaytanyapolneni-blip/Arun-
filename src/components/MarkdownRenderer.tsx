import { useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { copyTextToClipboard } from "../utils/clipboard";

interface CodeBlockProps {
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-3.5 rounded-xl overflow-hidden bg-[#0B0E13] border border-white/[0.08] max-w-full">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#12161F] border-b border-white/[0.06]">
        <span className="text-xs font-mono text-slate-400 lowercase">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
          aria-label={copied ? "Code copied" : "Copy code"}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto max-w-full">
        <pre className="p-3.5 text-[13px] leading-[1.6] font-mono text-slate-200 m-0">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

function extractTextContent(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(extractTextContent).join("");
  if (children && typeof children === "object" && "props" in children) {
    const props = (children as { props?: { children?: ReactNode } }).props;
    return extractTextContent(props?.children);
  }
  return "";
}

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="text-[15px] leading-[1.68] text-slate-200 break-words space-y-3">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-semibold text-white mt-4 mb-2 first:mt-0 tracking-tight">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-[family-name:var(--font-display)] text-base sm:text-lg font-semibold text-white mt-4 mb-2 first:mt-0 tracking-tight">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-[family-name:var(--font-display)] text-[15px] sm:text-base font-semibold text-slate-100 mt-3 mb-1.5 first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="leading-[1.68] text-slate-200 my-2.5 first:mt-0 last:mb-0">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-white">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-100">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 my-2.5 space-y-1.5 text-slate-200 marker:text-emerald-400/80">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 my-2.5 space-y-1.5 text-slate-200 marker:text-emerald-400/80 marker:font-mono marker:text-xs">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-[1.65] pl-0.5">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-xl bg-white/[0.03] border border-white/[0.08] px-4 py-3 text-slate-300 italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4 border-t border-white/[0.08]" />,
          a: ({ href, children }) => {
            const safeHref =
              href && (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:"))
                ? href
                : undefined;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 underline underline-offset-4 decoration-emerald-400/40 hover:decoration-emerald-300 hover:text-emerald-300 transition-colors"
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="my-3.5 overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-sm border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-white/[0.04] text-slate-200 font-medium border-b border-white/[0.08]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 text-xs font-semibold text-slate-200 whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2.5 text-slate-300 border-t border-white/[0.05] tabular-nums">
              {children}
            </td>
          ),
          pre: ({ children }) => {
            const child = Array.isArray(children) ? children[0] : children;
            if (child && typeof child === "object" && "props" in child) {
              const codeProps = (child as { props?: { className?: string; children?: ReactNode } }).props;
              const match = /language-([\w-]+)/.exec(codeProps?.className || "");
              const language = match ? match[1] : "";
              const codeString = extractTextContent(codeProps?.children).replace(/\n$/, "");
              return <CodeBlock language={language} code={codeString} />;
            }
            return (
              <CodeBlock
                language=""
                code={extractTextContent(children).replace(/\n$/, "")}
              />
            );
          },
          code: ({ className, children }) => {
            return (
              <code
                className={`font-mono text-[13px] px-1.5 py-0.5 rounded-md bg-white/[0.08] text-emerald-300 ${className ?? ""}`}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
