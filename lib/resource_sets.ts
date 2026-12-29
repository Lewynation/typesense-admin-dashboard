/** Both kinds of set work the same way: named, shared, linked to collections. */
export type SetKind = "synonym" | "curation";

export const SET_KINDS = {
  synonym: {
    title: "Synonym Set",
    path: "synonym-sets",
    collectionProperty: "synonym_sets",
  },
  curation: {
    title: "Curation Set",
    path: "curation-sets",
    collectionProperty: "curation_sets",
  },
} as const;
