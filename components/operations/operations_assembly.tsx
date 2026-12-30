"use client";

import {
  clearCache,
  compactDatabase,
  createSnapshot,
  setSlowRequestThreshold,
} from "@/actions";
import { ServerActionResult } from "@/actions/create_server_action";
import ConfirmButton from "@/components/shared/confirm_button";
import ResourceReadmore from "@/components/shared/resource_readmore";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DocumentationLinks } from "@/config/documentaion_links";
import { unwrapServerAction } from "@/lib/unwrap_server_action";
import { ReactNode, useState } from "react";
import { toast } from "sonner";
import SchemaChangesProgress from "./schema_changes_progress";

const OperationsAssembly = ({ serverId }: { serverId: string }) => {
  const [running, setRunning] = useState<string>();
  const [snapshotPath, setSnapshotPath] = useState("");
  const [threshold, setThreshold] = useState("");

  const run = async (
    name: string,
    operation: () => Promise<ServerActionResult<unknown>>,
  ) => {
    setRunning(name);
    const result = unwrapServerAction(operation());
    toast.promise(result, {
      loading: `${name} is running`,
      success: `${name} finished`,
      error: (e) => (e instanceof Error ? e.message : `${name} failed`),
      className: "font-mono",
    });
    // The toast reports the failure. This only waits for the end.
    await result.catch(() => undefined);
    setRunning(undefined);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Operation
        title="Snapshot"
        description="Saves a point in time copy of the data, which can be used as a backup. The folder is on the Typesense server, not on this computer."
      >
        <div className="flex gap-3">
          <Input
            aria-label="Snapshot path"
            className="font-mono"
            placeholder="/tmp/typesense-data-snapshot"
            value={snapshotPath}
            onChange={(e) => setSnapshotPath(e.target.value)}
          />
          <ConfirmButton
            label="Create snapshot"
            title="Create a snapshot?"
            description={`The server writes a full copy of its data to ${snapshotPath.trim()}. Make sure the disk has room for it.`}
            disabled={!!running || !snapshotPath.trim()}
            onConfirm={() =>
              run("Snapshot", () => createSnapshot(serverId, snapshotPath))
            }
          />
        </div>
      </Operation>
      <Operation
        title="Compact database"
        description="Reclaims disk space after many updates or deletes."
      >
        <ConfirmButton
          label="Compact"
          title="Compact the database?"
          description="This can take a while and use a lot of disk activity. A quiet time of day is best."
          disabled={!!running}
          onConfirm={() => run("Compaction", () => compactDatabase(serverId))}
        />
      </Operation>
      <Operation
        title="Clear cache"
        description="Drops the cached responses of searches that use use_cache."
      >
        <ConfirmButton
          label="Clear cache"
          title="Clear the search cache?"
          description="Searches are slower until the cache fills up again."
          disabled={!!running}
          onConfirm={() => run("Cache clearing", () => clearCache(serverId))}
        />
      </Operation>
      <Operation
        title="Log slow requests"
        description="Writes requests that take at least this many milliseconds to the server log. Use -1 to turn it off. Typesense can't report the current value."
      >
        <form
          className="flex gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            run("Slow request log update", () =>
              setSlowRequestThreshold(serverId, Number(threshold)),
            );
          }}
        >
          <Input
            aria-label="Slow request threshold in milliseconds"
            className="font-mono"
            type="number"
            min={-1}
            step={1}
            required
            placeholder="2000"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
          />
          <Button type="submit" className="font-mono" disabled={!!running}>
            Save
          </Button>
        </form>
      </Operation>
      <Operation
        title="Schema changes"
        description="Progress of collection schema changes that are being applied."
      >
        <SchemaChangesProgress showWhenIdle />
      </Operation>
    </div>
  );
};

const Operation = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <Card>
    <CardHeader>
      <CardTitle className="font-mono">{title}</CardTitle>
      <CardDescription className="font-mono">
        {description}
        <ResourceReadmore link={DocumentationLinks.clusterOperations} />
      </CardDescription>
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

export default OperationsAssembly;
