/** Marks a model as one that Typesense hosts and downloads by itself. */
export const BUILT_IN_MODEL_PREFIX = "ts/";

/** https://typesense.org/docs/30.2/api/vector-search.html */
export const BUILT_IN_EMBEDDING_MODELS: {
  name: string;
  dimensions: number;
  languages: string;
}[] = [
  { name: "all-MiniLM-L12-v2", dimensions: 384, languages: "English" },
  { name: "distilbert-base-uncased", dimensions: 768, languages: "English" },
  {
    name: "distiluse-base-multilingual-cased-v2",
    dimensions: 512,
    languages: "50+ languages",
  },
  { name: "e5-large-v2", dimensions: 1024, languages: "English" },
  { name: "e5-large", dimensions: 1024, languages: "English" },
  { name: "e5-small-v2", dimensions: 384, languages: "English" },
  { name: "e5-small", dimensions: 384, languages: "English" },
  { name: "finbert", dimensions: 768, languages: "English" },
  { name: "GATE-AraBert-v1", dimensions: 768, languages: "Arabic" },
  { name: "gte-large", dimensions: 1024, languages: "English" },
  { name: "gte-small", dimensions: 384, languages: "English" },
  { name: "jina-embeddings-v2-base-en", dimensions: 768, languages: "English" },
  {
    name: "multilingual-e5-base",
    dimensions: 768,
    languages: "100+ languages",
  },
  {
    name: "multilingual-e5-large",
    dimensions: 1024,
    languages: "100+ languages",
  },
  {
    name: "multilingual-e5-small",
    dimensions: 384,
    languages: "100+ languages",
  },
  { name: "nomic-embed-text-v1.5", dimensions: 768, languages: "English" },
  { name: "paraphrase-MiniLM-L6-v2", dimensions: 384, languages: "English" },
  {
    name: "paraphrase-multilingual-mpnet-base-v2",
    dimensions: 768,
    languages: "50+ languages",
  },
  { name: "snowflake-arctic-embed-m", dimensions: 768, languages: "English" },
];
