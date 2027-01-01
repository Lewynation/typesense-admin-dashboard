"use client";

import { sendAnalyticsEvent } from "@/actions";
import LabelledInput from "@/components/dialogs/add_collection_field/labelled_input";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AnalyticsEventTarget } from "@/lib/analytics_event_targets";
import { flattenReactFormErrors } from "@/lib/flatter_react_form_errors";
import {
  AnalyticsEventFields,
  createAnalyticsEventSchema,
  toAnalyticsEventPayload,
} from "@/zod/analytics_event";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

const META_FIELDS = [
  {
    name: "filter_by",
    title: "Filter By (optional)",
    placeHolder: "e.g. brand:=Nike",
  },
  {
    name: "analytics_tag",
    title: "Analytics Tag (optional)",
    placeHolder: "Enter an analytics tag",
  },
] as const;

const SendAnalyticsEventDialog = ({
  ruleName,
  targets,
}: {
  ruleName: string;
  targets: AnalyticsEventTarget[];
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [targetName, setTargetName] = useState(targets[0]?.name);
  const target = targets.find(({ name }) => name === targetName) ?? targets[0];

  if (!target) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" title="Send event">
          <Send className="h-5 w-5 text-muted-foreground" />
          <span className="sr-only">Send event</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono">Send event</DialogTitle>
          <DialogDescription className="font-mono">
            Sends a {target.eventType} event to {ruleName}. It is saved on the
            next analytics flush.
          </DialogDescription>
        </DialogHeader>
        {targets.length > 1 && (
          <SelectInput
            id="event-name"
            label="Event"
            value={target.name}
            onChange={setTargetName}
            options={targets.map(({ name, eventType }) => ({
              value: name,
              label: `${name} (${eventType})`,
            }))}
          />
        )}
        <EventForm
          // Each event has its own fields and validation.
          key={target.name}
          target={target}
          onSent={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};

const EventForm = ({
  target,
  onSent,
}: {
  target: AnalyticsEventTarget;
  onSent: () => void;
}) => {
  const params = useParams<{ id: string }>();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AnalyticsEventFields>({
    defaultValues: {
      q: "",
      user_id: "",
      document_ids: "",
      collection: "",
      filter_by: "",
      analytics_tag: "",
      extra_data: "",
    },
    resolver: zodResolver(createAnalyticsEventSchema(target)),
  });
  const isSearch = target.eventType === "search";
  const isCustom = target.eventType === "custom";

  const handleSend = async (fields: AnalyticsEventFields) => {
    const result = await sendAnalyticsEvent(
      params.id,
      toAnalyticsEventPayload(target, fields),
    );
    if (!result.success) {
      toast.error("Error", {
        description: result.error,
        className: "font-mono",
      });
      return;
    }
    toast.success("Event sent", { className: "font-mono" });
    onSent();
  };

  return (
    <form onSubmit={handleSubmit(handleSend)}>
      {target.collections.length > 1 && (
        <Controller
          name="collection"
          control={control}
          render={({ field }) => (
            <SelectInput
              id="collection"
              label="Collection"
              value={field.value}
              onChange={field.onChange}
              options={target.collections.map((name) => ({
                value: name,
                label: name,
              }))}
            />
          )}
        />
      )}
      {isSearch && (
        <LabelledInput
          id="q"
          title="Search Query"
          placeHolder="What the user searched for"
          {...register("q")}
        />
      )}
      {!isSearch && (
        <div className="grid gap-3 my-3">
          <Label htmlFor="document_ids" className="font-mono">
            {isCustom ? "Document Id" : "Document Ids"}
          </Label>
          <Textarea
            id="document_ids"
            className="font-mono"
            placeholder={isCustom ? "Enter a document id" : "One id per line"}
            {...register("document_ids")}
          />
          {target.ruleType === "counter" && target.documentCollection && (
            <p className="text-muted-foreground text-sm font-mono">
              Ids must exist in {target.documentCollection}. Typesense ignores
              unknown ones without an error.
            </p>
          )}
        </div>
      )}
      <LabelledInput
        id="user_id"
        title={target.isUserRequired ? "User Id" : "User Id (optional)"}
        placeHolder="Who the event is for"
        {...register("user_id")}
      />
      {target.ruleType === "log" && !isSearch && (
        <LabelledInput
          id="q"
          title="Search Query (optional)"
          placeHolder="The search that led to this event"
          {...register("q")}
        />
      )}
      {isSearch &&
        META_FIELDS.filter(
          ({ name }) => target.metaFields?.includes(name) ?? true,
        ).map(({ name, title, placeHolder }) => (
          <LabelledInput
            key={name}
            id={name}
            title={title}
            placeHolder={placeHolder}
            {...register(name)}
          />
        ))}
      {isCustom && (
        <div className="grid gap-3 my-3">
          <Label htmlFor="extra_data" className="font-mono">
            Extra Data (optional)
          </Label>
          <Textarea
            id="extra_data"
            className="font-mono"
            placeholder='{"source": "newsletter"}'
            {...register("extra_data")}
          />
        </div>
      )}
      <div className="my-3">
        {flattenReactFormErrors(errors).map((error) => (
          <p
            className="text-destructive text-sm font-mono w-full break-all"
            key={error}
          >
            {error}
          </p>
        ))}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="font-mono">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" className="font-mono" disabled={isSubmitting}>
          Send
        </Button>
      </DialogFooter>
    </form>
  );
};

const SelectInput = ({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) => (
  <div className="grid gap-3 my-3">
    <Label htmlFor={id} className="font-mono">
      {label}
    </Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full font-mono">
        <SelectValue placeholder={`Select ${label}`} />
      </SelectTrigger>
      <SelectContent className="font-mono">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export default SendAnalyticsEventDialog;
