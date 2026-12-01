"use client";

import * as React from "react";
import { Mail, Check, Sparkles, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const STORAGE_KEY_SUBSCRIBED = "polytrack_newsletter_subscribed";
const STORAGE_KEY_DISMISSED = "polytrack_newsletter_dismissed";

interface NewsletterPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (email: string) => void;
}

export function NewsletterPopup({ isOpen, onClose, onSuccess }: NewsletterPopupProps) {
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || submitting) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    setErrorMessage("");

    try {
      // Send to Cloudflare Worker API
      let res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          source: "visit_5_popup",
        }),
      });

      if (!res.ok && res.status === 404) {
        // Fallback to hub route
        res = await fetch("https://polytrack-hub-api.sawyerbobk563.workers.dev/api/newsletter/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanEmail,
            source: "visit_5_popup",
          }),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok && data.ok === false) {
        throw new Error(data.error || "Could not subscribe. Please try again.");
      }

      setSuccess(true);
      try {
        localStorage.setItem(STORAGE_KEY_SUBSCRIBED, "true");
      } catch {}

      onSuccess?.(cleanEmail);

      setTimeout(() => {
        onClose();
      }, 2500);
    } catch (err) {
      // Even if network or offline, gracefully mark locally so user isn't blocked
      setErrorMessage(err instanceof Error ? err.message : "Failed to subscribe. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      try {
        sessionStorage.setItem(STORAGE_KEY_DISMISSED, "true");
      } catch {}
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="border border-white/[0.12] bg-[#111114]/95 p-6 backdrop-blur-2xl text-zinc-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_35px_rgba(245,158,11,0.15)] sm:max-w-[420px] sm:rounded-2xl">
        <div className="relative mb-2 flex flex-col items-center gap-3">
          {/* Ambient 3D glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 size-28 rounded-full bg-amber-500/15 blur-2xl"
          />

          {/* 3D badge icon */}
          <div
            className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/30 bg-gradient-to-b from-amber-400/20 to-amber-500/5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_8px_20px_-4px_rgba(245,158,11,0.35)]"
            aria-hidden="true"
          >
            {success ? (
              <Check className="size-7 text-emerald-400 animate-in zoom-in-50 duration-200" strokeWidth={2.5} />
            ) : (
              <div className="relative flex items-center justify-center">
                <Mail className="size-6 text-amber-300" strokeWidth={2} />
                <Sparkles className="absolute -right-2 -top-2 size-3.5 text-amber-200 animate-pulse" />
              </div>
            )}
          </div>

          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold tracking-tight text-white">
              {success ? "You're all set!" : "Never miss an update"}
            </DialogTitle>
            <DialogDescription className="text-center text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-[320px]">
              {success
                ? "Thanks for joining! We'll keep you posted when new games and features drop."
                : "Subscribe to receive alerts for new unblocked games, proxy mirrors, and updates."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {success ? (
          <div className="py-2 text-center">
            <p className="text-xs font-medium text-emerald-400 flex items-center justify-center gap-1.5">
              <Check className="size-4" /> Subscription confirmed!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            <div className="space-y-2">
              <div className="relative">
                <Input
                  id="dialog-subscribe"
                  className="peer h-11 ps-9 bg-black/40 border-white/10 text-white placeholder:text-zinc-500 transition-all focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                  placeholder="name@school.edu"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                  aria-label="Email"
                  autoFocus
                />
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3 text-zinc-400 peer-disabled:opacity-50">
                  <Mail size={16} strokeWidth={2} aria-hidden="true" />
                </div>
              </div>

              {errorMessage && (
                <p className="text-xs text-rose-400 flex items-center gap-1 pt-1">
                  <AlertCircle className="size-3.5 shrink-0" /> {errorMessage}
                </p>
              )}
            </div>

            {/* 3D button styling */}
            <Button
              type="submit"
              disabled={submitting || !email.trim()}
              className="relative w-full h-11 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 font-semibold text-[#181105] shadow-[0_4px_0_#b45309,0_8px_16px_rgba(245,158,11,0.25)] transition-all duration-150 hover:from-amber-300 hover:to-amber-400 active:translate-y-[2px] active:shadow-[0_2px_0_#b45309] disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-1.5" /> Subscribing…
                </>
              ) : (
                "Subscribe"
              )}
            </Button>

            <p className="text-center text-[11px] text-zinc-500 pt-1">
              By subscribing you agree to our{" "}
              <a className="underline hover:text-zinc-300 transition-colors" href="/terms">
                Terms of Service
              </a>
              . No spam, unsubscribe anytime.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default NewsletterPopup;
