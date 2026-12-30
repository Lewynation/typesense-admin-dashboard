import { getCurationSets, getSynonymSets } from "@/actions";
import { SynonymSchema } from "typesense/lib/Typesense/Synonym";
import { OverrideSchema } from "typesense/lib/Typesense/Override";
import { SetKind } from "./resource_sets";

/** Items have the same shape as the per-collection resources they replaced. */
export type ResourceSet =
  | { kind: "synonym"; name: string; items: SynonymSchema[] }
  | { kind: "curation"; name: string; items: OverrideSchema[] };

export const fetchResourceSets = async (
  serverId: string,
  kind: SetKind,
): Promise<ResourceSet[]> => {
  if (kind === "synonym") {
    const sets = await getSynonymSets(serverId);
    return sets.map(({ name, items }) => ({ kind, name, items }));
  }
  const sets = await getCurationSets(serverId);
  return sets.map(({ name, items }) => ({
    kind,
    name,
    items: items as OverrideSchema[],
  }));
};
