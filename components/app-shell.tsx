"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { AppShellLayout, Button, type AppShellNavItem } from "@zatgo/ui";
import {
  BookOpen,
  Building2,
  CreditCard,
  FileText,
  LayoutDashboard,
  Moon,
  Receipt,
  Settings,
  Sun,
  Users,
  Wallet,
} from "@zatgo/icons";
import { useSessionStore } from "@/store/session";
import { logoutFromErpnext } from "@/lib/client";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

const nav: AppShellNavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/suppliers", label: "Suppliers", icon: Building2 },
  { href: "/invoices", label: "Customer invoices", icon: FileText },
  { href: "/bills", label: "Bills", icon: Receipt },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/journals", label: "Journals", icon: BookOpen },
  { href: "/reports", label: "Reports", icon: CreditCard },
  { href: "/connection", label: "Connection", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const connected = useSessionStore((s) => s.connected);
  const user = useSessionStore((s) => s.user);
  const fullName = useSessionStore((s) => s.fullName);
  const mode = theme ?? "system";
  const [signingOut, setSigningOut] = useState(false);

  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutFromErpnext();
      toast.success("Signed out");
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <AppShellLayout
      productTitle="Accounting"
      nav={nav}
      pathname={pathname}
      renderLink={({ href, className, children: linkChildren }) => (
        <Link href={href} className={className}>
          {linkChildren}
        </Link>
      )}
      sidebarFooter={
        <>
          <p
            className="truncate font-medium text-[var(--color-foreground)]"
            title={fullName ?? user ?? undefined}
          >
            {connected ? fullName || user : "Not signed in"}
          </p>
          <p className="truncate">{connected ? "Connected" : "Not connected"}</p>
        </>
      }
      headerActions={
        <>
          <Button variant="outline" disabled={signingOut} onClick={() => void onSignOut()}>
            Sign out
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() =>
              setTheme(mode === "light" ? "dark" : mode === "dark" ? "system" : "light")
            }
          >
            {mode === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            Theme: {mode}
          </Button>
        </>
      }
    >
      {children}
    </AppShellLayout>
  );
}
