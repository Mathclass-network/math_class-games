// GIF search for the chat composer. The GIPHY key lives in the Vercel
// environment (see api/gifs.js), so the browser only ever calls this site.
import { CHAT_IMAGE_MAX_BYTES } from "./chatImages";

export interface ChatGifRendition {
  url: string;
  /** The GIPHY link this site proxies; tried when the proxy is unavailable. */
  directUrl?: string;
  width: number;
  height: number;
  size: number;
}

export interface ChatGif {
  id: string;
  title: string;
  width: number;
  height: number;
  previewUrl: string;
  directPreviewUrl?: string;
  candidates: ChatGifRendition[];
}

/** Loads trending GIFs when the query is empty, search results otherwise. */
export async function searchChatGifs(query: string, signal?: AbortSignal): Promise<ChatGif[]> {
  const trimmed = query.trim().slice(0, 50);
  const response = await fetch(`/api/gifs?q=${encodeURIComponent(trimmed)}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || "GIF search is unavailable right now.");
  }
  return Array.isArray(data.gifs) ? (data.gifs as ChatGif[]) : [];
}

/**
 * Downloads the best rendition of a GIF that still fits the hub's chat photo
 * limit. The server hands back this site's own media URL, so a network that
 * blocks GIPHY still sends the picture; the direct link is the fallback.
 */
export async function downloadChatGif(gif: ChatGif): Promise<Blob> {
  let unreachable = false;
  for (const candidate of gif.candidates || []) {
    for (const url of [candidate.url, candidate.directUrl]) {
      if (!url) continue;
      try {
        const response = await fetch(url, { mode: "cors" });
        if (!response.ok) {
          unreachable = true;
          continue;
        }
        const blob = await response.blob();
        if (!blob.type.startsWith("image/")) continue;
        if (blob.size > CHAT_IMAGE_MAX_BYTES) continue;
        return blob;
      } catch {
        unreachable = true;
      }
    }
  }
  throw new Error(
    unreachable
      ? "That GIF could not be downloaded."
      : "That GIF is too large to send — try another one."
  );
}
