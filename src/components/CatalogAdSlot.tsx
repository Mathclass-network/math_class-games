import * as React from "react";
import { X } from "lucide-react";

// The 160x300 sponsor banner, shown as a small popup at the bottom left of the
// screen. It pops up now and then, stays for a while, then slides away on its
// own. The close button hides it until its next turn. It is not part of the
// game catalog, so it never takes room from the games.
//
// The banner runs in its own frame, so the network's code writes its ad where
// it is shown and the ad loads in place.
const BANNER_KEY = "51bb30230436c0258a9d66322ff6aeef";
const BANNER_WIDTH = 160;
const BANNER_HEIGHT = 300;

const BANNER_DOC = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
<meta name="color-scheme" content="dark"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;color-scheme:dark}</style></head><body>
<script>atOptions={'key':'${BANNER_KEY}','format':'iframe','height':${BANNER_HEIGHT},'width':${BANNER_WIDTH},'params':{}};</script>
<script data-cfasync="false" src="https://bauval.org/22/${BANNER_KEY}"></script>
</body></html>`;

// First popup comes a little after the page opens.
const FIRST_SHOW_MS = 8_000;
// How long each popup stays before it slides away by itself.
const SHOW_FOR_MS = 25_000;
// Gap between one popup going away (or being closed) and the next one.
const HIDE_FOR_MS = 75_000;
// How long the network gets to fill the frame before an empty popup goes away.
const FILL_WAIT_MS = 10_000;
// Length of the slide in and out.
const SLIDE_MS = 250;

/** True once the network has put its ad (a frame or an image) in our frame. */
function bannerFilled(frame: HTMLIFrameElement | null): boolean {
  try {
    const doc = frame?.contentDocument;
    return Boolean(doc?.querySelector("iframe, img, a, ins, div"));
  } catch {
    // A frame we cannot read has navigated to the ad itself, so it is filled.
    return true;
  }
}

export function CatalogAdSlot() {
  const frameRef = React.useRef<HTMLIFrameElement>(null);
  // mounted: the popup is in the page (a fresh ad loads each time).
  // shown: it has slid into view.
  const [mounted, setMounted] = React.useState(false);
  const [shown, setShown] = React.useState(false);
  const timers = React.useRef<number[]>([]);

  const later = React.useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const show = React.useCallback(() => {
    clearTimers();
    setMounted(true);
    // Let it render off screen first so it slides in.
    later(() => setShown(true), 30);
  }, [clearTimers, later]);

  const hide = React.useCallback(() => {
    clearTimers();
    setShown(false);
    later(() => setMounted(false), SLIDE_MS);
    later(show, HIDE_FOR_MS);
  }, [clearTimers, later, show]);

  // Start the cycle.
  React.useEffect(() => {
    later(show, FIRST_SHOW_MS);
    return clearTimers;
  }, [later, show, clearTimers]);

  // Each time it pops up: go away after a while, or sooner if the ad is empty
  // (an ad blocker or an unfilled slot), so no blank box sits on screen.
  React.useEffect(() => {
    if (!mounted) return;
    const fill = window.setTimeout(() => {
      if (!bannerFilled(frameRef.current)) hide();
    }, FILL_WAIT_MS);
    const away = window.setTimeout(hide, SHOW_FOR_MS);
    return () => {
      window.clearTimeout(fill);
      window.clearTimeout(away);
    };
  }, [mounted, hide]);

  if (!mounted) return null;

  return (
    <aside
      aria-label="Sponsored"
      className="sponsor-popup"
      data-shown={shown || undefined}
    >
      <div className="sponsor-popup__bar">
        <span>Sponsored</span>
        <button type="button" onClick={hide} aria-label="Close ad" className="sponsor-popup__close">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <iframe
        ref={frameRef}
        title="Sponsored"
        srcDoc={BANNER_DOC}
        width={BANNER_WIDTH}
        height={BANNER_HEIGHT}
        scrolling="no"
        loading="eager"
        referrerPolicy="no-referrer-when-downgrade"
        style={{ border: 0, display: "block", background: "transparent", colorScheme: "dark" }}
      />
    </aside>
  );
}
