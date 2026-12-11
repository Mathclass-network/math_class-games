import * as React from "react";

// The network's native banner (300x250 or wider), shown as one card inside the
// game catalog. It is built like a game card: the same rounded frame, the same
// art area and the same name bar, so it reads as part of the shelf instead of a
// box glued on top of the games.
//
// The network's own code needs a container with a fixed id in the page, so the
// card renders that container and loads the script once per page. The script
// writes the banner into the container.
const NATIVE_KEY = "c024b637b5d846bb70584c37eac7bb0a";
const NATIVE_SRC = `https://bauval.org/21/${NATIVE_KEY}`;
// How long the network gets to fill the card before an empty one goes away.
const FILL_WAIT_MS = 10_000;

function nativeFilled(container: HTMLDivElement | null): boolean {
  if (!container) return false;
  return Boolean(container.querySelector("iframe, img, ins, a, svg, video, canvas"));
}

/** True once the script for this key is in the page. */
function hasNativeScript(): boolean {
  return Boolean(document.querySelector(`script[data-native-ad="${NATIVE_KEY}"]`));
}

export function NativeAdCard({ className = "" }: { className?: string }) {
  const slotRef = React.useRef<HTMLDivElement>(null);
  // null: still waiting for the network. false: it stayed empty, so no card.
  const [filled, setFilled] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    if (!hasNativeScript()) {
      const script = document.createElement("script");
      script.async = true;
      script.src = NATIVE_SRC;
      script.setAttribute("fetchpriority", "high");
      script.setAttribute("data-cfasync", "false");
      script.setAttribute("data-native-ad", NATIVE_KEY);
      document.body.appendChild(script);
    }

    // An ad blocker or an unfilled slot leaves the container empty. The card
    // then goes away, so no blank box sits in the grid.
    const timer = window.setTimeout(() => {
      setFilled(nativeFilled(slotRef.current));
    }, FILL_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (filled === false) return null;

  return (
    <article
      aria-label="Sponsored"
      className={`game-card native-ad-card group relative flex w-full flex-col overflow-hidden rounded-[12px] border border-white/[0.07] bg-[#1d1d1d] transition-transform duration-150 ease-out ${className}`}
    >
      <div className="relative w-full overflow-hidden">
        <div
          ref={slotRef}
          id={`container-${NATIVE_KEY}`}
          className="native-ad-card__slot flex w-full items-center justify-center"
        />
      </div>

      <div className="flex min-w-0 items-center gap-2 px-3 py-2">
        <h4 className="min-w-0 flex-1 truncate text-[14px] font-semibold leading-5 text-zinc-100">
          Sponsored
        </h4>
        <span className="shrink-0 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
          Ad
        </span>
      </div>
    </article>
  );
}
