import SetsPage from "@/components/resource_sets/sets_page";

const CurationSetsPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => <SetsPage kind="curation" serverId={(await params).id} />;

export default CurationSetsPage;
