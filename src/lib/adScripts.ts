// The sponsor ad codes. Each code is a script tag: the browser runs it and the
// network opens its own popunder. Only two places on this site run a code: the
// in-game resume popup and every second game click. Nothing else opens an ad.
export interface AdCode {
  src: string;
  host: string;
}

// Runs when the visitor presses "Resume to game" in the in-game popup.
export const AD_CODE_RESUME: AdCode = {
  src: "https://abscloud.org/1/5e20f782466f1f014326afca39c2bb8c",
  host: "abscloud.org",
};

// Runs on every second game click that opens the game frame.
export const AD_CODE_GAME_CLICK: AdCode = {
  src: "https://bauval.org/14/95ce4385853182000bb3e6e0e37d17e6",
  host: "bauval.org",
};

// The 160x300 sponsor banner is not here: its code sits in index.html, so it
// runs while the page loads. src/components/SocialAdBar.tsx only marks <html>
// while a free ad free hour runs, and the CSS in index.html hides the banner.

// Each code stays in the page once. A later click swaps the old tag for a
// fresh one, so the network runs the code again and shows another ad.
const mounted = new Map<string, HTMLScriptElement>();

/** Runs one ad code. Call it straight from a click handler. */
export function showAdCode(code: AdCode): void {
  if (typeof document === "undefined") return;
  mounted.get(code.src)?.remove();
  const script = document.createElement("script");
  script.async = true;
  script.setAttribute("data-cfasync", "false");
  script.src = code.src;
  script.dataset.adCode = code.src;
  script.onerror = () => {
    script.remove();
    if (mounted.get(code.src) === script) mounted.delete(code.src);
  };
  document.body.appendChild(script);
  mounted.set(code.src, script);
}
