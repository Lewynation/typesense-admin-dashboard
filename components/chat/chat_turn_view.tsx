import MarkdownContent from "@/components/shared/markdown_content";
import { Button } from "@/components/ui/button";
import { CircularSpinner } from "@/components/ui/circular_spinner";
import { CircleAlert, TriangleAlert } from "lucide-react";
import { ReactNode, useEffect, useState } from "react";
import { ChatTurn } from "./use_chat";

const Notice = ({ children }: { children: ReactNode }) => (
  <p className="flex items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 p-2 font-mono text-xs">
    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
    <span className="min-w-0 wrap-anywhere">{children}</span>
  </p>
);

const LONG_WAIT_MS = 20_000;

const Waiting = () => {
  const [isLong, setIsLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsLong(true), LONG_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-2 font-mono text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <CircularSpinner size={16} /> Searching and waiting for the model…
      </div>
      {isLong && (
        <Notice>
          This is taking long. Some Typesense versions never report it when the
          model provider refuses a question, for example over a wrong API key or
          an exceeded quota. You can keep waiting, or stop and check the model.
        </Notice>
      )}
    </div>
  );
};

const ChatTurnView = ({
  turn: { question, status, text, error, answer, elapsedMs, request },
  onInspect,
  onReuse,
  onRetry,
}: {
  turn: ChatTurn;
  onInspect: () => void;
  onReuse: () => void;
  onRetry?: () => void;
}) => (
  <article className="space-y-3">
    <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-primary px-4 py-2 text-primary-foreground">
      <p className="whitespace-pre-wrap wrap-anywhere">{question}</p>
    </div>

    {status === "running" && !text && <Waiting />}
    {text && (
      <MarkdownContent
        // An image in an answer would call whatever address the model wrote.
        disallowedElements={["img"]}
      >
        {text}
      </MarkdownContent>
    )}
    {status === "done" && !text && (
      <p className="font-mono text-sm text-muted-foreground">
        The model returned an empty answer.
      </p>
    )}
    {status === "stopped" && (
      <p className="font-mono text-xs text-muted-foreground">
        Stopped. Typesense may still finish the answer and save it to the
        history.
      </p>
    )}
    {status === "failed" && (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 font-mono text-sm"
      >
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
        <span className="min-w-0 wrap-anywhere">
          {error} (NOTE: Changes to the search promt can manually be made on the
          JSON tab)
        </span>
      </div>
    )}
    {answer?.isCutShort && (
      <Notice>
        Typesense ended the stream early, so this answer is probably incomplete.
        Turn off streaming in the settings and ask again.
      </Notice>
    )}
    {answer?.searchErrors.map((searchError, index) => (
      <Notice key={index}>
        A search failed, so the model answered without its results:{" "}
        {searchError}
      </Notice>
    ))}
    {answer &&
      !answer.isCutShort &&
      !answer.searchErrors.length &&
      !answer.sources.length && (
        <Notice>
          The search found nothing, so the model had no data to answer from.
        </Notice>
      )}

    {status !== "running" && (
      <div className="flex flex-wrap items-center gap-1 font-mono text-xs text-muted-foreground">
        {request && (
          <Button
            variant="ghost"
            size="sm"
            className="font-mono text-xs"
            onClick={onInspect}
          >
            {answer
              ? `${answer.sources.length} ${answer.sources.length === 1 ? "source" : "sources"}`
              : "Inspect"}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="font-mono text-xs"
          onClick={onReuse}
        >
          Reuse question
        </Button>
        {(status === "failed" || status === "stopped") && onRetry && (
          <Button
            variant="ghost"
            size="sm"
            className="font-mono text-xs"
            onClick={onRetry}
          >
            Try again
          </Button>
        )}
        {elapsedMs !== undefined && (
          <span className="px-2">{(elapsedMs / 1000).toFixed(1)} s</span>
        )}
      </div>
    )}
  </article>
);

export default ChatTurnView;
