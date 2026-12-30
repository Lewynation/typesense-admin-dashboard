import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toCurl, toTypeScript } from "@/lib/chat_request";
import { ReactNode } from "react";
import { toast } from "sonner";
import { ChatTurn } from "./use_chat";

const Section = ({
  title,
  note,
  children,
  isOpen = false,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  isOpen?: boolean;
}) => (
  <details open={isOpen} className="rounded-lg border bg-card p-3">
    <summary className="cursor-pointer font-mono text-sm font-bold">
      {title}
    </summary>
    {note && (
      <p className="pt-2 font-mono text-xs text-muted-foreground">{note}</p>
    )}
    <div className="pt-2">{children}</div>
  </details>
);

const Code = ({ children }: { children: string }) => (
  <pre className="max-h-80 overflow-auto rounded-md bg-muted p-2 font-mono text-xs whitespace-pre-wrap wrap-anywhere">
    {children}
  </pre>
);

const CopyButton = ({ label, text }: { label: string; text: string }) => (
  <Button
    variant="outline"
    size="sm"
    className="font-mono"
    onClick={() =>
      navigator.clipboard.writeText(text).then(
        () => toast.success(`${label} copied`),
        () => toast.error("The browser blocked copying"),
      )
    }
  >
    Copy {label}
  </Button>
);

const json = (value: unknown) => JSON.stringify(value, null, 2);

const ChatInspector = ({ turn }: { turn?: ChatTurn }) => {
  if (!turn?.request) {
    return (
      <p className="p-3 font-mono text-sm text-muted-foreground">
        {turn
          ? "Typesense only stores the text of past messages. Ask something new to see its search and sources."
          : "Ask something to see the search and sources behind the answer."}
      </p>
    );
  }
  const { answer, request, question, elapsedMs } = turn;

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg border bg-card p-3 font-mono text-sm">
        <p className="wrap-anywhere">
          <span className="font-bold">Question:</span> {question}
        </p>
        {answer?.rewrittenQuestion && (
          <p className="wrap-anywhere">
            <span className="font-bold">Searched for:</span>{" "}
            {answer.rewrittenQuestion}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          {[
            answer?.searchTimeMs !== undefined &&
              `${answer.searchTimeMs} ms in Typesense`,
            elapsedMs !== undefined && `${elapsedMs} ms in total`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      {answer && (
        <Section title={`Sources (${answer.sources.length})`} isOpen>
          <ol className="space-y-2">
            {answer.sources.map((source, index) => (
              <li key={index}>
                <div className="flex flex-wrap gap-1 pb-1">
                  {source.collection && (
                    <Badge variant="secondary" className="font-mono">
                      {source.collection}
                    </Badge>
                  )}
                  {source.vectorDistance !== undefined && (
                    <Badge variant="outline" className="font-mono">
                      distance {source.vectorDistance.toFixed(3)}
                    </Badge>
                  )}
                  {!!source.textMatch && (
                    <Badge variant="outline" className="font-mono">
                      text match {source.textMatch}
                    </Badge>
                  )}
                </div>
                <Code>{json(source.document)}</Code>
              </li>
            ))}
          </ol>
        </Section>
      )}
      <Section title="Request">
        <div className="flex flex-wrap gap-2 pb-2">
          <CopyButton label="cURL" text={toCurl(request)} />
          <CopyButton label="TypeScript" text={toTypeScript(request)} />
        </div>
        <Code>{json(request)}</Code>
      </Section>
      {answer && (
        <Section title="Response">
          <Code>{json(answer.raw)}</Code>
        </Section>
      )}
    </div>
  );
};

export default ChatInspector;
