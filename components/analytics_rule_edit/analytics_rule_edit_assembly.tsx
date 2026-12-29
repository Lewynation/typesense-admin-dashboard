import { getAnalyticsRule } from "@/actions";
import { notFound } from "next/navigation";
import AnalyticsRuleCreateAssembly from "../analytics_rule_create/analytics_rule_create_assembly";
import AnalyticsRuleV30Form from "../analytics_rule_create/analytics_rule_v30_form";

const AnalyticsRuleEditAssembly = async ({
  name,
  serverId,
}: {
  name: string;
  serverId: string;
}) => {
  const result = await getAnalyticsRule(serverId, decodeURIComponent(name));
  if (!result) {
    notFound();
  }
  return result.format === "v30" ? (
    <AnalyticsRuleV30Form rule={result.rule} />
  ) : (
    <AnalyticsRuleCreateAssembly analyticsRule={result.rule} />
  );
};

export default AnalyticsRuleEditAssembly;
