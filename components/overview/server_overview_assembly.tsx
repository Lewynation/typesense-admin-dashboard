"use client";

import { CircularSpinner } from "@/components/ui/circular_spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBytes, formatNumber } from "@/lib/number_format";
import { ServerOverview } from "@/typesense/types";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ReactNode } from "react";
import useSWR from "swr";
import StatTile from "./stat_tile";
import UsageMeter from "./usage_meter";

const REFRESH_INTERVAL_MS = 5000;

const NODE_STATES: Record<number, string> = { 1: "Leader", 4: "Follower" };

const fetchOverview = async (url: string): Promise<ServerOverview> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to load the server overview");
  return response.json();
};

const ServerOverviewAssembly = ({ serverId }: { serverId: string }) => {
  const { data, error, isLoading } = useSWR<ServerOverview, Error>(
    `/api/typesense/server/${serverId}/overview`,
    fetchOverview,
    { refreshInterval: REFRESH_INTERVAL_MS },
  );

  if (isLoading) return <CircularSpinner />;
  if (!data) {
    return <p className="font-mono text-destructive">{error?.message}</p>;
  }
  const { health, debug, metrics, stats, errors } = data;

  return (
    <div className="flex flex-col gap-8">
      <Health health={health} />
      {error && (
        <p className="font-mono text-sm text-destructive">
          Could not refresh. These are the last known values.
        </p>
      )}
      {debug && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Version" value={debug.version} />
          <StatTile
            label="Node role"
            value={NODE_STATES[debug.state] ?? "Not ready"}
          />
        </div>
      )}
      {metrics && <Resources metrics={metrics} />}
      {stats && <Traffic stats={stats} />}
      {errors.length > 0 && (
        <div className="font-mono text-sm text-muted-foreground">
          <p>Some details are unavailable:</p>
          <ul className="list-disc pl-5">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const Health = ({ health }: { health: ServerOverview["health"] }) => {
  const isHealthy = !!health?.ok;
  const reason = health?.resource_error
    ? `Rejecting writes: ${health.resource_error.replaceAll("_", " ").toLowerCase()}`
    : "Not answering";
  return (
    <p className="flex items-center gap-2 font-mono text-lg font-bold">
      {isHealthy ? (
        <CircleCheck className="h-5 w-5" style={{ color: "#0aac23" }} />
      ) : (
        <CircleAlert className="h-5 w-5" style={{ color: "#dc3c3d" }} />
      )}
      {isHealthy ? "Healthy" : reason}
    </p>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section>
    <h2 className="mb-3 font-mono font-bold">{title}</h2>
    {children}
  </section>
);

const Resources = ({ metrics }: { metrics: Record<string, string> }) => {
  const usage = (resource: "memory" | "disk") => {
    const used = Number(metrics[`system_${resource}_used_bytes`]);
    const total = Number(metrics[`system_${resource}_total_bytes`]);
    if (!total) return null;
    return {
      percentage: (used / total) * 100,
      detail: `${formatBytes(used)} of ${formatBytes(total)}`,
    };
  };
  const memory = usage("memory");
  const disk = usage("disk");
  const cpu = metrics.system_cpu_active_percentage;

  return (
    <Section title="Resources">
      <div className="grid gap-4 lg:grid-cols-3">
        {cpu !== undefined && (
          <UsageMeter label="System CPU" percentage={Number(cpu)} />
        )}
        {memory && <UsageMeter label="System memory" {...memory} />}
        {disk && <UsageMeter label="Disk" {...disk} />}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Typesense memory"
          value={formatBytes(Number(metrics.typesense_memory_active_bytes))}
        />
        <StatTile
          label="Memory fragmentation"
          value={metrics.typesense_memory_fragmentation_ratio ?? "N/A"}
        />
      </div>
    </Section>
  );
};

const Traffic = ({
  stats,
}: {
  stats: NonNullable<ServerOverview["stats"]>;
}) => {
  const operations = [
    ["Search", stats.search_requests_per_second, stats.search_latency_ms],
    ["Write", stats.write_requests_per_second, stats.write_latency_ms],
    ["Import", stats.import_requests_per_second, stats.import_latency_ms],
    ["Delete", stats.delete_requests_per_second, stats.delete_latency_ms],
  ] as const;
  const endpoints = Object.entries(stats.requests_per_second ?? {}).sort(
    ([, a], [, b]) => b - a,
  );

  return (
    <Section title="Traffic, last 10 seconds">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="All requests"
          value={formatNumber(stats.total_requests_per_second)}
          unit="/s"
        />
        <StatTile
          label="Pending write batches"
          value={formatNumber(stats.pending_write_batches)}
        />
        <StatTile
          label="Rejected as overloaded"
          value={formatNumber(stats.overloaded_requests_per_second)}
          unit="/s"
        />
        {stats.cache_hit_ratio !== undefined && (
          <StatTile
            label="Cache hit ratio"
            value={`${formatNumber(stats.cache_hit_ratio * 100)}%`}
          />
        )}
      </div>
      <Table className="mt-4 font-mono">
        <TableHeader>
          <TableRow>
            <TableHead className="font-bold">Operation</TableHead>
            <TableHead className="text-right font-bold">Requests/s</TableHead>
            <TableHead className="text-right font-bold">Latency (ms)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {operations.map(([name, rate, latency]) => (
            <TrafficRow key={name} name={name} rate={rate} latency={latency} />
          ))}
          {endpoints.map(([name, rate]) => (
            <TrafficRow
              key={name}
              name={name}
              rate={rate}
              latency={stats.latency_ms?.[name]}
            />
          ))}
        </TableBody>
      </Table>
    </Section>
  );
};

const TrafficRow = ({
  name,
  rate,
  latency,
}: {
  name: string;
  rate?: number;
  latency?: number;
}) => (
  <TableRow>
    <TableCell className="whitespace-normal break-all">{name}</TableCell>
    <TableCell className="text-right tabular-nums">
      {formatNumber(rate)}
    </TableCell>
    <TableCell className="text-right tabular-nums">
      {formatNumber(latency)}
    </TableCell>
  </TableRow>
);

export default ServerOverviewAssembly;
