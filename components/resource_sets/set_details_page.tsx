import { getServerCapabilities } from "@/actions";
import { fetchResourceSets } from "@/lib/fetch_resource_sets";
import { SET_KINDS, SetKind } from "@/lib/resource_sets";
import { notFound } from "next/navigation";
import CreateSetItemButton from "./create_set_item_button";
import ResourceSetItems from "./resource_set_items";

const SetDetailsPage = async ({
  kind,
  serverId,
  setName,
}: {
  kind: SetKind;
  serverId: string;
  setName: string;
}) => {
  const { isV30Plus } = await getServerCapabilities(serverId);
  const sets = isV30Plus ? await fetchResourceSets(serverId, kind) : [];
  const set = sets.find(({ name }) => name === setName);
  if (!set) {
    notFound();
  }
  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-sm text-muted-foreground">
            {SET_KINDS[kind].title}
          </p>
          <h1 className="font-mono font-bold text-xl">{set.name}</h1>
        </div>
        <CreateSetItemButton kind={kind} setName={set.name} />
      </div>
      <ResourceSetItems {...set} />
    </div>
  );
};

export default SetDetailsPage;
