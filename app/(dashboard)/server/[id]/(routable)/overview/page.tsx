import ServerOverviewAssembly from "@/components/overview/server_overview_assembly";

const OverviewPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => <ServerOverviewAssembly serverId={(await params).id} />;

export default OverviewPage;
