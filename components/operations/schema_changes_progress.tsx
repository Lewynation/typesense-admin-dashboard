"use client";

import { getSchemaChanges } from "@/actions";
import { formatNumber } from "@/lib/number_format";
import { useParams } from "next/navigation";
import useSWR from "swr";

/** Lists running schema changes, of every collection unless one is given. */
const SchemaChangesProgress = ({
  collectionName,
  showWhenIdle = false,
}: {
  collectionName?: string;
  showWhenIdle?: boolean;
}) => {
  const params = useParams<{ id: string }>();
  const { data, error } = useSWR(
    `/server/${params.id}/schema-changes`,
    () => getSchemaChanges(params.id),
    // Check often while something runs, and rarely otherwise.
    { refreshInterval: (changes) => (changes?.length ? 2000 : 10_000) },
  );
  const changes = (data ?? []).filter(
    ({ collection }) => !collectionName || collection === collectionName,
  );

  if (changes.length === 0) {
    if (!showWhenIdle) return null;
    return (
      <p className="font-mono text-sm text-muted-foreground">
        {error
          ? "Schema change progress is unavailable"
          : "No schema changes are running"}
      </p>
    );
  }
  return (
    <ul className="font-mono text-sm grid gap-2" role="status">
      {changes.map((change) => (
        <li key={change.collection} className="rounded-lg border p-3">
          <span className="font-bold">{change.collection}</span>: checked{" "}
          {formatNumber(change.validated_docs)} documents, updated{" "}
          {formatNumber(change.altered_docs)}
        </li>
      ))}
    </ul>
  );
};

export default SchemaChangesProgress;
