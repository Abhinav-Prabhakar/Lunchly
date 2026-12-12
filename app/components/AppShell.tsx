import type { ReactNode } from "react";
import { MobileNav, SiteFooter, SiteHeader } from "./Navigation";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-28 pt-6 sm:px-8 sm:pt-10 md:pb-14">
        {children}
      </main>
      <SiteFooter />
      <div className="h-16 md:hidden" aria-hidden="true" />
      <MobileNav />
    </div>
  );
}
