"use client";

import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

/** Which fields to leave out of every result. Embeddings start hidden. */
export const useHiddenFields = (vectorFields: string[]) => {
  // Only what the user changed, because the schema loads after the page.
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const hiddenFields = [
    ...new Set([...vectorFields, ...Object.keys(changed)]),
  ].filter((field) => changed[field] ?? true);

  return {
    hiddenFields,
    hideField: (field: string) =>
      setChanged((all) => ({ ...all, [field]: true })),
    showField: (field: string) =>
      setChanged((all) => ({ ...all, [field]: false })),
  };
};

export const HideFieldButton = ({
  field,
  onHide,
}: {
  field: string;
  onHide: (field: string) => void;
}) => {
  const label = `Hide ${field} in all results`;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="shrink-0 cursor-pointer self-start rounded p-1 text-muted-foreground hover:text-foreground"
      onClick={() => onHide(field)}
    >
      <Eye className="size-4" />
    </button>
  );
};

export const HiddenFieldsBar = ({
  hiddenFields,
  onShow,
}: {
  hiddenFields: string[];
  onShow: (field: string) => void;
}) =>
  hiddenFields.length > 0 && (
    <div className="flex flex-wrap items-center gap-2 pt-3 font-mono text-sm">
      <span className="text-muted-foreground">Hidden fields:</span>
      {hiddenFields.map((field) => {
        const label = `Show ${field} in all results`;
        return (
          <Button
            key={field}
            type="button"
            variant="outline"
            size="sm"
            aria-label={label}
            title={label}
            className="h-7 font-mono text-xs"
            onClick={() => onShow(field)}
          >
            <EyeOff /> {field}
          </Button>
        );
      })}
    </div>
  );
