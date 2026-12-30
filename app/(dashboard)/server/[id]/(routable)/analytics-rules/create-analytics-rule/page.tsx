import { getServerCapabilities } from "@/actions";
import AnalyticsRuleCreateAssembly from "@/components/analytics_rule_create/analytics_rule_create_assembly";
import AnalyticsRuleV30Form from "@/components/analytics_rule_create/analytics_rule_v30_form";

const CreateAnalyticsRulePage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { isV30Plus } = await getServerCapabilities((await params).id);
  return (
    <div>
      {isV30Plus ? <AnalyticsRuleV30Form /> : <AnalyticsRuleCreateAssembly />}
    </div>
  );
};

export default CreateAnalyticsRulePage;
