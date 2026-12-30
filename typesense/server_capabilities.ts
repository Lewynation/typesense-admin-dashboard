/**
 * What the connected Typesense server supports.
 *
 * v30 moved synonyms and overrides out of collections into shared sets, and
 * changed the analytics rule format. The old endpoints no longer exist there,
 * so every screen that touches them picks its API from this object.
 */
export interface ServerCapabilities {
  /** Version reported by the server, or null when the key can't read /debug. */
  version: string | null;
  isV30Plus: boolean;
  isV31Plus: boolean;
}

export const LEGACY_CAPABILITIES: ServerCapabilities = {
  version: null,
  isV30Plus: false,
  isV31Plus: false,
};

/** Handles "29.0", "30.2", "31.0.rc31" and old "0.25.2" style versions. */
export const capabilitiesFromVersion = (
  version: string,
): ServerCapabilities | null => {
  const match = /^v?(\d+)\./.exec(version);
  if (!match) return null;
  const major = Number(match[1]);
  return { version, isV30Plus: major >= 30, isV31Plus: major >= 31 };
};
