import * as React from "react";
import { createPortal } from "react-dom";
import { BadgeCheck, Check, CreditCard, Hourglass, Sparkles, X } from "lucide-react";
import {
  AD_FREE_HOUR_MS,
  formatAdFreeLeft,
  remainingAdFreeMs,
  startAdFreeHour,
  useAdFreeActive,
} from "@/lib/adFree";
import { SPONSOR_OFFER_URL } from "@/lib/sponsorAd";
import { useDialogFocus } from "@/lib/dialogFocus";
import { BidvertiserAd } from "./BidvertiserAd";

// The header's ad-free offer. Two clicks on a sponsored ad buy one hour with
// no ads, no launch popup and no resume popup. The $1 plan is drawn but off
// until card payments exist.
const ADS_NEEDED = 2;

function AdSlot({
  index,
  clicked,
  onAdClick,
}: {
  index: number;
  clicked: boolean;
  onAdClick: () => void;
}) {
  const slotRef = React.useRef<HTMLDivElement>(null);
  const [showFallback, setShowFallback] = React.useState(false);

  // Give the network time to fill the slot. Only an empty slot offers the
  // sponsor link, so a real ad is the normal way to earn the hour.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      // The widget can draw next to its host element, so look at the whole
      // card. The sponsor link below is the only anchor that does not count.
      const filled = !!slotRef.current?.querySelector(
        "a[href]:not([href*='asiafilm.org']), img, iframe, ins, object, embed"
      );
      if (!filled) setShowFallback(true);
      // The widget gets 8 s for its direct attempt and 7 s behind the proxy
      // before this counts as an empty slot.
    }, 16000);
    return () => window.clearTimeout(timer);
  }, []);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (!target?.closest("a, img, iframe, ins, object, embed")) return;
    onAdClick();
  };

  return (
    <div
      ref={slotRef}
      onClick={handleClick}
      className={`relative flex min-h-[9.5rem] flex-col overflow-hidden rounded-xl border p-2.5 transition-colors ${
        clicked
          ? "border-emerald-400/40 bg-emerald-400/[0.07]"
          : "border-white/[0.08] bg-black/30 hover:border-white/[0.16]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Ad {index + 1}
        </span>
        {clicked ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            <Check aria-hidden="true" className="h-3 w-3" />
            Clicked
          </span>
        ) : (
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
            Click the ad
          </span>
        )}
      </div>
      <div className="flex min-h-[5rem] flex-1 items-center justify-center px-1 py-2">
        <BidvertiserAd
          slot={`ad-free-${index + 1}`}
          showClose={false}
          feedMax={1}
          feedIndex={index}
          imageWidth={160}
          className="flex flex-wrap items-center justify-center gap-2 [&_img]:!h-auto [&_img]:!max-w-full"
        />
      </div>
      {showFallback && (
        <a
          href={SPONSOR_OFFER_URL}
          target="_blank"
          rel="noopener sponsored noreferrer"
          className="mt-auto rounded-lg border border-dashed border-white/[0.12] px-2 py-1 text-center text-[10px] leading-snug text-zinc-500 transition-colors hover:border-white/20 hover:text-zinc-300"
        >
          No ad? Open a sponsor offer
        </a>
      )}
    </div>
  );
}

export function AdFreeButton() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [clickedSlots, setClickedSlots] = React.useState<number[]>([]);
  const clickedCount = clickedSlots.length;
  const [, setNow] = React.useState(Date.now);
  const active = useAdFreeActive();
  const panelRef = React.useRef<HTMLDivElement>(null);

  useDialogFocus({ active: isOpen, onClose: () => setIsOpen(false), panelRef });

  // The countdown on the success card ticks while the popup is open.
  React.useEffect(() => {
    if (!isOpen || !active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, active]);

  React.useEffect(() => {
    if (clickedCount < ADS_NEEDED) return;
    startAdFreeHour();
  }, [clickedCount]);

  // If the hour ends while this popup is open, the two clicked slots must come
  // back so a new hour can be earned without closing the popup.
  React.useEffect(() => {
    if (isOpen && !active && clickedSlots.length >= ADS_NEEDED) setClickedSlots([]);
  }, [isOpen, active, clickedSlots.length]);

  const open = () => {
    setClickedSlots([]);
    setNow(Date.now());
    setIsOpen(true);
  };

  const close = () => setIsOpen(false);

  const leftMs = remainingAdFreeMs();
  const adFree = active;

  return (
    <>
      <button
        type="button"
        onClick={open}
        title={active ? "You are ad free" : "Go ad free for one hour"}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors active:scale-[0.98] sm:h-9 sm:px-3 sm:text-xs ${
          active
            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"
            : "border-amber-400/30 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20"
        }`}
      >
        {active ? (
          <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
        ) : (
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        <span className="hidden sm:inline">
          {active ? `Ad-free ${formatAdFreeLeft(leftMs)}` : "Go ad free"}
        </span>
        <span className="sr-only sm:hidden">
          {active ? "Ad free, open details" : "Go ad free"}
        </span>
      </button>

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[96] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/75 p-3 pt-16 animate-enter sm:items-center sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ad-free-title"
              tabIndex={-1}
              className="relative w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#1c1c1c] p-4 text-zinc-100 shadow-[0_32px_64px_-32px_rgba(0,0,0,0.9)] outline-none animate-enter sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                  <Sparkles aria-hidden="true" className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 id="ad-free-title" className="text-base font-semibold">
                    Go ad free
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    Get 1 hour with no ads and no popups. Pick one option.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>

              {adFree ? (
                <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                    <BadgeCheck aria-hidden="true" className="h-4 w-4" />
                    You are ad free
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    {formatAdFreeLeft(leftMs)} left. No sponsored link and no resume popup while
                    the hour runs.
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      aria-hidden="true"
                      className="h-full rounded-full bg-emerald-400 transition-[width] duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, (leftMs / AD_FREE_HOUR_MS) * 100))}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    className="mt-4 w-full cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 active:scale-[0.98]"
                  >
                    Back to the games
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-100">Watch 2 ads</h3>
                      <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        1 hour free
                      </span>
                      <span className="ml-auto font-mono text-[11px] tabular-nums text-zinc-400">
                        {clickedCount} of {ADS_NEEDED}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                      Click two sponsored ads below. The hour starts when the second one opens.
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {Array.from({ length: ADS_NEEDED }, (_, index) => (
                        <AdSlot
                          key={index}
                          index={index}
                          clicked={clickedSlots.includes(index)}
                          onAdClick={() =>
                            setClickedSlots((slots) =>
                              slots.includes(index) || slots.length >= ADS_NEEDED
                                ? slots
                                : [...slots, index]
                            )
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3 opacity-60">
                    <div className="flex flex-wrap items-center gap-2">
                      <CreditCard aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400" />
                      <h3 className="text-sm font-semibold text-zinc-300">Pay $1</h3>
                      <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                        <Hourglass aria-hidden="true" className="h-3 w-3" />
                        Coming soon
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                      Pay $1 for one hour of ad-free play. Card payments are not open yet.
                    </p>
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="mt-3 w-full cursor-not-allowed rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-sm font-semibold text-zinc-500"
                    >
                      Pay $1
                    </button>
                  </div>
                </>
              )}

              <p className="mt-3 text-center text-[10px] leading-relaxed text-zinc-500">
                The hour is saved in this browser. Ads and the resume popup stay off until it ends.
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
