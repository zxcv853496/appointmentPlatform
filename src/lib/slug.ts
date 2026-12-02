/** HTML pattern for a booking URL slug; the DB check in providers.slug is the source of truth. */
export const SLUG_PATTERN = "[a-z0-9][a-z0-9\\-]{1,30}[a-z0-9]";

// No 0/o, 1/l/i: easy to read aloud and type from an IG bio.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * Random default booking URL such as "studio-7f3k2a". Used instead of anything
 * derived from the login email, so the public link never reveals the account.
 */
export function randomSlug(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return `studio-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}

const UNIQUE_VIOLATION = "23505";

/**
 * Saves with the given slug, or with a fresh random one when it's empty.
 * A random slug that happens to be taken is retried; a slug the user typed is not.
 */
export async function withSlug<E extends { code?: string } | null>(
  input: string,
  save: (slug: string) => PromiseLike<{ error: E }>,
  attempts = 3,
): Promise<{ error: E }> {
  if (input) return save(input);
  let result = await save(randomSlug());
  for (let i = 1; i < attempts && result.error?.code === UNIQUE_VIOLATION; i++) {
    result = await save(randomSlug());
  }
  return result;
}
