"use client";

import { flushAnalytics } from "@/actions";
import { Button } from "@/components/ui/button";
import { useParams } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

const FlushAnalyticsButton = () => {
  const params = useParams<{ id: string }>();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      className="font-mono"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await flushAnalytics(params.id);
          if (result.success) {
            toast.success("Analytics flushed", { className: "font-mono" });
          } else {
            toast.error("Error", {
              description: result.error,
              className: "font-mono",
            });
          }
        })
      }
    >
      Flush now
    </Button>
  );
};

export default FlushAnalyticsButton;
