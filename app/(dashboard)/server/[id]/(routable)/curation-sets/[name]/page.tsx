import SetDetailsPage from "@/components/resource_sets/set_details_page";

const CurationSetPage = async ({
  params,
}: {
  params: Promise<{ id: string; name: string }>;
}) => {
  const { id, name } = await params;
  return (
    <SetDetailsPage
      kind="curation"
      serverId={id}
      setName={decodeURIComponent(name)}
    />
  );
};

export default CurationSetPage;
