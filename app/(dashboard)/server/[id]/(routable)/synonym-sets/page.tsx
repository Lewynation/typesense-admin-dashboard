import SetsPage from "@/components/resource_sets/sets_page";

const SynonymSetsPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => <SetsPage kind="synonym" serverId={(await params).id} />;

export default SynonymSetsPage;
