const SECRETS = [
  "api_key",
  "access_token",
  "refresh_token",
  "client_secret",
] as const;

/**
 * Typesense returns secrets masked, like "sk-7K****". Sending that back would
 * replace the real secret with the mask, while leaving it out keeps the secret.
 */
export const omitUnchangedSecrets = <T extends object>(
  payload: T,
  original: object,
): T => {
  const before = original as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(payload).filter(
      ([key, value]) =>
        !(SECRETS as readonly string[]).includes(key) || value !== before[key],
    ),
  ) as T;
};
