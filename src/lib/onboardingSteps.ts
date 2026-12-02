import type { TourStep } from "../components/Tour";

export const ONBOARDING_STORAGE_KEY = "polytrack_onboarding_tour_seen";
export const CHAT_COMPOSER_TARGET = '[data-tour-target="chat-composer"]';

// One short walkthrough of the hub's main features, shown on the first visit.
// The side rail only exists from md up; phones get the same tour without that
// step. Targets point at elements that are on screen when the tour starts.
// Copy stays to a line or two per card so the tour is quick to read.
export function getOnboardingSteps(isPhone: boolean): TourStep[] {
  const steps: TourStep[] = [
    {
      title: "Games that pass as schoolwork",
      content: "Hundreds of browser games, no install or account. Three quick tips to keep it hidden.",
      placement: "center",
      hint: "Esc skips the tour.",
    },
    {
      target: '[data-tour-target="settings"]',
      title: "Disguise the tab in one click",
      content: "Settings holds the disguise, Site Lock password, backgrounds and offline games.",
      placement: "bottom",
      hint: "Site Lock asks for the password next visit.",
    },
  ];

  if (!isPhone) {
    steps.push({
      target: 'nav[aria-label="Game navigation"]',
      title: "Everything is a rail away",
      content: "Genres, favorites, AIs and outside games live here. Collapse it for more screen.",
      placement: "right",
      padding: 10,
      hint: "Favorites and history stay on this device.",
    });
  }

  steps.push(
    {
      target: "#game-search",
      title: "Search beats scrolling",
      content: "Type a name, tag or mood and the results narrow as you go.",
      placement: "bottom",
      shortcut: "/",
      hint: "The slash key jumps here.",
    },
    {
      target: '[data-tour-target="game-categories"]',
      title: "Filter the shelf",
      content: "Sort by most played, newest or A–Z. Filter to picks, multiplayer or verified games.",
      placement: "bottom",
      hint: "Verified means a moderator has seen it run.",
    },
    {
      target: "#catalog-play-heading",
      title: "Play it or keep it",
      content: "Click a card to play, heart it for Favorites, or flag one that will not load.",
      placement: "bottom",
      hint: "Games open in a new tab.",
    },
    {
      target: CHAT_COMPOSER_TARGET,
      title: "Someone is usually here",
      content: "Say hi, drop a reaction, or share a game in the chat board.",
      placement: "top",
      hint: "Phones get chat in its own panel.",
    },
    {
      target: '[data-tour-target="panic"]',
      title: "The escape hatch",
      content: "Panic hides the hub and opens Wikipedia in this tab.",
      placement: "bottom",
      shortcut: "]",
      hint: "Works from anywhere.",
    }
  );

  return steps;
}
