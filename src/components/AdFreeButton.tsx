import * as React from "react";
import { createPortal } from "react-dom";
import { BadgeCheck, Check, CreditCard, Hourglass, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AD_FREE_HOUR_MS,
  endAdFreeHour,
  formatAdFreeLeft,
  remainingAdFreeMs,
  startAdFreeHour,
  useAdFreeActive,
} from "@/lib/adFree";
import { SPONSOR_OFFER_URL } from "@/lib/sponsorAd";
import { useDialogFocus } from "@/lib/dialogFocus";

// The header's ad-free offer. Two clicks on the same sponsor offer buy one hour
// with no sponsored link and no resume popup. A 5 second wait between the two
// clicks stops a double tap from claiming the hour.
const ADS_NEEDED = 2;
const CLICK_COOLDOWN_MS = 5_000;

function SponsorOfferCard({
  index,
  clicked,
  cooldownLeft,
  onOpen,
}: {
  index: number;
  clicked: boolean;
  cooldownLeft: number;
  onOpen: () => void;
}) {
  const blocked = clicked || cooldownLeft > 0;
  const status = clicked ? "Opened" : cooldownLeft > 0 ? `Wait ${cooldownLeft}s` : "";
  const label = clicked
    ? `Sponsor offer ${index + 1} opened on asianfilm.org`
    : cooldownLeft > 0
      ? `Sponsor offer ${index + 1} is locked for ${cooldownLeft} more seconds`
      : `Open sponsor offer ${index + 1} on asianfilm.org in a new tab`;

  return (
    <a
      href={SPONSOR_OFFER_URL}
      target="_blank"
      rel="noopener sponsored noreferrer"
      aria-disabled={blocked || undefined}
      aria-label={label}
      tabIndex={blocked ? -1 : 0}
      onClick={(event) => {
        if (blocked) {
          event.preventDefault();
          return;
        }
        onOpen();
      }}
      className={`flex min-h-[7.5rem] flex-col rounded-xl border p-3 transition-colors ${
        blocked
          ? "cursor-not-allowed border-white/[0.06] bg-white/[0.015]"
          : "cursor-pointer border-white/[0.1] bg-white/[0.03] hover:border-white/[0.18] hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      }`}
    >
      <span className="flex h-4 items-center justify-between gap-2">
        <span className="text-[11px] text-zinc-500">Ad {index + 1}</span>
        <span
          className={`text-[11px] tabular-nums ${
            cooldownLeft > 0 ? "text-amber-300" : "text-zinc-500"
          }`}
        >
          {status}
        </span>
      </span>
      <span
        className={`mt-3 block text-sm font-medium ${
          blocked ? "text-zinc-400" : "text-zinc-100"
        }`}
      >
        asianfilm.org
      </span>
      <span className="mt-0.5 block text-[11px] text-zinc-500">Sponsor offer</span>
      <span className="mt-auto block pt-3 text-[11px] text-zinc-500">
        {clicked ? "Opened in a new tab" : "Opens in a new tab"}
      </span>
    </a>
  );
}

export function AdFreeButton() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [clickedSlots, setClickedSlots] = React.useState<number[]>([]);
  const [cooldownUntil, setCooldownUntil] = React.useState(0);
  const [now, setNow] = React.useState(Date.now);
  const clickedCount = clickedSlots.length;
  const cooldownLeft = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const active = useAdFreeActive();
  const panelRef = React.useRef<HTMLDivElement>(null);

  useDialogFocus({ active: isOpen, onClose: () => setIsOpen(false), panelRef });

  // One ticker runs the 5 second wait and the reward countdown.
  React.useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  React.useEffect(() => {
    if (clickedCount < ADS_NEEDED) return;
    startAdFreeHour();
  }, [clickedCount]);

  // If the hour ends while this popup is open, the two clicked slots must come
  // back so a new hour can be earned without closing the popup.
  React.useEffect(() => {
    if (isOpen && !active && clickedSlots.length >= ADS_NEEDED) {
      setClickedSlots([]);
      setCooldownUntil(0);
    }
  }, [isOpen, active, clickedSlots.length]);

  const open = () => {
    setClickedSlots([]);
    setCooldownUntil(0);
    setNow(Date.now());
    setIsOpen(true);
  };

  const close = () => setIsOpen(false);

  const openOffer = (index: number) => {
    if (clickedSlots.includes(index) || Date.now() < cooldownUntil) return;
    setClickedSlots((slots) => (slots.includes(index) ? slots : [...slots, index]));
    setCooldownUntil(Date.now() + CLICK_COOLDOWN_MS);
    setNow(Date.now());
  };

  // Read the reward with the ticker's clock so the header countdown moves.
  const leftMs = remainingAdFreeMs(now);

  return (
    <>
      {/* Primary, medium, with a leading check, like the reference button. */}
      <Button
        variant="primary"
        size="sm"
        onClick={open}
        title={
          active ? `Ad free for ${formatAdFreeLeft(leftMs)} more` : "Go ad free for one hour"
        }
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="h-8 shrink-0 gap-1.5 px-2.5 text-[11px] sm:h-9 sm:px-3"
      >
        <Check aria-hidden="true" data-icon className="h-3.5 w-3.5 shrink-0" />
        <span>{active ? "Ad-free" : "Go ad free"}</span>
        {active && (
          <span className="font-mono tabular-nums opacity-80">
            {formatAdFreeLeft(leftMs)}
          </span>
        )}
      </Button>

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
                    Get 1 hour without the sponsored link or the resume popup.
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

              {active ? (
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
                  <button
                    type="button"
                    onClick={() => {
                      endAdFreeHour();
                      setClickedSlots([]);
                      setCooldownUntil(0);
                      setNow(Date.now());
                    }}
                    className="mt-2 w-full cursor-pointer rounded-full border border-white/[0.12] px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-white/25 hover:bg-white/[0.05] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                  >
                    End ad free session
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-medium text-zinc-100">Open 2 sponsor offers</h3>
                      <span className="ml-auto font-mono text-[11px] tabular-nums text-zinc-500">
                        {clickedCount} of {ADS_NEEDED}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                      Both open asianfilm.org in a new tab. Wait 5 seconds between clicks.
                    </p>
                    <p role="status" aria-live="polite" className="sr-only">
                      {clickedCount === 1 && cooldownLeft === 0
                        ? "The second sponsor offer is ready to open."
                        : ""}
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {Array.from({ length: ADS_NEEDED }, (_, index) => (
                        <SponsorOfferCard
                          key={index}
                          index={index}
                          clicked={clickedSlots.includes(index)}
                          cooldownLeft={cooldownLeft}
                          onOpen={() => openOffer(index)}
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
                The hour is saved in this browser. The sponsored link and the resume popup stay
                off until it ends.
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
