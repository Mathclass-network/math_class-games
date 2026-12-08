// The math class network's other sites. The header shows one round logo button
// per site, and the catalog's "Math class tools" shelf lists the same sites as
// cards, so both read this one list.

export type NetworkMenuItem = { label: string; href: string; note?: string };

export type NetworkSite = {
  id: string;
  label: string;
  href: string;
  logo: string;
  /** One line shown under the label in the catalog tools shelf. */
  blurb: string;
  // Sites with more than one address open a menu; the rest leave straight away.
  menu?: NetworkMenuItem[];
};

export const NETWORK_SITES: NetworkSite[] = [
  {
    id: "games",
    label: "Unblocked games",
    href: "https://games.mathclass.uk",
    logo: "/images/app-icon.svg",
    blurb: "The game hub and its two mirrors.",
    menu: [
      { label: "games.mathclass.uk", href: "https://games.mathclass.uk" },
      { label: "poly2.benlaunches.icu", href: "https://poly2.benlaunches.icu" },
      { label: "games.base31.org", href: "https://games.base31.org" },
    ],
  },
  {
    id: "movies",
    label: "Unblocked movies",
    href: "https://watch.benlaunches.icu",
    logo: "/images/network/movies.png",
    blurb: "Films and shows that stream in the browser.",
    menu: [
      { label: "watch.benlaunches.icu", href: "https://watch.benlaunches.icu" },
      { label: "videos.mathclass.uk", href: "https://videos.mathclass.uk" },
    ],
  },
  {
    id: "chat",
    label: "Chat",
    href: "https://chat.mathclass.uk",
    logo: "/images/network/chat.svg",
    blurb: "The live message board that runs with the hub.",
  },
  {
    id: "proxy",
    label: "Web proxy",
    href: "https://browse.benlaunches.icu",
    logo: "/images/network/proxy.svg",
    blurb: "Open pages a school filter blocks.",
    menu: [
      { label: "browse.benlaunches.icu", href: "https://browse.benlaunches.icu", note: "v1 proxy" },
      { label: "studyorbit.benlaunches.icu", href: "https://studyorbit.benlaunches.icu", note: "v2 proxy" },
      { label: "browse.mathclass.uk", href: "https://browse.mathclass.uk", note: "v1 proxy" },
    ],
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    href: "https://chatgpt.benlaunches.icu",
    logo: "/images/network/chatgpt.svg",
    blurb: "The AI assistant, on a host the filter lets through.",
  },
];
