import * as React from "react";
import { ExternalLink, Settings } from "lucide-react";
import { NETWORK_SITES } from "@/lib/networkSites";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPopup,
  NavigationMenuPositioner,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "./ui/navigation-menu";

// The other math_class sites live in one menu: each trigger opens a panel with
// that site's addresses. Settings sits first so the gear is always on screen,
// even when a phone has to scroll the site names sideways.
export function HeaderNetworkMenu({
  onOpenSettings,
  settingsOpen,
}: {
  onOpenSettings: () => void;
  settingsOpen: boolean;
}) {
  return (
    <NavigationMenu aria-label="math_class sites">
      <NavigationMenuList>
        <NavigationMenuItem>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings & Site Lock"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            className={navigationMenuTriggerStyle()}
          >
            <Settings aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Settings</span>
            <span className="sr-only md:hidden">Settings</span>
          </button>
        </NavigationMenuItem>

        {NETWORK_SITES.map((site) => {
          // A site with one address still opens a panel, so every name in the
          // bar answers a click the same way.
          const links = site.menu ?? [
            {
              label: site.href.replace(/^https?:\/\//, "").replace(/\/$/, ""),
              href: site.href,
            },
          ];
          return (
            <NavigationMenuItem key={site.id}>
              <NavigationMenuTrigger aria-label={site.label} title={`${site.label} links`}>
                <img
                  src={site.logo}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="h-4 w-4 shrink-0 rounded-[4px] object-cover sm:hidden"
                />
                <span className="hidden sm:inline">{site.label}</span>
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="w-[21rem] max-w-[calc(100vw-2.5rem)]">
                  <div className="flex items-start gap-2 px-2 pb-2 pt-1.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-inset ring-white/10">
                      <img
                        src={site.logo}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-zinc-100">{site.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500">
                        {site.blurb}
                      </span>
                    </span>
                  </div>
                  <ul className="grid gap-0.5">
                    {links.map((link) => (
                      <li key={link.href}>
                        <NavigationMenuLink
                          href={link.href}
                          target="_blank"
                          rel="noreferrer"
                          closeOnClick
                          className="flex-row items-center gap-2 py-2 text-xs text-zinc-200"
                        >
                          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                          <span className="min-w-0 flex-1 truncate">{link.label}</span>
                          {link.note ? (
                            <span className="shrink-0 rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                              {link.note}
                            </span>
                          ) : null}
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>

      <NavigationMenuPositioner>
        <NavigationMenuPopup />
      </NavigationMenuPositioner>
    </NavigationMenu>
  );
}
