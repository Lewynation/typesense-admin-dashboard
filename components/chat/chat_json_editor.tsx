"use client";

import { ChatSettings, validateChatSettings } from "@/lib/chat_request";
import { parseJsonObject } from "@/lib/parse_json_object";
import { Editor } from "@monaco-editor/react";
import { useTheme } from "@teispace/next-themes";
import { useState } from "react";

const ChatJsonEditor = ({
  settings,
  onChange,
  error,
  onError,
}: {
  settings: ChatSettings;
  onChange: (settings: ChatSettings) => void;
  error?: string;
  onError: (error?: string) => void;
}) => {
  const { resolvedTheme } = useTheme();
  const [text, setText] = useState(() => JSON.stringify(settings, null, 2));
  const [shown, setShown] = useState(settings);

  // Changes made in the form replace the text. Typing here must not reformat it.
  if (settings !== shown) {
    setShown(settings);
    setText(JSON.stringify(settings, null, 2));
    if (error) onError(undefined);
  }

  const handleChange = (value = "") => {
    if (value === text) return;
    setText(value);
    const parsed = parseJsonObject(value);
    const problem = parsed.success
      ? validateChatSettings(parsed.value)
      : parsed.error;
    onError(problem);
    if (parsed.success && !problem) {
      const next = parsed.value as ChatSettings;
      setShown(next);
      onChange(next);
    }
  };

  return (
    <div className="flex h-full flex-col gap-2">
      <p className="font-mono text-xs text-muted-foreground">
        The whole request except the question. Add any Typesense search
        parameter: inside a search it applies to that collection, at the top
        level to all of them.
      </p>
      <div className="h-[28rem] overflow-hidden rounded-lg border lg:h-auto lg:min-h-0 lg:flex-1">
        <Editor
          language="json"
          theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
          value={text}
          onChange={handleChange}
          options={{
            minimap: { enabled: false },
            lineNumbers: "off",
            wordWrap: "on",
            scrollBeyondLastLine: false,
          }}
        />
      </div>
      {error && (
        <p role="alert" className="font-mono text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
};

export default ChatJsonEditor;
