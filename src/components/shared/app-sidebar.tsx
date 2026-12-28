"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Dialog } from "radix-ui";
import { BarChart3, LayoutDashboard, Menu, X } from "lucide-react";
import { APP_NAV_ITEMS, type AppNavItem } from "@/config/app";
import { AccountSettingsMenu } from "@/features/auth/components/account-settings-menu";
import { cn } from "@/lib/utils";

function getNavIcon(itemId: AppNavItem["id"]) {
  switch (itemId) {
    case "dashboard":
      return LayoutDashboard;
    case "analytics":
      return BarChart3;
  }
}

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface SidebarNavProps {
  pathname: string;
  onNavigate?: () => void;
}

function SidebarNav({ pathname, onNavigate }: SidebarNavProps) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {APP_NAV_ITEMS.map((item) => {
        const Icon = getNavIcon(item.id);
        const active = isRouteActive(pathname, item.href);

        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "focus-visible:ring-ring/30 flex h-9 items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppSidebar() {
  const pathname = usePathname() ?? "";
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <div className="border-border bg-surface sticky top-0 z-30 flex items-center gap-3 border-b px-4 py-3 md:hidden">
        <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label="Open navigation menu"
              className="border-border text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex size-9 shrink-0 items-center justify-center rounded-md border transition-colors outline-none focus-visible:ring-2"
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/40 md:hidden" />
            <Dialog.Content
              aria-describedby={undefined}
              className="border-border bg-surface text-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col border-r p-4 focus:outline-none md:hidden"
            >
              <div className="flex items-center justify-between gap-2 pb-4">
                <Dialog.Title className="text-foreground text-sm font-semibold tracking-tight">
                  Project Execute
                </Dialog.Title>
                <Dialog.Close
                  aria-label="Close navigation menu"
                  className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-ring/30 inline-flex size-8 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2"
                >
                  <X className="size-4" aria-hidden="true" />
                </Dialog.Close>
              </div>
              <SidebarNav
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
              />
              <div className="border-border mt-auto border-t pt-3">
                <AccountSettingsMenu
                  onActionComplete={() => setMobileOpen(false)}
                />
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <span className="text-foreground text-sm font-semibold tracking-tight">
          Project Execute
        </span>
      </div>

      <aside className="border-border bg-surface hidden w-60 shrink-0 flex-col border-r p-4 md:sticky md:top-0 md:flex md:h-dvh">
        <div className="px-3 pt-1 pb-5">
          <span className="text-foreground text-sm font-semibold tracking-tight">
            Project Execute
          </span>
        </div>
        <SidebarNav pathname={pathname} />
        <div className="border-border mt-auto border-t pt-3">
          <AccountSettingsMenu />
        </div>
      </aside>
    </>
  );
}
