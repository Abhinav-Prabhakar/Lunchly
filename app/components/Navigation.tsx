"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";
import { useProfile } from "../lib/profile";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Scan", icon: "camera" },
  { href: "/history", label: "History", icon: "clock" },
  { href: "/plan", label: "Week", icon: "calendar" },
  { href: "/profile", label: "Profile", icon: "user" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Wordmark() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2.5"
      aria-label="Lunchly home"
    >
      <span className="grid h-9 w-9 place-items-center rounded-[0.85rem] bg-primary text-on-primary shadow-[inset_0_-2px_0_rgb(0_0_0_/_0.16)] transition-transform duration-300 group-hover:-rotate-6">
        <Icon name="lunchbox" size={21} />
      </span>
      <span className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.03em]">
        Lunchly
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const profile = useProfile();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Wordmark />

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Primary"
        >
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-surface-container text-on-surface"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/profile"
          className="flex items-center gap-2 rounded-full border border-line bg-surface-bright py-1.5 pl-1.5 pr-3 text-sm font-semibold transition-colors hover:border-line-strong hover:bg-surface-container-low"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-primary-container text-[0.7rem] font-bold uppercase text-on-primary-container">
            {profile ? profile.name.slice(0, 1) : <Icon name="user" size={15} />}
          </span>
          <span className="hidden max-w-[9rem] truncate sm:block">
            {profile ? profile.name : "Set up"}
          </span>
        </Link>
      </div>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md md:hidden"
      aria-label="Primary"
    >
      <div className="safe-bottom mx-auto grid max-w-lg grid-cols-4 gap-1 px-3 pt-1.5">
        {LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[0.6875rem] font-semibold transition-colors ${
                active
                  ? "bg-primary-container/60 text-primary"
                  : "text-on-surface-variant"
              }`}
            >
              <Icon
                name={link.icon}
                size={22}
                strokeWidth={active ? 2.1 : 1.75}
              />
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line/70">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 pb-6 pt-8 text-xs leading-relaxed text-on-surface-variant sm:flex-row sm:items-center sm:justify-between sm:px-8 md:pb-8">
        <p className="flex items-center gap-1.5">
          <Icon name="lunchbox" size={14} />
          Built for the 7am rush.
        </p>
        <p className="flex items-center gap-1.5">
          <Icon name="lock" size={13} />
          Photos and scans stay in this browser.
        </p>
      </div>
    </footer>
  );
}
