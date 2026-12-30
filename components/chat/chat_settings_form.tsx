"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChatSearch,
  ChatSettings,
  defaultSearchFor,
  exposedVectorFields,
  queryableFields,
  splitList,
} from "@/lib/chat_request";
import { Plus, Trash } from "lucide-react";
import { useId } from "react";
import { CollectionSchema } from "typesense/lib/Typesense/Collection";
import { ConversationModelSchema } from "typesense/lib/Typesense/ConversationModel";

/** The most used search parameters. The JSON view accepts all of them. */
const TEXT_PARAMETERS = [
  ["filter_by", "Filter", "e.g. rating:>4"],
  ["sort_by", "Sort by", "e.g. rating:desc"],
  ["include_fields", "Fields to send", "All fields"],
  ["exclude_fields", "Fields to leave out", "None"],
  ["vector_query", "Vector query", "e.g. embedding:([], k:50)"],
  ["preset", "Search preset", "Name of a preset"],
] as const;

const ChatSettingsForm = ({
  settings,
  onChange,
  models,
  modelId,
  collections,
  onCreateModel,
  onEditModel,
}: {
  settings: ChatSettings;
  onChange: (settings: ChatSettings) => void;
  models: ConversationModelSchema[];
  modelId?: string;
  collections?: CollectionSchema[];
  onCreateModel: () => void;
  onEditModel?: (isDuplicate: boolean) => void;
}) => {
  const { searches } = settings;
  const setSearch = (index: number, search: ChatSearch) =>
    onChange({
      ...settings,
      searches: searches.map((s, i) => (i === index ? search : s)),
    });

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <Label className="font-mono">Conversation model</Label>
        <Select
          value={modelId ?? ""}
          onValueChange={(id) =>
            onChange({ ...settings, conversation_model_id: id })
          }
        >
          <SelectTrigger
            className="w-full font-mono"
            aria-label="Conversation model"
            disabled={!models.length}
          >
            <SelectValue
              placeholder={modelId ?? "No conversation models yet"}
            />
          </SelectTrigger>
          <SelectContent>
            {models.map(({ id, model_name }) => (
              <SelectItem key={id} value={id} className="font-mono">
                {id}
                <span className="text-muted-foreground"> ({model_name})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-2">
          {onEditModel && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="font-mono"
                onClick={() => onEditModel(false)}
              >
                Edit prompt &amp; model
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="font-mono"
                onClick={() => onEditModel(true)}
              >
                Duplicate
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            className="font-mono"
            onClick={onCreateModel}
          >
            New
          </Button>
        </div>
      </div>

      {searches.map((search, index) => (
        <SearchFields
          key={index}
          search={search}
          collections={collections}
          onChange={(changed) => setSearch(index, changed)}
          onRemove={
            searches.length > 1
              ? () =>
                  onChange({
                    ...settings,
                    searches: searches.filter((_, i) => i !== index),
                  })
              : undefined
          }
        />
      ))}
      <Button
        variant="outline"
        className="font-mono"
        onClick={() =>
          onChange({ ...settings, searches: [...searches, { per_page: 5 }] })
        }
      >
        <Plus /> Add a collection
      </Button>

      <Label className="flex items-start gap-3 rounded-lg border p-3 font-mono">
        <Checkbox
          checked={settings.conversation_stream === true}
          onCheckedChange={(checked) =>
            onChange({
              ...settings,
              conversation_stream: checked === true || undefined,
            })
          }
        />
        <span className="grid gap-1.5 font-normal">
          <span className="text-sm leading-none font-medium">
            Stream answers (experimental)
          </span>
          <span className="text-sm text-muted-foreground">
            Shows words as they arrive. Typesense v30 and v31 cut streamed
            answers from vLLM models short, so leave this off for those.
          </span>
        </span>
      </Label>
    </div>
  );
};

const SearchFields = ({
  search,
  collections,
  onChange,
  onRemove,
}: {
  search: ChatSearch;
  collections?: CollectionSchema[];
  onChange: (search: ChatSearch) => void;
  onRemove?: () => void;
}) => {
  const id = useId();
  const collection = collections?.find(
    ({ name }) => name === search.collection,
  );
  const fields = collection && queryableFields(collection);
  const queryBy = splitList(search.query_by);
  const exposed = collection ? exposedVectorFields(search, collection) : [];

  const set = (parameter: string, value: unknown) =>
    onChange({ ...search, [parameter]: value === "" ? undefined : value });

  return (
    <fieldset className="grid min-w-0 gap-3 rounded-lg border p-3">
      <div className="flex items-end gap-2">
        <div className="grid min-w-0 flex-1 gap-2">
          <Label className="font-mono">Collection</Label>
          <Select
            value={search.collection ?? ""}
            onValueChange={(name) => {
              const chosen = collections?.find((c) => c.name === name);
              // Other parameters name fields of the previous collection.
              if (chosen) {
                onChange({
                  ...defaultSearchFor(chosen),
                  ...(search.per_page !== undefined && {
                    per_page: search.per_page,
                  }),
                });
              }
            }}
          >
            <SelectTrigger
              className="w-full min-w-0 font-mono"
              aria-label="Collection"
            >
              <SelectValue
                placeholder={search.collection || "Select a collection"}
              />
            </SelectTrigger>
            <SelectContent>
              {collections?.map(({ name }) => (
                <SelectItem key={name} value={name} className="font-mono">
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {onRemove && (
          <Button
            variant="outline"
            size="icon"
            aria-label="Remove collection"
            onClick={onRemove}
          >
            <Trash className="text-destructive" />
          </Button>
        )}
      </div>

      {fields && (
        <div className="grid gap-2">
          <Label className="font-mono">Search in</Label>
          <div className="flex flex-wrap gap-1">
            {[...fields.embedding, ...fields.text].map((name) => {
              const isOn = queryBy.includes(name);
              return (
                <Button
                  key={name}
                  size="sm"
                  variant={isOn ? "default" : "outline"}
                  aria-pressed={isOn}
                  className="h-7 font-mono text-xs"
                  onClick={() =>
                    set(
                      "query_by",
                      (isOn
                        ? queryBy.filter((field) => field !== name)
                        : [...queryBy, name]
                      ).join(","),
                    )
                  }
                >
                  {name}
                  {fields.embedding.includes(name) && " (meaning)"}
                </Button>
              );
            })}
          </div>
          {fields.embedding.length === 0 && (
            <p className="font-mono text-xs text-amber-700 dark:text-amber-400">
              This collection has no auto embedding field, so it is searched by
              keyword. Questions in full sentences may find nothing.
            </p>
          )}
        </div>
      )}
      {exposed.length > 0 && (
        <div className="grid gap-2 font-mono text-xs text-amber-700 dark:text-amber-400">
          <p>
            The vectors in {exposed.join(", ")} are sent to the model and use up
            its context.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="w-fit font-mono"
            onClick={() =>
              set(
                "exclude_fields",
                [...splitList(search.exclude_fields), ...exposed].join(","),
              )
            }
          >
            Leave them out
          </Button>
        </div>
      )}

      <div className="grid gap-2">
        <Label htmlFor={`${id}-per_page`} className="font-mono">
          Documents to answer from
        </Label>
        <Input
          id={`${id}-per_page`}
          type="number"
          min={1}
          max={250}
          className="font-mono"
          placeholder="10"
          value={(search.per_page as number | undefined) ?? ""}
          onChange={(event) =>
            set(
              "per_page",
              event.target.value === ""
                ? undefined
                : Number(event.target.value),
            )
          }
        />
      </div>
      <details
        className="group"
        open={
          TEXT_PARAMETERS.some(
            ([p]) => p !== "exclude_fields" && !!search[p],
          ) || undefined
        }
      >
        <summary className="cursor-pointer font-mono text-sm font-medium">
          Filters, fields and vectors
        </summary>
        <div className="grid gap-3 pt-3">
          {TEXT_PARAMETERS.map(([parameter, label, placeholder]) => (
            <div key={parameter} className="grid gap-2">
              <Label htmlFor={`${id}-${parameter}`} className="font-mono">
                {label}
              </Label>
              <Input
                id={`${id}-${parameter}`}
                className="font-mono"
                placeholder={placeholder}
                value={String(search[parameter] ?? "")}
                onChange={(event) => set(parameter, event.target.value)}
              />
            </div>
          ))}
        </div>
      </details>
    </fieldset>
  );
};

export default ChatSettingsForm;
