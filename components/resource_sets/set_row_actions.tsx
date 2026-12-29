"use client";

import { deleteResourceSet } from "@/actions";
import { useShowResourceDeletionConfirmationDialog } from "@/components/dialogs/resource_deletion_confirmation_dialog";
import { Button } from "@/components/ui/button";
import { SET_KINDS, SetKind } from "@/lib/resource_sets";
import { Eye, Trash } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

const SetRowActions = ({
  kind,
  name,
  linkedCollections,
}: {
  kind: SetKind;
  name: string;
  linkedCollections: string[];
}) => {
  const params = useParams<{ id: string }>();
  const { title, path } = SET_KINDS[kind];
  const {
    ResourceDeletionConfirmationDialog,
    setShowResourceDeletionConfirmationDialog,
  } = useShowResourceDeletionConfirmationDialog(
    () => deleteResourceSet(params.id, kind, name),
    linkedCollections.length
      ? `${title} and unlink it from ${linkedCollections.join(", ")}`
      : title,
  );

  return (
    <div className="flex items-center justify-center gap-2">
      <ResourceDeletionConfirmationDialog />
      <Button variant="outline" size="icon" asChild title="View">
        <Link
          href={`/server/${params.id}/${path}/${encodeURIComponent(name)}`}
          className="text-muted-foreground"
        >
          <Eye className="h-5 w-5" />
          <span className="sr-only">View {name}</span>
        </Link>
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Delete"
        onClick={() => setShowResourceDeletionConfirmationDialog(true)}
      >
        <Trash className="h-5 w-5 text-destructive" />
        <span className="sr-only">Delete {name}</span>
      </Button>
    </div>
  );
};

export default SetRowActions;
