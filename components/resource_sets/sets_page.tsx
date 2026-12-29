import { getCollections, getServerCapabilities } from "@/actions";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DocumentationLinks } from "@/config/documentaion_links";
import { fetchResourceSets } from "@/lib/fetch_resource_sets";
import { SET_KINDS, SetKind } from "@/lib/resource_sets";
import { notFound } from "next/navigation";
import { NoResourcesFound } from "../shared/no_resources_found";
import ResourceReadmore from "../shared/resource_readmore";
import CreateSetDialog from "./create_set_dialog";
import SetRowActions from "./set_row_actions";

const SetsPage = async ({
  kind,
  serverId,
}: {
  kind: SetKind;
  serverId: string;
}) => {
  const { isV30Plus } = await getServerCapabilities(serverId);
  if (!isV30Plus) {
    notFound();
  }
  const { title, collectionProperty } = SET_KINDS[kind];
  const documentationLink =
    kind === "synonym"
      ? DocumentationLinks.synonymSets
      : DocumentationLinks.curationSets;
  const [sets, collections] = await Promise.all([
    fetchResourceSets(serverId, kind),
    getCollections(serverId),
  ]);

  return (
    <div>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-mono">{title}s</CardTitle>
          <CardDescription className="font-mono text-balance max-w-lg leading-relaxed">
            {kind === "synonym"
              ? "Synonyms define search terms that should be considered equivalent."
              : "Curations promote or hide documents for matching searches."}{" "}
            Sets can be shared between collections.
            <ResourceReadmore link={documentationLink} />
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <CreateSetDialog kind={kind} />
        </CardFooter>
      </Card>
      <div className="my-4">
        {sets.length === 0 ? (
          <NoResourcesFound
            resource={title}
            documentationLink={documentationLink}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-mono font-bold">Name</TableHead>
                <TableHead className="font-mono font-bold">Items</TableHead>
                <TableHead className="font-mono font-bold">
                  Linked Collections
                </TableHead>
                <TableHead className="text-center font-mono font-bold">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sets.map(({ name, items }) => {
                const linkedCollections = (collections ?? [])
                  .filter((c) => c[collectionProperty]?.includes(name))
                  .map((c) => c.name);
                return (
                  <TableRow key={name}>
                    <TableCell className="font-mono font-bold">
                      {name}
                    </TableCell>
                    <TableCell className="font-mono">{items.length}</TableCell>
                    <TableCell className="font-mono whitespace-normal">
                      {linkedCollections.join(", ") || "None"}
                    </TableCell>
                    <TableCell>
                      <SetRowActions
                        kind={kind}
                        name={name}
                        linkedCollections={linkedCollections}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default SetsPage;
