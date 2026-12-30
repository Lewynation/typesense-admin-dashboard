"use client";

import { linkResourceSets } from "@/actions";
import { Button } from "@/components/ui/button";
import { MultiSelectDropdown } from "@/components/ui/multi_value_drop_down";
import { SET_KINDS, SetKind } from "@/lib/resource_sets";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const LinkSetsForm = ({
  kind,
  collectionName,
  availableSets,
  linkedSets,
}: {
  kind: SetKind;
  collectionName: string;
  availableSets: string[];
  linkedSets: string[];
}) => {
  const params = useParams<{ id: string }>();
  const [selected, setSelected] = useState(linkedSets);
  const [isSaving, setIsSaving] = useState(false);
  const isUnchanged =
    selected.length === linkedSets.length &&
    selected.every((name) => linkedSets.includes(name));

  const handleSave = async () => {
    setIsSaving(true);
    const result = await linkResourceSets(
      params.id,
      kind,
      collectionName,
      selected,
    );
    setIsSaving(false);
    if (!result.success) {
      toast.error("Error", {
        description: result.error,
        className: "font-mono",
      });
      return;
    }
    toast.success("Linked sets updated", { className: "font-mono" });
  };

  return (
    <div className="flex items-center gap-3 w-full">
      <MultiSelectDropdown
        options={availableSets}
        initialSelected={linkedSets}
        placeholder={`Select the ${SET_KINDS[kind].title.toLowerCase()}s to link`}
        onValueChange={setSelected}
      />
      <Button
        className="font-mono"
        disabled={isUnchanged || isSaving}
        onClick={handleSave}
      >
        Save links
      </Button>
    </div>
  );
};

export default LinkSetsForm;
