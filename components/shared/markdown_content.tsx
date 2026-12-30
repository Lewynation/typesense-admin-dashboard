import { cn } from "@/lib/utils";
import Markdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";

/** Markdown in the style of the dashboard. Raw HTML is shown as plain text. */
const MarkdownContent = ({
  components,
  className,
  ...options
}: Options & { className?: string }) => (
  <div
    className={cn(
      "wrap-anywhere space-y-3 leading-relaxed [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm [&_h1]:text-lg [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_ul]:list-disc [&_ul]:pl-6",
      className,
    )}
  >
    <Markdown
      {...options}
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
        ...components,
      }}
    />
  </div>
);

export default MarkdownContent;
