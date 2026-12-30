"use client";

import { CircleAlert, TriangleAlert } from "lucide-react";
import { ReactNode } from "react";
import { useInstantSearch } from "react-instantsearch";

export const NonIndexedDefaultSortBanner = ({
  fieldName,
}: {
  fieldName: string;
}) => (
  <div
    role="status"
    className="mt-2 flex items-start gap-3 rounded-lg border border-amber-500/50 bg-amber-500/10 p-4 font-mono text-sm"
  >
    <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
    <div>
      <p className="font-bold">
        The default sorting field &quot;{fieldName}&quot; is not indexed
      </p>
      <p className="text-muted-foreground">
        Typesense rejects searches on this collection unless you pick another
        order under Sort By. To fix it, turn on Index for this field in the
        Schema tab, which clears the default sort, or recreate the collection to
        keep it.
      </p>
    </div>
  </div>
);

/** Shows a failed search in place of the results it would have produced. */
export const SearchResultsOrError = ({ children }: { children: ReactNode }) => {
  // catchError also stops InstantSearch from throwing the error uncaught.
  const { status, error } = useInstantSearch({ catchError: true });
  const failed = status === "error";

  return (
    <>
      {failed && (
        <div
          role="alert"
          className="my-4 flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 font-mono text-sm"
        >
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <p className="font-bold">Search failed</p>
            <p className="break-words">
              {error?.message || "Typesense could not run this search."}
            </p>
          </div>
        </div>
      )}
      {/* Hidden, not unmounted: removing the widgets would start a new search. */}
      <div className={failed ? "hidden" : undefined}>{children}</div>
    </>
  );
};
