import * as React from "react";

// The 160x300 sponsor banner. It sits in a rail on the right side of the game
// catalog and stays in view while the games scroll.
//
// The banner runs in its own frame. The network's code writes its ad frame
// where its script runs, and moving that ad frame to another place in the page
// reloads it empty, which left a blank gap in the catalog. A frame of our own
// runs the code in place, so the ad loads where it is shown.
const BANNER_KEY = "51bb30230436c0258a9d66322ff6aeef";
const BANNER_WIDTH = 160;
const BANNER_HEIGHT = 300;

const BANNER_DOC = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
<meta name="color-scheme" content="dark"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;color-scheme:dark}</style></head><body>
<script>atOptions={'key':'${BANNER_KEY}','format':'iframe','height':${BANNER_HEIGHT},'width':${BANNER_WIDTH},'params':{}};</script>
<script data-cfasync="false" src="https://bauval.org/22/${BANNER_KEY}"></script>
</body></html>`;

// How long the network gets to fill the frame before an empty rail folds away.
const FILL_WAIT_MS = 10000;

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
  const [empty, setEmpty] = React.useState(false);

  // An ad blocker or an unfilled slot leaves the frame blank, so the rail
  // folds away and the games get the room back instead of showing a gap.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!bannerFilled(frameRef.current)) setEmpty(true);
    }, FILL_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (empty) return null;

  return (
    <aside aria-label="Sponsored" className="catalog-ad-slot">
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
