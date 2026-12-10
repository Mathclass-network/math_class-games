import * as React from "react";
import { AD_BAR_HTML } from "@/lib/adScripts";
import { useAdFreeActive } from "@/lib/adFree";

// The sponsor banner: a 160x300 frame that the network fills. The ad code runs
// inside the frame, so the network's own document.write cannot touch this page
// and the code still runs as soon as the page loads. The Go ad free hour takes
// the banner away. It keeps off the screen while a game runs, and on narrow
// views (see index.html).
export function SocialAdBar() {
  const adFree = useAdFreeActive();
  if (adFree) return null;

  return (
    <aside className="social-ad-bar" aria-label="Sponsored">
      <iframe
        title="Sponsored"
        width={160}
        height={300}
        scrolling="no"
        srcDoc={AD_BAR_HTML}
        style={{ display: "block", border: 0, background: "#1d1d1d" }}
      />
    </aside>
  );
}
