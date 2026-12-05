// The chat emoji picker's data. The browser asks for this site's static
// /emojis.json, built from the free gemoji list by scripts/build-emojis.mjs, so
// a network that blocks GitHub still gets emojis to search.

export interface ChatEmoji {
  emoji: string;
  name: string;
  category: string;
  keywords: string;
}

let cache: ChatEmoji[] | null = null;
let pending: Promise<ChatEmoji[]> | null = null;

/** Loads the emoji list once per visit and reuses it for every later open. */
export function loadChatEmojis(): Promise<ChatEmoji[]> {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = fetch("/emojis.json", { headers: { Accept: "application/json" } })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.ok || !Array.isArray(data.emojis)) {
          throw new Error(data?.error || "The emoji list is unavailable right now.");
        }
        cache = (data.emojis as ChatEmoji[]).filter(
          (item) => item && typeof item.emoji === "string" && item.emoji
        );
        return cache;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** Filters on the name, category and aliases/tags the API supplies. */
export function searchChatEmojis(emojis: ChatEmoji[], query: string): ChatEmoji[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return emojis;
  const terms = trimmed.split(/\s+/);
  return emojis.filter((item) => {
    const haystack = `${item.name} ${item.category} ${item.keywords}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
