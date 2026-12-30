import { getConversationalModels, getServerCapabilities } from "@/actions";
import ChatAssembly from "@/components/chat/chat_assembly";
import ResourceReadmore from "@/components/shared/resource_readmore";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DocumentationLinks } from "@/config/documentaion_links";

const ChatPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ model?: string; collection?: string }>;
}) => {
  const serverId = (await params).id;
  const { model, collection } = await searchParams;
  const { isV30Plus, version } = await getServerCapabilities(serverId);

  if (!isV30Plus) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-mono">
            Chat needs Typesense v30 or newer
          </CardTitle>
          <CardDescription className="font-mono">
            This server runs {version ? `v${version}` : "an older version"}.
            Upgrade it to chat with your data from the dashboard.
            <ResourceReadmore link={DocumentationLinks.conversationModels} />
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <ChatAssembly
      serverId={serverId}
      models={(await getConversationalModels(serverId)) ?? []}
      initialModelId={model}
      initialCollection={collection}
    />
  );
};

export default ChatPage;
