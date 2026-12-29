import { getCollection } from "@/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DocumentationLinks } from "@/config/documentaion_links";
import { fetchResourceSets } from "@/lib/fetch_resource_sets";
import { SET_KINDS, SetKind } from "@/lib/resource_sets";
import Link from "next/link";
import { notFound } from "next/navigation";
import ResourceReadmore from "../shared/resource_readmore";
import CreateSetDialog from "./create_set_dialog";
import CreateSetItemButton from "./create_set_item_button";
import LinkSetsForm from "./link_sets_form";
import ResourceSetItems from "./resource_set_items";

/** The Synonyms and Curations tabs of a collection on v30+ servers. */
const LinkedSets = async ({
  kind,
  serverId,
  collectionName,
}: {
  kind: SetKind;
  serverId: string;
  collectionName: string;
}) => {
  const { title, path, collectionProperty } = SET_KINDS[kind];
  const [collection, sets] = await Promise.all([
    getCollection(serverId, collectionName),
    fetchResourceSets(serverId, kind),
  ]);
  if (!collection) {
    notFound();
  }
  const linkedNames = collection[collectionProperty] ?? [];
  const linkedSets = sets.filter(({ name }) => linkedNames.includes(name));

  return (
    <div>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-mono">{title}s</CardTitle>
          <CardDescription className="font-mono text-balance max-w-lg leading-relaxed">
            Since Typesense v30, {kind}s live in sets that can be shared between
            collections. Changes to a set affect every collection linked to it.
            <ResourceReadmore
              link={
                kind === "synonym"
                  ? DocumentationLinks.synonymSets
                  : DocumentationLinks.curationSets
              }
            />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LinkSetsForm
            // Start over from the saved links whenever they change.
            key={linkedNames.join()}
            kind={kind}
            collectionName={collectionName}
            availableSets={sets.map(({ name }) => name)}
            linkedSets={linkedNames}
          />
        </CardContent>
        <CardFooter>
          <CreateSetDialog kind={kind} linkToCollection={collectionName} />
        </CardFooter>
      </Card>
      {linkedSets.length === 0 && (
        <p className="font-mono text-center text-muted-foreground my-8">
          No {title.toLowerCase()}s are linked to this collection
        </p>
      )}
      {linkedSets.map((set) => (
        <section key={set.name} className="mt-6">
          <div className="flex items-center justify-between">
            <Link
              href={`/server/${serverId}/${path}/${encodeURIComponent(set.name)}`}
              className="font-mono font-bold hover:underline"
            >
              {set.name}
            </Link>
            <CreateSetItemButton kind={kind} setName={set.name} />
          </div>
          <ResourceSetItems {...set} />
        </section>
      ))}
    </div>
  );
};

export default LinkedSets;
