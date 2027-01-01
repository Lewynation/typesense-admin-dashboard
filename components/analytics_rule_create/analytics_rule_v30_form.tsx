"use client";

import { createAnalyticsRule, updateAnalyticsRule } from "@/actions";
import LabelledInput from "@/components/dialogs/add_collection_field/labelled_input";
import { BarLoaderFullScreenWidth } from "@/components/ui/bar_loader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import MultiValueInput from "@/components/ui/multi_value_input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { flattenReactFormErrors } from "@/lib/flatter_react_form_errors";
import { useCollections } from "@/swr/use_collections";
import {
  AnalyticsRuleV30,
  AnalyticsRuleV30Input,
  AnalyticsRuleV30Schema,
  toAnalyticsRulePayload,
} from "@/zod/analytics_rule_v30";
import { zodResolver } from "@hookform/resolvers/zod";
import { useParams, useRouter } from "next/navigation";
import {
  Control,
  Controller,
  FieldPath,
  useForm,
  useWatch,
} from "react-hook-form";
import { toast } from "sonner";
import { AnalyticsRuleSchema } from "typesense/lib/Typesense/AnalyticsRule";

const RULE_TYPES = [
  { value: "popular_queries", label: "Popular Queries" },
  { value: "nohits_queries", label: "No Hit Queries" },
  { value: "counter", label: "Counter" },
  { value: "log", label: "Log" },
];

const EVENT_TYPES = ["click", "conversion", "visit", "search"].map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

const optionalNumber = {
  setValueAs: (value: unknown) =>
    value === "" || value == null ? undefined : Number(value),
};

const AnalyticsRuleV30Form = ({ rule }: { rule?: AnalyticsRuleSchema }) => {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { collections } = useCollections();
  const isEdit = !!rule;
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AnalyticsRuleV30Input, unknown, AnalyticsRuleV30>({
    defaultValues: rule
      ? (rule as AnalyticsRuleV30Input)
      : {
          type: "popular_queries",
          event_type: "search",
          params: { capture_search_requests: true, limit: 1000 },
        },
    resolver: zodResolver(AnalyticsRuleV30Schema),
  });
  const type = useWatch({ control, name: "type" });
  const eventType = useWatch({ control, name: "event_type" });
  const isQueryRule = type === "popular_queries" || type === "nohits_queries";
  const takesSearches =
    isQueryRule || (type === "log" && eventType === "search");
  const collectionOptions = (collections ?? []).map(({ name }) => ({
    value: name,
    label: name,
  }));

  const handleSave = async (formData: AnalyticsRuleV30) => {
    const payload = toAnalyticsRulePayload(formData);
    const result = isEdit
      ? await updateAnalyticsRule(params.id, rule.name, payload)
      : await createAnalyticsRule(params.id, payload);
    if (!result.success) {
      setError("root", { message: result.error });
      toast.error("Error", {
        description: result.error,
        className: "font-mono",
      });
      return;
    }
    toast.success(`Analytics Rule ${isEdit ? "Edited" : "Created"}`, {
      className: "font-mono",
    });
    router.push(`/server/${params.id}/analytics-rules`);
  };

  return (
    <form className="mt-5" onSubmit={handleSubmit(handleSave)}>
      {isSubmitting && <BarLoaderFullScreenWidth loading />}
      <LabelledInput
        id="name"
        title="Name"
        placeHolder="Enter Analytics Rule Name"
        // Not `disabled`: react-hook-form would drop the value on submit.
        readOnly={isEdit}
        {...register("name")}
      />
      <SelectField
        control={control}
        name="type"
        label="Rule Type"
        options={RULE_TYPES}
        // Typesense can't change these three on an existing rule.
        disabled={isEdit}
        onChange={(value) =>
          setValue(
            "event_type",
            value === "counter" || value === "log" ? "click" : "search",
          )
        }
      />
      <SelectField
        control={control}
        name="collection"
        label="Source Collection"
        options={collectionOptions}
        disabled={isEdit}
      />
      {!isQueryRule && (
        <SelectField
          control={control}
          name="event_type"
          label="Event Type"
          options={EVENT_TYPES}
          disabled={isEdit}
        />
      )}
      <LabelledInput
        id="rule_tag"
        title="Rule Tag (optional)"
        placeHolder="Label rules to find them together later"
        {...register("rule_tag")}
      />
      {type !== "log" && (
        <SelectField
          control={control}
          name="params.destination_collection"
          label="Destination Collection"
          options={collectionOptions}
        />
      )}
      {type === "counter" && (
        <>
          <LabelledInput
            id="counter_field"
            title="Counter Field"
            placeHolder="Numeric field to increment"
            {...register("params.counter_field")}
          />
          <LabelledInput
            id="weight"
            title="Weight (optional)"
            placeHolder="How much each event adds"
            type="number"
            {...register("params.weight", optionalNumber)}
          />
        </>
      )}
      {isQueryRule && (
        <LabelledInput
          id="limit"
          title="Limit"
          placeHolder="Number of top queries to keep"
          type="number"
          {...register("params.limit", optionalNumber)}
        />
      )}
      {takesSearches && (
        <>
          <Controller
            name="params.meta_fields"
            control={control}
            render={({ field }) => (
              <MultiValueInput
                initialValue={field.value}
                label="Meta Fields (optional): filter_by, analytics_tag"
                onValueChange={field.onChange}
              />
            )}
          />
          <CheckboxField
            control={control}
            name="params.capture_search_requests"
            label="Capture Search Requests"
            description="When off, only events sent through the analytics API are counted."
          />
        </>
      )}
      {type === "popular_queries" && (
        <CheckboxField
          control={control}
          name="params.expand_query"
          label="Expand Query"
          description="Aggregate the expanded versions of the search queries made."
        />
      )}
      <div className="my-5">
        {flattenReactFormErrors(errors).map((error) => (
          <p
            className="text-destructive text-sm font-mono w-full break-all"
            key={error}
          >
            {error}
          </p>
        ))}
      </div>
      <div className="flex justify-end">
        <Button type="submit" className="font-mono" disabled={isSubmitting}>
          {isEdit ? "Edit" : "Create"} Analytics Rule
        </Button>
      </div>
    </form>
  );
};

type RuleControl = Control<AnalyticsRuleV30Input, unknown, AnalyticsRuleV30>;

const SelectField = ({
  control,
  name,
  label,
  options,
  disabled,
  onChange,
}: {
  control: RuleControl;
  name: FieldPath<AnalyticsRuleV30Input>;
  label: string;
  options: { value: string; label: string }[];
  disabled?: boolean;
  onChange?: (value: string) => void;
}) => (
  <div className="grid gap-3 my-3">
    <Label htmlFor={name} className="font-mono">
      {label}
    </Label>
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Select
          value={(field.value as string | undefined) ?? ""}
          disabled={disabled}
          onValueChange={(value) => {
            // Radix reports "" while the options are still loading.
            if (!value) return;
            field.onChange(value);
            onChange?.(value);
          }}
        >
          <SelectTrigger id={name} className="w-full font-mono">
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
      )}
    />
  </div>
);

const CheckboxField = ({
  control,
  name,
  label,
  description,
}: {
  control: RuleControl;
  name: "params.capture_search_requests" | "params.expand_query";
  label: string;
  description: string;
}) => (
  <Controller
    name={name}
    control={control}
    render={({ field }) => (
      <div className="flex items-start gap-3 my-3">
        <Checkbox
          id={name}
          checked={field.value ?? false}
          onCheckedChange={(checked) => field.onChange(checked === true)}
        />
        <div className="grid gap-2">
          <Label htmlFor={name} className="font-mono">
            {label}
          </Label>
          <p className="text-muted-foreground text-sm font-mono">
            {description}
          </p>
        </div>
      </div>
    )}
  />
);

export default AnalyticsRuleV30Form;
