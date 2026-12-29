import { getAnalyticsStatus } from "@/actions";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import FlushAnalyticsButton from "./flush_analytics_button";

const LABELS: Record<string, string> = {
  popular_prefix_queries: "Popular queries",
  nohits_prefix_queries: "No hit queries",
  query_counter_events: "Query counter events",
  query_log_events: "Query log events",
  doc_counter_events: "Document counter events",
  doc_log_events: "Document log events",
  log_prefix_queries: "Logged queries",
};

const AnalyticsStatus = async ({ serverId }: { serverId: string }) => {
  const status = await getAnalyticsStatus(serverId);

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="font-mono">Waiting to be saved</CardTitle>
        <CardDescription className="font-mono">
          Events are held in memory until the next flush writes them to their
          destination.
        </CardDescription>
        {status.success && (
          <CardAction>
            <FlushAnalyticsButton />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {status.success ? (
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(status.value).map(([key, count]) => (
              <div key={key}>
                <dt className="text-sm text-muted-foreground font-mono">
                  {LABELS[key] ?? key}
                </dt>
                <dd className="text-xl font-semibold">
                  {count.toLocaleString("en-US")}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="font-mono text-sm text-muted-foreground">
            Status unavailable: {status.error}. Analytics needs a server started
            with --enable-search-analytics.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default AnalyticsStatus;
