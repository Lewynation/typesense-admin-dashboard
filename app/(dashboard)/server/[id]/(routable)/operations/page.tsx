import OperationsAssembly from "@/components/operations/operations_assembly";

const OperationsPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => <OperationsAssembly serverId={(await params).id} />;

export default OperationsPage;
