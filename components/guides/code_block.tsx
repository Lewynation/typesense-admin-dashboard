"use client";

import { Button } from "@/components/ui/button";
import { ReactNode, useRef } from "react";
import { toast } from "sonner";

/** A code block of a guide, with a button to copy it. */
const CodeBlock = ({ children }: { children?: ReactNode }) => {
  const ref = useRef<HTMLPreElement>(null);

  return (
    <div className="relative">
      <pre
        ref={ref}
        className="max-h-96 overflow-auto pr-24! whitespace-pre-wrap"
      >
        {children}
      </pre>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="absolute top-2 right-4 font-mono"
        onClick={() =>
          navigator.clipboard
            .writeText(ref.current?.textContent?.trimEnd() ?? "")
            .then(
              () => toast.success("Copied"),
              () => toast.error("The browser blocked copying"),
            )
        }
      >
        Copy
      </Button>
    </div>
  );
};

export default CodeBlock;
