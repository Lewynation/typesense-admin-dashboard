import { getSynonym, getSynonymSetItem } from "@/actions";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { SynonymSchema } from "typesense/lib/Typesense/Synonym";

export const useSynonym = (synonymId: string, setName?: string) => {
  const params = useParams<{ id: string; name: string }>();
  const {
    data: synonym,
    error,
    isLoading,
  } = useSWR<SynonymSchema | undefined>(
    `/server/${params.id}/${setName ? `synonym-sets/${setName}` : `collection/${params.name}`}/synonyms/${synonymId}`,
    async () => {
      // SWR also runs for closed dialogs, before a synonym has been picked.
      if (!synonymId) return undefined;
      return setName
        ? getSynonymSetItem(params.id, setName, synonymId)
        : getSynonym(params.id, synonymId, params.name);
    },
  );
  return {
    synonym,
    error,
    isLoading,
  };
};
