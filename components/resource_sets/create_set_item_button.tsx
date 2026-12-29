"use client";

import { useDialog } from "@/components/dialogs/dialog_provider";
import { Button } from "@/components/ui/button";
import { SetKind } from "@/lib/resource_sets";

const CreateSetItemButton = ({
  kind,
  setName,
}: {
  kind: SetKind;
  setName: string;
}) => {
  const { showCreateCurationDialog, showCreateSynonymDialog } = useDialog();
  return (
    <Button
      className="font-mono"
      size="sm"
      onClick={() =>
        kind === "synonym"
          ? showCreateSynonymDialog(true, undefined, setName)
          : showCreateCurationDialog(true, undefined, false, setName)
      }
    >
      Add {kind}
    </Button>
  );
};

export default CreateSetItemButton;
