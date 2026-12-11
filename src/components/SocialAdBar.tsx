import * as React from "react";
import { useAdFreeActive } from "@/lib/adFree";

// The 160x300 sponsor banner lives in index.html, so its code runs while the
// page loads and the network can fill it; CatalogAdSlot then moves it into the
// catalog grid. This marks <html> while a free ad free hour runs, and the CSS
// in index.html hides the banner then. A game on screen already adds
// game-running to <html> for the same reason.
export function SocialAdBar() {
  const adFree = useAdFreeActive();

  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("ad-free-hour", adFree);
    return () => root.classList.remove("ad-free-hour");
  }, [adFree]);

  return null;
}
