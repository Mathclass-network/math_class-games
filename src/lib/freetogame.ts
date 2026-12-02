// FreeToGame's launch links leave this site for the publisher, and that host is
// blocked on filtered networks. Every card is routed through this site's own
// proxy instead, which also means it opens in the hub's launcher.
const FREETOGAME_OPEN_URL = /^https?:\/\/(?:www\.)?freetogame\.com\/open\/([a-z0-9-]+)\/?$/i;

export const FREETOGAME_PROXY_PREFIX = "/api/media/ftg?slug=";

/** The launch URL to use for a FreeToGame game, or the original for anything else. */
export function proxiedFreetogameUrl(url: string): string {
  const match = FREETOGAME_OPEN_URL.exec((url || "").trim());
  return match ? `${FREETOGAME_PROXY_PREFIX}${match[1].toLowerCase()}` : url;
}

/** True while a game is served through the sandboxed FreeToGame proxy. */
export function isProxiedFreetogameUrl(url: string): boolean {
  return typeof url === "string" && url.startsWith(FREETOGAME_PROXY_PREFIX);
}
