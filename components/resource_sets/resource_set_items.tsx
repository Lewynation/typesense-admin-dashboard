import { CurationTable } from "@/components/collections/curations/curations_list";
import { SynonymTable } from "@/components/collections/synonyms/synonym_list";
import { ResourceSet } from "@/lib/fetch_resource_sets";

const ResourceSetItems = (set: ResourceSet) =>
  set.kind === "synonym" ? (
    <SynonymTable synonyms={set.items} setName={set.name} />
  ) : (
    <CurationTable curations={set.items} setName={set.name} />
  );

export default ResourceSetItems;
