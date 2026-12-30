"use client";

import {
  countDocuments,
  deleteDocumentsByFilter,
  updateDocumentsByFilter,
} from "@/actions";
import ConfirmButton from "@/components/shared/confirm_button";
import ResourceReadmore from "@/components/shared/resource_readmore";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DocumentationLinks } from "@/config/documentaion_links";
import { formatNumber } from "@/lib/number_format";
import { parseJsonObject } from "@/lib/parse_json_object";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

const BulkEditAssembly = ({
  serverId,
  collectionName,
}: {
  serverId: string;
  collectionName: string;
}) => {
  const [filter, setFilter] = useState("");
  // Only set for the filter that was counted, so an edited filter has to be
  // counted again before anything can be changed.
  const [matches, setMatches] = useState<number>();
  const [changes, setChanges] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const showError = (description: string) =>
    toast.error("Error", { description, className: "font-mono" });

  const handleCount = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    const result = await countDocuments(serverId, collectionName, filter);
    setIsBusy(false);
    if (result.success) setMatches(result.value);
    else showError(result.error);
  };

  const finish = (
    result:
      { success: true; value: number } | { success: false; error: string },
    verb: string,
  ) => {
    setIsBusy(false);
    if (!result.success) return showError(result.error);
    setMatches(undefined);
    toast.success(`${formatNumber(result.value)} documents ${verb}`, {
      className: "font-mono",
    });
  };

  const handleUpdate = async () => {
    const parsed = parseJsonObject(changes);
    if (!parsed.success) return showError(parsed.error);
    setIsBusy(true);
    finish(
      await updateDocumentsByFilter(
        serverId,
        collectionName,
        filter,
        parsed.value,
      ),
      "updated",
    );
  };

  const handleDelete = async () => {
    setIsBusy(true);
    finish(
      await deleteDocumentsByFilter(serverId, collectionName, filter),
      "deleted",
    );
  };

  const count = formatNumber(matches ?? 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-mono">Bulk edit</CardTitle>
        <CardDescription className="font-mono">
          Update or delete every document that matches a filter.
          <ResourceReadmore link={DocumentationLinks.documents} />
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <form onSubmit={handleCount} className="grid gap-3">
          <Label htmlFor="bulk-filter" className="font-mono">
            Filter
          </Label>
          <div className="flex gap-3">
            <Input
              id="bulk-filter"
              className="font-mono"
              placeholder="price:<10 && in_stock:false"
              value={filter}
              disabled={isBusy}
              onChange={(e) => {
                setFilter(e.target.value);
                setMatches(undefined);
              }}
            />
            <Button
              type="submit"
              variant="outline"
              className="font-mono"
              disabled={isBusy || !filter.trim()}
            >
              Count matches
            </Button>
          </div>
          {matches !== undefined && (
            <p className="font-mono text-sm" role="status">
              {count} matching documents
            </p>
          )}
        </form>
        {!!matches && (
          <>
            <div className="grid gap-3 justify-items-start">
              <Label htmlFor="bulk-changes" className="font-mono">
                Fields to change, as JSON
              </Label>
              <Textarea
                id="bulk-changes"
                className="font-mono"
                placeholder='{ "in_stock": true }'
                value={changes}
                onChange={(e) => setChanges(e.target.value)}
              />
              <ConfirmButton
                label="Update documents"
                title={`Update ${count} documents?`}
                description={`Every document in ${collectionName} matching ${filter} gets these values. This cannot be undone.`}
                disabled={isBusy || !changes.trim()}
                onConfirm={handleUpdate}
              />
            </div>
            <div>
              <ConfirmButton
                label="Delete documents"
                title={`Delete ${count} documents?`}
                description={`Every document in ${collectionName} matching ${filter} is permanently deleted. This cannot be undone.`}
                variant="destructive"
                disabled={isBusy}
                onConfirm={handleDelete}
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default BulkEditAssembly;
