import { getAnalyticsRules } from "@/actions";
import { notFound } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NoResourcesFound } from "../shared/no_resources_found";
import AnalyticsRulesRowActions from "./analytics_rules_row_actions";
import AnalyticsStatus from "./analytics_status";
import { DocumentationLinks } from "@/config/documentaion_links";
import {
  AnalyticsEventTarget,
  getEventTargets,
  getLegacyEventTargets,
} from "@/lib/analytics_event_targets";

interface AnalyticsRuleRow {
  name: string;
  type: string;
  destination?: string;
  limit?: number;
  hasEventLog: boolean;
  eventTargets: AnalyticsEventTarget[];
}

const AnalyticsRulesList = async ({ serverId }: { serverId: string }) => {
  const analyticsRules = await getAnalyticsRules(serverId);
  if (!analyticsRules) {
    notFound();
  }
  const rows: AnalyticsRuleRow[] =
    analyticsRules.format === "v30"
      ? analyticsRules.rules.map((rule) => ({
          name: rule.name,
          type: rule.type,
          destination: rule.params?.destination_collection,
          limit: rule.params?.limit,
          hasEventLog: rule.type === "log",
          eventTargets: getEventTargets(rule),
        }))
      : analyticsRules.rules.map((rule) => ({
          name: rule.name,
          type: rule.type,
          destination: rule.params.destination?.collection,
          limit: rule.params.limit,
          hasEventLog: false,
          eventTargets: getLegacyEventTargets(rule),
        }));

  return (
    <div className="my-4">
      {analyticsRules.format === "v30" && (
        <AnalyticsStatus serverId={serverId} />
      )}
      {rows.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-mono font-bold">Rule Name</TableHead>
              <TableHead className="font-mono font-bold">Rule Type</TableHead>
              <TableHead className="font-mono font-bold">
                Destination Collection
              </TableHead>
              <TableHead className="font-mono font-bold">Limit</TableHead>
              <TableHead className="text-center font-mono font-bold">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <SingleAnalyticsRuleTile {...row} key={row.name} />
            ))}
          </TableBody>
        </Table>
      )}
      {rows.length <= 0 && (
        <>
          <NoResourcesFound
            resource="Analytics Rule"
            documentationLink={DocumentationLinks.analyticsRules}
          />
        </>
      )}
    </div>
  );
};

const SingleAnalyticsRuleTile = (analyticsRule: AnalyticsRuleRow) => {
  return (
    <TableRow className="">
      <TableCell className="font-mono">
        <div className="font-mono font-bold">{analyticsRule.name}</div>
      </TableCell>
      <TableCell>
        <div className="font-mono">{analyticsRule.type}</div>
      </TableCell>
      <TableCell>
        <div className="font-mono">{analyticsRule.destination ?? "N/A"}</div>
      </TableCell>
      <TableCell>
        <div className="font-mono">{analyticsRule.limit ?? "N/A"}</div>
      </TableCell>
      <TableCell className="text-right">
        <AnalyticsRulesRowActions
          name={analyticsRule.name}
          hasEventLog={analyticsRule.hasEventLog}
          eventTargets={analyticsRule.eventTargets}
        />
      </TableCell>
    </TableRow>
  );
};

export default AnalyticsRulesList;
