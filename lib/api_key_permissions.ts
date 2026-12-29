import permissions from "@/contexts/react_context/initial_state";
import { Searches } from "@/contexts/react_context/check_box_context";
import { ServerCapabilities } from "@/typesense/server_capabilities";

const permission = (value: string, description: string) => ({
  value,
  label: value,
  description,
  enabledBySelf: false,
  enabledByTitle: false,
});

const setPermissions = (
  resource: "synonym_sets" | "curation_sets",
  label: string,
  item: string,
): Searches => ({
  value: resource,
  label: `${label}s`,
  parentDescription: `Allows all ${label.toLowerCase()} operations.`,
  // `synonym_sets:*` doesn't cover `synonym_sets/items`, so list each action.
  allowsAllOperations: false,
  selected: false,
  children: [
    permission(`${resource}:list`, `Allows all ${resource} to be fetched.`),
    permission(`${resource}:get`, "Allows a single set to be retrieved."),
    permission(`${resource}:upsert`, "Allows creating and replacing sets."),
    permission(`${resource}:delete`, "Allows the deletion of sets."),
    permission(`${resource}/items:get`, `Allows a ${item} to be retrieved.`),
    permission(
      `${resource}/items:upsert`,
      `Allows adding and editing a ${item} in a set.`,
    ),
    permission(`${resource}/items:delete`, `Allows removing a ${item}.`),
  ],
});

/** The permissions that mean something on the connected server version. */
export const getApiKeyPermissions = ({
  isV30Plus,
  isV31Plus,
}: ServerCapabilities): Searches[] =>
  permissions.flatMap((group): Searches[] => {
    if (group.value === "synonyms" && isV30Plus) {
      return [setPermissions("synonym_sets", "Synonym Set", "synonym")];
    }
    if (group.value === "overrides" && isV30Plus) {
      return [setPermissions("curation_sets", "Curation Set", "curation")];
    }
    if (group.value === "analytics/events" && isV30Plus) {
      return [
        {
          ...group,
          children: [
            ...group.children,
            permission(
              "analytics/events:list",
              "Allows reading logged analytics events.",
            ),
            permission(
              "analytics/status:list",
              "Allows reading how many events wait to be saved.",
            ),
            permission(
              "analytics/flush:create",
              "Allows saving waiting events right away.",
            ),
          ],
        },
      ];
    }
    if (group.value === "operations") {
      // v31 renamed this action. The old name is rejected there.
      const action = `operations/schema_changes:${isV31Plus ? "get" : "list"}`;
      return [
        {
          ...group,
          children: group.children.map((child) =>
            child.value.startsWith("operations/schema_changes:")
              ? { ...child, value: action, label: action }
              : child,
          ),
        },
      ];
    }
    return [group];
  });
