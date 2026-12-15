import Markdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

import { cn } from "@/shared/lib/tailwind";

const PLUGINS_MARKDOWN = [remarkGfm, remarkBreaks];

const COMPONENTES_MARKDOWN: Components = {
  h1: ({ children }) => <h3 className="text-base leading-6 font-semibold">{children}</h3>,
  h2: ({ children }) => <h4 className="text-sm leading-5 font-semibold">{children}</h4>,
  h3: ({ children }) => <h5 className="text-sm leading-5 font-medium">{children}</h5>,
  h4: ({ children }) => <h6 className="text-sm leading-5 font-medium">{children}</h6>,
  h5: ({ children }) => <h6 className="text-xs leading-5 font-medium">{children}</h6>,
  h6: ({ children }) => <h6 className="text-xs leading-5 font-medium">{children}</h6>,
  p: ({ children }) => <p className="leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-linha pl-3 text-muted-foreground italic">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-md bg-muted p-2.5 font-mono text-xs">{children}</pre>
  ),
  code: ({ className, children }) => (
    <code
      className={cn(
        "rounded bg-muted px-1 py-0.5 font-mono text-xs",
        className !== undefined && "bg-transparent p-0",
      )}
    >
      {children}
    </code>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all text-primary underline underline-offset-2"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-2 border-linha" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-linha bg-muted px-2 py-1 text-left font-medium">{children}</th>
  ),
  td: ({ children }) => <td className="border border-linha px-2 py-1">{children}</td>,
  input: ({ type, checked }) =>
    type === "checkbox" ? (
      <input
        type="checkbox"
        checked={Boolean(checked)}
        disabled
        readOnly
        className="mr-1.5 align-middle"
      />
    ) : null,
};

type PropsTextoMarkdown = {
  texto: string;
  className?: string;
};

/**
 * Renderiza Markdown (GFM + quebras de linha simples) de forma segura, sem
 * HTML bruto. Títulos começam em `h3` para não colidir com o título da janela.
 */
export function TextoMarkdown({ texto, className }: PropsTextoMarkdown) {
  return (
    <div className={cn("min-w-0 space-y-2 text-sm break-words", className)}>
      <Markdown remarkPlugins={PLUGINS_MARKDOWN} components={COMPONENTES_MARKDOWN}>
        {texto}
      </Markdown>
    </div>
  );
}
