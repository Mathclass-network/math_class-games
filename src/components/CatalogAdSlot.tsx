import * as React from "react";

// The 160x300 sponsor banner runs its code in index.html, so the network fills
// it while the page loads. This slot then moves the filled banner into the
// catalog grid, where it scrolls with the games like one more card instead of
// staying fixed at the bottom left of the screen.
const BANNER_SELECTOR = ".social-ad-bar";

export function CatalogAdSlot() {
  const hostRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const host = hostRef.current;
    const banner = document.querySelector<HTMLElement>(BANNER_SELECTOR);
    if (!host || !banner || banner.parentElement === host) return;
    banner.classList.remove("social-ad-banner-parked");
    host.appendChild(banner);

    // Leaving the grid takes the banner out of the page with it, so it goes
    // back to a hidden place on <body> and the next slot can take it again.
    return () => {
      if (banner.parentElement !== host) return;
      banner.classList.add("social-ad-banner-parked");
      document.body.appendChild(banner);
    };
  }, []);

  // An empty slot takes no room, so a blocked or unfilled banner leaves the
  // grid as it was.
  return <div ref={hostRef} className="catalog-ad-slot" aria-label="Sponsored" />;
}
