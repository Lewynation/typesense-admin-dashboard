"use client";

import { createResourceSet } from "@/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SET_KINDS, SetKind } from "@/lib/resource_sets";
import { useParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

const CreateSetDialog = ({
  kind,
  linkToCollection,
}: {
  kind: SetKind;
  linkToCollection?: string;
}) => {
  const params = useParams<{ id: string }>();
  const { title } = SET_KINDS[kind];
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    const result = await createResourceSet(
      params.id,
      kind,
      name.trim(),
      linkToCollection,
    );
    setIsSubmitting(false);
    if (!result.success) {
      toast.error("Error", {
        description: result.error,
        className: "font-mono",
      });
      return;
    }
    toast.success(`${title} created`, { className: "font-mono" });
    setName("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="font-mono">Create A {title}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="font-mono">Create a {title}</DialogTitle>
            <DialogDescription className="font-mono">
              {linkToCollection
                ? `The set will be linked to ${linkToCollection}.`
                : "Link the set to a collection for it to affect searches."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 my-4">
            <Label htmlFor="set-name" className="font-mono">
              Name
            </Label>
            <Input
              id="set-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Enter ${title} Name`}
              className="font-mono"
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="font-mono">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              className="font-mono"
              disabled={isSubmitting || !name.trim()}
            >
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateSetDialog;
