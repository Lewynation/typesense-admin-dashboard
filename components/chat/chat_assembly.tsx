"use client";

import GuideLink from "@/components/guides/guide_link";
import { useDialog } from "@/components/dialogs/dialog_provider";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  ChatSettings,
  defaultSearchFor,
  EMPTY_SETTINGS,
  isHistoryCollection,
} from "@/lib/chat_request";
import { apiToLocalConversationalModel } from "@/lib/conversational_model_manipulator";
import { useCollections } from "@/swr/use_collections";
import { SendHorizontal, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import { ConversationModelSchema } from "typesense/lib/Typesense/ConversationModel";
import ChatInspector from "./chat_inspector";
import ChatJsonEditor from "./chat_json_editor";
import ChatSettingsForm from "./chat_settings_form";
import ChatTurnView from "./chat_turn_view";
import ConversationList, { historyKey } from "./conversation_list";
import { useChat } from "./use_chat";

const ChatAssembly = ({
  serverId,
  models,
  initialModelId,
  initialCollection,
}: {
  serverId: string;
  models: ConversationModelSchema[];
  initialModelId?: string;
  initialCollection?: string;
}) => {
  const { showCreateConversationModelDialog } = useDialog();
  const { collections } = useCollections();
  const { mutate } = useSWRConfig();
  const [settings, setSettings] = useState<ChatSettings>({
    conversation_model_id: initialModelId ?? models[0]?.id,
    ...EMPTY_SETTINGS,
  });
  const [settingsError, setSettingsError] = useState<string>();
  const [question, setQuestion] = useState("");
  const [tab, setTab] = useState("settings");
  const [inspectedKey, setInspectedKey] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);

  // Falls back while no model is chosen, e.g. right after creating the first.
  const modelId = settings.conversation_model_id ?? models[0]?.id;
  const model = models.find(({ id }) => id === modelId);
  const historyCollection = model?.history_collection;

  const { turns, conversation, isRunning, ask, stop, open } = useChat(
    serverId,
    () =>
      mutate(
        (key) =>
          Array.isArray(key) &&
          key[0] === historyKey(serverId, historyCollection),
      ),
  );
  const inspected =
    turns.find(({ key }) => key === inspectedKey) ?? turns[turns.length - 1];

  // Collections load after the page, so the first one is picked once they do.
  const [hasDefault, setHasDefault] = useState(false);
  if (collections && !hasDefault) {
    setHasDefault(true);
    const first =
      collections.find(({ name }) => name === initialCollection) ??
      collections.find((collection) => !isHistoryCollection(collection));
    if (first && !settings.searches[0]?.collection) {
      setSettings({ ...settings, searches: [defaultSearchFor(first)] });
    }
  }

  const lastTurn = turns[turns.length - 1];
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [turns.length, lastTurn?.text, lastTurn?.status]);

  const problem = !models.length
    ? "Create a conversation model to start chatting."
    : !model
      ? `The model "${modelId}" doesn't exist on this server.`
      : settingsError
        ? "Fix the JSON settings first."
        : settings.searches.some(({ collection }) => !collection)
          ? "Choose a collection to chat with."
          : undefined;
  const canAsk = !problem && !isRunning && !!question.trim();
  const startsOver =
    !!conversation && conversation.historyCollection !== historyCollection;

  const send = (text: string, previousTurns = turns) => {
    if (!model) return;
    setInspectedKey(undefined);
    ask(
      text,
      { ...settings, conversation_model_id: model.id },
      model,
      previousTurns,
    );
  };

  const handleSubmit = () => {
    if (!canAsk) return;
    send(question.trim());
    setQuestion("");
  };

  return (
    <div className="grid min-w-0 gap-4 lg:h-[calc(100vh-6rem)] lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[15rem_minmax(0,1fr)_24rem]">
      <aside className="hidden min-h-0 xl:block">
        <ConversationList
          serverId={serverId}
          model={model}
          activeId={conversation?.id}
          onOpen={open}
        />
      </aside>

      <section className="flex min-h-[70vh] min-w-0 flex-col rounded-xl border bg-card lg:min-h-0">
        <div className="flex-1 space-y-6 overflow-y-auto p-4" role="log">
          {turns.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center font-mono">
              <h1 className="text-xl font-bold">Chat with your data</h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Typesense searches your collection for each question and gives
                the results to your model to answer from.
              </p>
              {!models.length && (
                <Button
                  className="font-mono"
                  onClick={() => showCreateConversationModelDialog(true)}
                >
                  Create a conversation model
                </Button>
              )}
              <GuideLink slug="chat">Follow the step-by-step guide</GuideLink>
            </div>
          )}
          {turns.map((turn, index) => (
            <ChatTurnView
              key={turn.key}
              turn={turn}
              onInspect={() => {
                setInspectedKey(turn.key);
                setTab("inspector");
              }}
              onReuse={() => setQuestion(turn.question)}
              onRetry={
                index === turns.length - 1 && !isRunning && !problem
                  ? () => send(turn.question, turns.slice(0, -1))
                  : undefined
              }
            />
          ))}
          {/* Left out of an empty chat, where its spacing would add a scrollbar. */}
          {turns.length > 0 && <div ref={endRef} />}
        </div>
        <form
          className="border-t p-3"
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        >
          {(problem || startsOver) && (
            <p className="pb-2 font-mono text-xs text-muted-foreground">
              {problem ??
                "This model stores its history in another collection, so your next question starts a new conversation."}
            </p>
          )}
          <div className="flex items-end gap-2">
            <Textarea
              aria-label="Question"
              className="max-h-40 min-h-10 font-mono"
              placeholder="Ask about your data. Shift+Enter adds a line."
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  handleSubmit();
                }
              }}
            />
            {isRunning ? (
              <Button type="button" variant="outline" onClick={stop}>
                <Square /> <span className="font-mono">Stop</span>
              </Button>
            ) : (
              <Button type="submit" disabled={!canAsk}>
                <SendHorizontal /> <span className="font-mono">Ask</span>
              </Button>
            )}
          </div>
          {/* {turns.length > 0 && (
            <div className="pt-2">
              <GuideLink slug="chat">Chat guide</GuideLink>
            </div>
          )} */}
        </form>
      </section>

      <aside className="min-h-0 min-w-0">
        <Tabs value={tab} onValueChange={setTab} className="h-full min-h-0">
          <TabsList className="w-full">
            <TabsTrigger value="settings" className="font-mono">
              Settings
            </TabsTrigger>
            <TabsTrigger value="json" className="font-mono">
              JSON
            </TabsTrigger>
            <TabsTrigger value="inspector" className="font-mono">
              Inspector
            </TabsTrigger>
            <TabsTrigger value="history" className="font-mono xl:hidden">
              History
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="settings"
            className="min-h-0 space-y-5 overflow-y-auto pr-1"
          >
            <ChatSettingsForm
              settings={settings}
              onChange={setSettings}
              models={models}
              modelId={modelId}
              collections={collections}
              onCreateModel={() => showCreateConversationModelDialog(true)}
              onEditModel={
                model &&
                ((isDuplicate) =>
                  showCreateConversationModelDialog(
                    true,
                    apiToLocalConversationalModel(model),
                    isDuplicate,
                  ))
              }
            />
          </TabsContent>
          {/* Stays mounted so that unfinished JSON survives a tab change. */}
          <TabsContent
            value="json"
            forceMount
            className="min-h-0 data-[state=inactive]:hidden"
          >
            <ChatJsonEditor
              settings={settings}
              onChange={setSettings}
              error={settingsError}
              onError={setSettingsError}
            />
          </TabsContent>
          <TabsContent
            value="inspector"
            className="min-h-0 overflow-y-auto pr-1"
          >
            <ChatInspector turn={inspected} />
          </TabsContent>
          <TabsContent value="history" className="min-h-0 xl:hidden">
            <ConversationList
              serverId={serverId}
              model={model}
              activeId={conversation?.id}
              onOpen={open}
            />
          </TabsContent>
        </Tabs>
      </aside>
    </div>
  );
};

export default ChatAssembly;
