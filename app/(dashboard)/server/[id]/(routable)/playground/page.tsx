import PlaygroundAssembly from "@/components/playground/playground_assembly";

const PlaygroundPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => <PlaygroundAssembly serverId={(await params).id} />;

export default PlaygroundPage;
