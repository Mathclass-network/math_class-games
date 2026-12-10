// The sponsor ad codes. Each code is a script tag: the browser runs it and the
// network opens its own ad. An ad slot loads the code inside its click
// handler, so the browser lets the network open the ad in a new tab. No link
// is opened by this page.
export interface AdCode {
  src: string;
  host: string;
}

// This code runs on the in-game resume popup, on every second game launch, and
// in the first card of the Go ad free popup.
export const AD_CODE_ONE: AdCode = {
  src: "https://abscloud.org/1/5e20f782466f1f014326afca39c2bb8c",
  host: "abscloud.org",
};

// This code fills the second card of the Go ad free popup.
export const AD_CODE_TWO: AdCode = {
  src: "https://bauval.org/14/95ce4385853182000bb3e6e0e37d17e6",
  host: "bauval.org",
};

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
