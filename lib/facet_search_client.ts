import { toast } from "sonner";
import TypesenseInstantsearchAdapter from "typesense-instantsearch-adapter";

type AdapterClient = TypesenseInstantsearchAdapter["searchClient"];

interface FacetRequest {
  type?: string;
  facet?: string;
  indexName: string;
  params?: Record<string, unknown>;
}

/**
 * InstantSearch 8 looks up facet values through `search`, as requests with
 * `type: "facet"`. The Typesense adapter only knows the older, separate
 * `searchForFacetValues`, and would run those as normal searches.
 */
export const withFacetSearch = (client: AdapterClient) => ({
  ...client,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  search: async (requests: any): Promise<any> => {
    const isFacetSearch = (requests as FacetRequest[]).every(
      ({ type }) => type === "facet",
    );
    if (!isFacetSearch || !client.searchForFacetValues) {
      return client.search(requests);
    }
    try {
      const results = await client.searchForFacetValues(
        (requests as FacetRequest[]).map(({ facet, indexName, params }) => ({
          indexName,
          params: { ...params, facetName: facet ?? params?.facetName },
        })) as never,
      );
      return { results };
    } catch (error) {
      // InstantSearch doesn't handle failures here, unlike in normal searches.
      toast.error("Error searching filter values", {
        description: error instanceof Error ? error.message : String(error),
      });
      return { results: requests.map(() => ({ facetHits: [] })) };
    }
  },
});
