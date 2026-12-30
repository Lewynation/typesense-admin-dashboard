import { getAnalyticsRule } from "@/actions";
import { AnalyticsRule } from "@/typesense/types";
import { useParams } from "next/navigation";
import useSWR from "swr";

export const useAnalyticsRule = (analyticsRuleName: string | undefined) => {
  const params = useParams<{ id: string }>();
  const {
    data: analyticsRule,
    error,
    isLoading,
  } = useSWR<AnalyticsRule | undefined>(
    // No request until a rule has been picked.
    analyticsRuleName
      ? `/server/${params.id}/analytics-rules/${analyticsRuleName}`
      : null,
    () => getAnalyticsRule(params.id, analyticsRuleName!),
  );
  return {
    analyticsRule,
    error,
    isLoading,
  };
};
