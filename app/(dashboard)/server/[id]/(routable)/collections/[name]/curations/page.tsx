import { getServerCapabilities } from "@/actions";
import LinkedSets from "@/components/resource_sets/linked_sets";
import CurationsHeader from "@/components/collections/curations/curations_header";
import CurationsList from "@/components/collections/curations/curations_list";
import React from "react";

const CurationsPage = async ({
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
        kind="curation"
        serverId={serverId}
        collectionName={collectionName}
      />
    );
  }

  return (
    <div>
      <CurationsHeader />
      <CurationsList collectionName={collectionName} serverId={serverId} />
    </div>
  );
};

export default CurationsPage;
