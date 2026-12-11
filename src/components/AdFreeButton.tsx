import * as React from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  ExternalLink,
  FileText,
  Gift,
  Hourglass,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AD_FREE_DAILY_LIMIT,
  AD_FREE_HOUR_MS,
  adFreeFormUsed,
  adFreeHoursLeftToday,
  endAdFreeHour,
  markAdFreeFormUsed,
  onAdFreeChange,
  formatAdFreeLeft,
  remainingAdFreeMs,
  startAdFreeHour,
  useAdFreeActive,
} from "@/lib/adFree";
import { SPONSOR_OFFER_URL } from "@/lib/sponsorAd";
import { useDialogFocus } from "@/lib/dialogFocus";

// Two free ways to go ad free live in one popup: open two sponsor offers for
// one hour, or send $1 on PayPal for a permanent account. A browser may claim
// three hours a day, and the count starts again at midnight. A 5 second wait
// between the two sponsor clicks stops a double tap from claiming the hour.
// These cards open a plain link, never the popunder ad code.
const ADS_NEEDED = 2;
const CLICK_COOLDOWN_MS = 5_000;

// The paid offer. One dollar on PayPal buys permanent ad-free play plus the new
// game perks, and PayPal sends the link after the payment.
export const AD_FREE_OFFER_URL = "https://paypal.me/SawyerSchulz";

// The form offer. The form runs in this popup as an iframe. Typeform sends a
// "form-submit" message to this page when the visitor sends the form, and that
// message starts the hour. Each browser may send it once: the first send locks
// the card for good (see AD_FREE_FORM_DONE_KEY). The message carries only the form and response ids.
export const AD_FREE_FORM_URL = "https://form.typeform.com/to/wDq3NpdT";

// The 18+ offer. One click opens this sponsor page in a new tab and starts a
// free hour. The visitor must tick the 18 or older box first, because the page
// may show adult content.
export const AD_FREE_ADULT_OFFER_URL = "https://auctionr.org/4/e7181de2c2ffd1f22c0051d8ac6538c4";
const TYPEFORM_ORIGIN_SUFFIX = ".typeform.com";

const PERKS = ["Ad free forever", "New game perks"];

// One look for every offer: an icon, a title, a reward badge, then the offer.
function OfferCard({
  icon,
  title,
  reward,
  warn,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  reward: string;
  warn?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`flex h-full flex-col rounded-xl border p-3.5 ${
        warn ? "border-amber-400/25 bg-amber-400/[0.05]" : "border-white/[0.08] bg-white/[0.025]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={`flex h-4 w-4 shrink-0 items-center justify-center ${warn ? "text-amber-300" : "text-zinc-300"}`}>
          {icon}
        </span>
        <h3 className="truncate text-sm font-semibold text-zinc-100">{title}</h3>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
          <Hourglass aria-hidden="true" className="h-3 w-3" />
          {reward}
        </span>
      </div>
      <div className="mt-2 flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

// The small print that explains why a free offer is closed right now.
function ClosedNotice({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <p
      role="status"
      className="mt-auto flex items-start gap-2 rounded-lg border border-white/[0.08] bg-black/20 p-2.5 text-[11px] leading-relaxed text-zinc-400"
    >
      <span className="mt-px shrink-0 text-zinc-500">{icon}</span>
      <span>{text}</span>
    </p>
  );
}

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
  const status = clicked ? "Opened" : cooldownLeft > 0 ? `Wait ${cooldownLeft}s` : "Ready";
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
      className={`flex flex-col rounded-lg border px-3 py-2.5 transition-colors ${
        blocked
          ? "cursor-not-allowed border-white/[0.06] bg-white/[0.015]"
          : "cursor-pointer border-white/[0.1] bg-white/[0.03] hover:border-white/[0.18] hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-zinc-300">Ad {index + 1}</span>
        <span
          className={`text-[10px] font-semibold tabular-nums ${
            cooldownLeft > 0 ? "text-amber-300" : clicked ? "text-emerald-300" : "text-zinc-500"
          }`}
        >
          {status}
        </span>
      </span>
      <span className={`mt-0.5 text-xs ${blocked ? "text-zinc-500" : "text-zinc-200"}`}>
        asianfilm.org
      </span>
    </a>
  );
}

export function AdFreeButton() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [clickedSlots, setClickedSlots] = React.useState<number[]>([]);
  const [cooldownUntil, setCooldownUntil] = React.useState(0);
  const [now, setNow] = React.useState(Date.now);
  // One form sending buys one hour; the flag stops a second message from
  // claiming a second hour from the same submission.
  const formClaimedRef = React.useRef(false);
  const clickedCount = clickedSlots.length;
  const cooldownLeft = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const active = useAdFreeActive();
  // The form pays out once per browser. Once it is sent, the card locks and
  // stays locked, even after a reload or in another tab.
  const [formUsed, setFormUsed] = React.useState(adFreeFormUsed);
  // The 18+ offer opens a sponsor page that may show adult content, so the
  // visitor ticks this box before the button works.
  const [adultConfirmed, setAdultConfirmed] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement>(null);

  useDialogFocus({ active: isOpen, onClose: () => setIsOpen(false), panelRef });

  React.useEffect(() => onAdFreeChange(() => setFormUsed(adFreeFormUsed())), []);

  // One ticker runs the 5 second wait and the header countdown, so the chip
  // moves down by itself while the hour is running.
  React.useEffect(() => {
    setNow(Date.now());
    if (!isOpen && !active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [isOpen, active]);

  React.useEffect(() => {
    if (clickedCount < ADS_NEEDED) return;
    // The claim is refused once today's three hours are used; put the slots
    // back so the popup never looks stuck.
    if (startAdFreeHour() === null) {
      setClickedSlots([]);
      setCooldownUntil(0);
    }
  }, [clickedCount]);

  // If the hour ends while this popup is open, the two clicked slots must come
  // back so a new hour can be earned without closing the popup.
  React.useEffect(() => {
    if (isOpen && !active && clickedSlots.length >= ADS_NEEDED) {
      setClickedSlots([]);
      setCooldownUntil(0);
    }
  }, [isOpen, active, clickedSlots.length]);

  // The form is an iframe on Typeform's own site, so the browser posts its
  // events here rather than calling a function. Only a message from a
  // typeform.com page counts, and only the submit event claims the hour.
  React.useEffect(() => {
    if (!isOpen || !formOpen) return;
    const onMessage = (event: MessageEvent) => {
      if (!event.origin.endsWith(TYPEFORM_ORIGIN_SUFFIX)) return;
      const data = event.data as unknown;
      const type =
        typeof data === "string"
          ? data
          : data && typeof data === "object"
            ? (data as { type?: unknown }).type
            : null;
      if (type !== "form-submit" || formClaimedRef.current) return;
      formClaimedRef.current = true;
      // A browser that already sent the form gets no second hour.
      if (adFreeFormUsed()) {
        setFormUsed(true);
        setFormOpen(false);
        return;
      }
      markAdFreeFormUsed();
      setFormUsed(true);
      const until = startAdFreeHour();
      setNow(Date.now());
      if (until === null) {
        // Another tab may have used the last hour while this form was open;
        // the offers view explains that the free hours start again at midnight.
        setFormOpen(false);
        return;
      }
      setFormOpen(false);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isOpen, formOpen]);

  const open = () => {
    setClickedSlots([]);
    setCooldownUntil(0);
    setNow(Date.now());
    setFormOpen(false);
    setFormUsed(adFreeFormUsed());
    setAdultConfirmed(false);
    formClaimedRef.current = false;
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    setFormOpen(false);
    setAdultConfirmed(false);
  };

  const openOffer = (index: number) => {
    if (clickedSlots.includes(index) || Date.now() < cooldownUntil) return;
    setClickedSlots((slots) => (slots.includes(index) ? slots : [...slots, index]));
    setCooldownUntil(Date.now() + CLICK_COOLDOWN_MS);
    setNow(Date.now());
  };

  // Read the reward with the ticker's clock so the header countdown moves.
  const leftMs = remainingAdFreeMs(now);
  // The daily allowance is read on the same beat, so the free card flips to
  // its midnight message without a reload.
  const hoursLeft = adFreeHoursLeftToday(new Date(now));
  const freeHoursUsed = hoursLeft <= 0;
  const formView = formOpen && !formUsed;

  return (
    <>
      <Button
        variant="primary"
        size="sm"
        onClick={open}
        title={
          active
            ? `Ad free for ${formatAdFreeLeft(leftMs)} more`
            : freeHoursUsed
              ? "Today's free hours are used."
              : "Go ad free, 1 hour free"
        }
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="h-8 shrink-0 gap-1.5 px-2.5 text-[11px] sm:h-9 sm:px-3"
      >
        <Check aria-hidden="true" data-icon className="h-3.5 w-3.5 shrink-0" />
        <span>{active ? "Ad-free" : "Go ad free"}</span>
        {active && (
          <span className="font-mono tabular-nums opacity-80" aria-live="off">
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
              className="relative flex max-h-[min(90vh,46rem)] w-full flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#1c1c1c] text-zinc-100 shadow-[0_32px_64px_-32px_rgba(0,0,0,0.9)] outline-none animate-enter"
              style={{ maxWidth: formView ? "40rem" : "34rem" }}
            >
              <header className="flex shrink-0 items-start gap-3 border-b border-white/[0.07] p-4 sm:p-5">
                {formView ? (
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    aria-label="Back to the ad free offers"
                    className="-ml-1 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/[0.12] hover:text-white"
                  >
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Sparkles aria-hidden="true" className="h-4 w-4" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h2 id="ad-free-title" className="text-base font-semibold leading-snug">
                    {formView ? "Fill in the form" : "Go ad free"}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    {formView
                      ? "Send the form and get 1 hour ad free."
                      : active
                        ? `${formatAdFreeLeft(leftMs)} left. No sponsored link and no resume popup while the hour runs.`
                        : `${hoursLeft} of ${AD_FREE_DAILY_LIMIT} free hours left today.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/[0.12] hover:text-white"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </header>

              {formView ? (
                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                  <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-white">
                    <iframe
                      src={AD_FREE_FORM_URL}
                      title="The form for 1 hour ad free"
                      className="h-[60vh] min-h-[24rem] w-full border-0"
                      allow="camera; microphone; autoplay; encrypted-media;"
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                  <p className="mt-2 text-center text-[10px] leading-relaxed text-zinc-500">
                    Your hour starts by itself when you send the form.
                  </p>
                </div>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                  {active ? (
                    <section className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                        <BadgeCheck aria-hidden="true" className="h-4 w-4" />
                        You are ad free
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                        The hour ends at midnight at the latest. The sponsored link and the resume
                        popup stay off until then.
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
                        onClick={() => {
                          endAdFreeHour();
                          setClickedSlots([]);
                          setCooldownUntil(0);
                          setNow(Date.now());
                        }}
                        className="mt-3 w-full cursor-pointer rounded-full border border-white/[0.12] px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-white/25 hover:bg-white/[0.05] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                      >
                        End ad free session
                      </button>
                    </section>
                  ) : (
                    <>
                      <OfferCard
                        icon={<Check aria-hidden="true" className="h-3.5 w-3.5" />}
                        title="Watch 2 ads"
                        reward="1 hour"
                      >
                        <p className="text-[11px] leading-relaxed text-zinc-400">
                          Each one opens asianfilm.org in a new tab. Wait 5 seconds between the two
                          clicks.
                        </p>
                        {freeHoursUsed ? (
                          <ClosedNotice
                            icon={<Hourglass aria-hidden="true" className="h-3.5 w-3.5" />}
                            text={`All ${AD_FREE_DAILY_LIMIT} free hours are used today. They start again at midnight.`}
                          />
                        ) : (
                          <>
                            <p role="status" aria-live="polite" className="sr-only">
                              {clickedCount === 1 && cooldownLeft === 0
                                ? "The second ad is ready to open."
                                : ""}
                            </p>
                            <div className="mt-2.5 grid grid-cols-2 gap-2">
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
                          </>
                        )}
                      </OfferCard>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <OfferCard
                          icon={<FileText aria-hidden="true" className="h-3.5 w-3.5" />}
                          title="Short form"
                          reward="1 hour"
                        >
                          <p className="text-[11px] leading-relaxed text-zinc-400">
                            Send the form once. It opens here and starts the hour by itself.
                          </p>
                          {formUsed ? (
                            <ClosedNotice
                              icon={<Lock aria-hidden="true" className="h-3.5 w-3.5" />}
                              text="You already sent this form, so you can't fill it out anymore."
                            />
                          ) : freeHoursUsed ? (
                            <ClosedNotice
                              icon={<Hourglass aria-hidden="true" className="h-3.5 w-3.5" />}
                              text="Today's free hours are used. The form works again at midnight."
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                formClaimedRef.current = false;
                                setFormOpen(true);
                              }}
                              className="mt-auto flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.12] px-3 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                            >
                              <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                              Open the form
                            </button>
                          )}
                        </OfferCard>

                        <OfferCard
                          icon={<AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />}
                          title="18+ page"
                          reward="1 hour"
                          warn
                        >
                          <p className="text-[11px] leading-relaxed text-zinc-300">
                            One click on this sponsor page gives 1 hour ad free. It may show adult
                            content, so open it only if you are 18 or older.
                          </p>
                          {freeHoursUsed ? (
                            <ClosedNotice
                              icon={<Hourglass aria-hidden="true" className="h-3.5 w-3.5" />}
                              text="Today's free hours are used. This offer works again at midnight."
                            />
                          ) : (
                            <>
                              <label className="mt-2 flex cursor-pointer items-start gap-2 text-[11px] leading-relaxed text-zinc-200">
                                <input
                                  type="checkbox"
                                  checked={adultConfirmed}
                                  onChange={(event) => setAdultConfirmed(event.target.checked)}
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-amber-400"
                                />
                                <span>I am 18 or older. I want to open this page.</span>
                              </label>
                              <a
                                href={AD_FREE_ADULT_OFFER_URL}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                aria-disabled={!adultConfirmed || undefined}
                                tabIndex={adultConfirmed ? 0 : -1}
                                onClick={(event) => {
                                  if (!adultConfirmed) {
                                    event.preventDefault();
                                    return;
                                  }
                                  startAdFreeHour();
                                  setNow(Date.now());
                                }}
                                className={`mt-auto flex w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                                  adultConfirmed
                                    ? "cursor-pointer bg-amber-300 text-zinc-950 hover:bg-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                                    : "cursor-not-allowed border border-white/[0.12] text-zinc-500"
                                }`}
                              >
                                Open page and get 1 hour
                                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                              </a>
                            </>
                          )}
                        </OfferCard>
                      </div>

                      <section className="mt-3 rounded-xl border border-white/[0.1] bg-white/[0.04] p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Gift aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-300" />
                          <h3 className="text-sm font-semibold text-zinc-100">Go ad free forever</h3>
                          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            $1 once
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                          Send $1 on PayPal and you will get a link.
                        </p>
                        <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-5">
                          {PERKS.map((perk) => (
                            <span key={perk} className="flex items-center gap-1.5 text-xs text-zinc-200">
                              <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                              {perk}
                            </span>
                          ))}
                        </div>
                        <a
                          href={AD_FREE_OFFER_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={close}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                        >
                          Send $1 on PayPal
                          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                        </a>
                      </section>
                    </>
                  )}
                </div>
              )}

              <footer className="shrink-0 border-t border-white/[0.07] px-4 py-2.5 text-center text-[10px] leading-relaxed text-zinc-500 sm:px-5">
                The free hours are saved in this browser and start again at midnight. PayPal sends
                your link after the payment.
              </footer>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
