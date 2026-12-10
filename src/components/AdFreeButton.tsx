import * as React from "react";
import { createPortal } from "react-dom";
import { Check, ExternalLink, Gift, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDialogFocus } from "@/lib/dialogFocus";

// The paid offer. One dollar on PayPal buys permanent ad-free play plus the new
// game perks, and PayPal sends the link after the payment.
export const AD_FREE_OFFER_URL = "https://paypal.me/SawyerSchulz";

const PERKS = ["Ad free forever", "New game perks"];

export function AdFreeButton() {
  const [isOpen, setIsOpen] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement>(null);

  useDialogFocus({ active: isOpen, onClose: () => setIsOpen(false), panelRef });

  return (
    <>
      <Button
        variant="primary"
        size="sm"
        onClick={() => setIsOpen(true)}
        title="Go ad free for $1 on PayPal"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="h-8 shrink-0 gap-1.5 px-2.5 text-[11px] sm:h-9 sm:px-3"
      >
        <Check aria-hidden="true" data-icon className="h-3.5 w-3.5 shrink-0" />
        <span>Go ad free</span>
        <span className="font-mono tabular-nums opacity-80">$1</span>
      </Button>

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[96] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/75 p-3 pt-16 animate-enter sm:items-center sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) setIsOpen(false);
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
                    Send $1 on PayPal and you will get a link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close"
                  className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>

              <ul className="mt-4 flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
                {PERKS.map((perk) => (
                  <li key={perk} className="flex items-center gap-2 text-sm text-zinc-200">
                    <Gift aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-300" />
                    {perk}
                  </li>
                ))}
              </ul>

              <a
                href={AD_FREE_OFFER_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                Send $1 on PayPal
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>

              <p className="mt-3 text-center text-[10px] leading-relaxed text-zinc-500">
                PayPal sends your link after the payment. One dollar, one time.
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
