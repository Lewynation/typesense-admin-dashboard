import { getServerCapabilities } from "@/actions";
import LinkedSets from "@/components/resource_sets/linked_sets";
import SynonymList from "@/components/collections/synonyms/synonym_list";
import SynonymsHeader from "@/components/collections/synonyms/synonyms_header";

const SynonymsPage = async ({
  params,
}: {
  params: Promise<{ id: string; name: string }>;
}) => {
  const serverId = (await params).id;
  const collectionName = (await params).name;

  const { isV30Plus } = await getServerCapabilities(serverId);

  if (isV30Plus) {
    return (
      <LinkedSets
        kind="synonym"
        serverId={serverId}
        collectionName={collectionName}
      />
    );
  }

  return (
    <div>
      <SynonymsHeader />
      <SynonymList serverId={serverId} collectionName={collectionName} />
    </div>
  );
};

export default SynonymsPage;
