"use client";

import { getSearchPresets } from "@/actions";
import ResourceReadmore from "@/components/shared/resource_readmore";
import { Button } from "@/components/ui/button";
import { CircularSpinner } from "@/components/ui/circular_spinner";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DocumentationLinks } from "@/config/documentaion_links";
import { parseJsonObject } from "@/lib/parse_json_object";
import { useCollections } from "@/swr/use_collections";
import { Editor } from "@monaco-editor/react";
import { useTheme } from "@teispace/next-themes";
import { useState } from "react";
import useSWR from "swr";

type Mode = "single" | "multi";

const NO_PRESET = "none";

const INITIAL_REQUESTS: Record<Mode, string> = {
  single: JSON.stringify({ q: "*", query_by: "", per_page: 10 }, null, 2),
  multi: JSON.stringify(
    { searches: [{ collection: "", q: "*", query_by: "" }] },
    null,
    2,
  ),
};

const PlaygroundAssembly = ({ serverId }: { serverId: string }) => {
  const { theme } = useTheme();
  const { collections } = useCollections();
  const { data: presets } = useSWR(`/server/${serverId}/presets`, () =>
    getSearchPresets(serverId),
  );
  const [mode, setMode] = useState<Mode>("single");
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [collection, setCollection] = useState("");
  const [preset, setPreset] = useState(NO_PRESET);
  const [response, setResponse] = useState("");
  const [summary, setSummary] = useState<string>();
  const [error, setError] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);
  const editorTheme = theme === "light" ? "light" : "vs-dark";

  const handleRun = async () => {
    const parsed = parseJsonObject(requests[mode]);
    if (!parsed.success) {
      setError(parsed.error);
      return;
    }
    setError(undefined);
    setIsRunning(true);
    try {
      const startedAt = performance.now();
      const result = await fetch(
        `/api/typesense/search/${serverId}/multi_search`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "multi"
              ? parsed.value
              : {
                  searches: [
                    {
                      collection,
                      ...(preset !== NO_PRESET && { preset }),
                      ...parsed.value,
                    },
                  ],
                },
          ),
        },
      );
      const elapsed = Math.round(performance.now() - startedAt);
      const body = await result.json();
      const shown = mode === "single" && body.results ? body.results[0] : body;
      setResponse(JSON.stringify(shown, null, 2));
      setSummary(
        [
          `HTTP ${shown.code ?? result.status}`,
          shown.found !== undefined && `${shown.found} found`,
          shown.search_time_ms !== undefined &&
            `${shown.search_time_ms} ms in Typesense`,
          `${elapsed} ms in total`,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "The search failed");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-mono font-bold text-xl">Search playground</h1>
        <p className="font-mono text-sm text-muted-foreground">
          Try search parameters and see the raw response.
          <ResourceReadmore link={DocumentationLinks.search} />
        </p>
      </div>
      <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
        <TabsList className="font-mono">
          <TabsTrigger value="single">Single search</TabsTrigger>
          <TabsTrigger value="multi">Multi search</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-end gap-4">
        {mode === "single" && (
          <>
            <PlaygroundSelect
              id="playground-collection"
              label="Collection"
              value={collection}
              onChange={setCollection}
              options={(collections ?? []).map(({ name }) => name)}
            />
            <PlaygroundSelect
              id="playground-preset"
              label="Preset"
              value={preset}
              onChange={setPreset}
              options={[
                NO_PRESET,
                ...(presets?.presets ?? []).map(({ name }) => name),
              ]}
            />
          </>
        )}
        <Button
          className="font-mono"
          onClick={handleRun}
          disabled={isRunning || (mode === "single" && !collection)}
        >
          Run search
        </Button>
        {isRunning && <CircularSpinner size={20} />}
      </div>
      <p className="font-mono text-sm min-h-5" role="status">
        {error ? <span className="text-destructive">{error}</span> : summary}
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <p className="font-mono text-sm mb-2">
            {mode === "single" ? "Search parameters" : "Request body"}
          </p>
          <Editor
            height="60vh"
            language="json"
            path={`playground-${mode}.json`}
            value={requests[mode]}
            onChange={(value) =>
              setRequests((current) => ({ ...current, [mode]: value ?? "" }))
            }
            options={{ minimap: { enabled: false } }}
            loading={<CircularSpinner />}
            theme={editorTheme}
          />
        </div>
        <div>
          <p className="font-mono text-sm mb-2">Response</p>
          <Editor
            height="60vh"
            language="json"
            path="playground-response.json"
            value={response}
            options={{
              readOnly: true,
              domReadOnly: true,
              minimap: { enabled: false },
            }}
            loading={<CircularSpinner />}
            theme={editorTheme}
          />
        </div>
      </div>
    </div>
  );
};

const PlaygroundSelect = ({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) => (
  <div className="grid gap-2">
    <Label htmlFor={id} className="font-mono">
      {label}
    </Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-56 font-mono">
        <SelectValue placeholder={`Select a ${label.toLowerCase()}`} />
      </SelectTrigger>
      <SelectContent className="font-mono">
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export default PlaygroundAssembly;
