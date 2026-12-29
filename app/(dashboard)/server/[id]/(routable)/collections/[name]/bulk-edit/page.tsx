import BulkEditAssembly from "@/components/collections/bulk_edit/bulk_edit_assembly";

const BulkEditPage = async ({
  params,
}: {
  params: Promise<{ id: string; name: string }>;
}) => {
  const { id, name } = await params;
  return (
    <BulkEditAssembly serverId={id} collectionName={decodeURIComponent(name)} />
  );
};

export default BulkEditPage;
