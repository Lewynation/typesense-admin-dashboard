"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ComponentProps } from "react";

const ConfirmButton = ({
  label,
  title,
  description,
  onConfirm,
  ...buttonProps
}: {
  label: string;
  title: string;
  description: string;
  onConfirm: () => void;
} & Pick<ComponentProps<typeof Button>, "variant" | "disabled">) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button type="button" className="font-mono" {...buttonProps}>
        {label}
      </Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle className="font-mono">{title}</AlertDialogTitle>
        <AlertDialogDescription className="font-mono wrap-break-word">
          {description}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel className="font-mono">Cancel</AlertDialogCancel>
        <AlertDialogAction className="font-mono" onClick={onConfirm}>
          {label}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export default ConfirmButton;
