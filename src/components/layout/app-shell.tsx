"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  FolderKanban,
  Wallet,
  HardHat,
  Package,
  Sun,
  Moon,
  LampFloor,
  ShieldCheck,
  UserCog,
  LogOut,
  FileSpreadsheet,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme-provider";

type UserRole = "OWNER" | "ADMIN";

export interface ShellUser {
  displayName: string;
  username: string;
  role: UserRole;
}

const NAV_GROUPS = [
  {
    title: "Portfolio",
    items: [
      { href: "/", label: "Overview", shortLabel: "Home", icon: LayoutGrid },
      {
        href: "/proyek",
        label: "Proyek & RAB",
        shortLabel: "Proyek",
        icon: FolderKanban,
      },
    ],
  },
  {
    title: "Keuangan & Lapangan",
    items: [
      { href: "/arus-kas", label: "Arus Kas", shortLabel: "Kas", icon: Wallet },
      {
        href: "/import-excel",
        label: "Import Excel & Rekonsiliasi",
        shortLabel: "Import",
        icon: FileSpreadsheet,
      },
      {
        href: "/kasbon",
        label: "Kasbon Mandor",
        shortLabel: "Kasbon",
        icon: HardHat,
      },
      {
        href: "/gudang",
        label: "Gudang & SJ",
        shortLabel: "Gudang",
        icon: Package,
      },
    ],
  },
];

const OWNER_NAV = {
  title: "Owner",
  items: [
    { href: "/pengaturan", label: "Akun & Akses", shortLabel: "Akun", icon: Settings },
  ],
};

// Navigasi bawah HP: maks 5 ikon
const MOBILE_NAV = NAV_GROUPS.flatMap((g) => g.items).filter(
  (i) => i.href !== "/import-excel"
);

function getPageTitle(pathname: string) {
  if (pathname === "/") return "Portfolio Overview";
  if (pathname.startsWith("/proyek")) return "Proyek & RAB";
  if (pathname.startsWith("/arus-kas")) return "Dompet Virtual & Arus Kas";
  if (pathname.startsWith("/kasbon")) return "Kasbon & Laporan Mandor";
  if (pathname.startsWith("/gudang")) return "Gudang Material & Surat Jalan";
  if (pathname.startsWith("/import-excel")) return "Import Excel & Rekonsiliasi Bank";
  if (pathname.startsWith("/pengaturan")) return "Akun & Akses";
  return "Matrix PJU";
}

export function AppShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: ShellUser;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, setTheme } = useTheme();
  const role = user.role;
  const navGroups = role === "OWNER" ? [...NAV_GROUPS, OWNER_NAV] : NAV_GROUPS;
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    // Disimpan agar komponen lama yang membaca peran tetap konsisten (server tetap memvalidasi).
    window.localStorage.setItem("pju_erp_role", role);
  }, [role]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F5F8] text-slate-900 transition-colors duration-200 dark:bg-[#0B0D12] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* DESKTOP SIDEBAR — Matrix ERP Style */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#E6E8F0] bg-white transition-colors duration-200 dark:border-[#232838] dark:bg-[#0F121A]">
        {/* Brand */}
        <div className="flex h-16 items-center justify-between px-5 border-b border-[#E6E8F0] dark:border-[#232838]">
          <Link href="/" className="press-effect flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <LampFloor className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-[-0.02em] text-slate-900 dark:text-white leading-none">
                SUBUR MAKMUR
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                Madani · PJU ERP
              </p>
            </div>
          </Link>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:bg-[#1A1F2E] dark:text-slate-400">
            v1.0
          </span>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "press-effect group flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium",
                        isActive
                          ? "bg-blue-600 text-white shadow-[0_2px_10px_rgba(37,99,235,0.28)]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#181D2B] dark:hover:text-slate-100"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 transition-transform duration-150 group-hover:scale-105",
                          isActive
                            ? "text-white"
                            : "text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200"
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Controls: Theme Toggle + Role Switcher */}
        <div className="border-t border-[#E6E8F0] p-4 space-y-3 dark:border-[#232838]">
          {/* Light / Dark Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#171B26]">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={cn(
                "press-effect flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer",
                theme === "light"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              )}
            >
              <Sun className="h-3.5 w-3.5" /> Terang
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={cn(
                "press-effect flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer",
                theme === "dark"
                  ? "bg-[#242B3D] text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              )}
            >
              <Moon className="h-3.5 w-3.5" /> Gelap
            </button>
          </div>

          {/* Akun yang sedang login */}
          <div className="flex items-center gap-2 rounded-xl border border-[#E6E8F0] p-2 dark:border-[#232838]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
              {role === "OWNER" ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <UserCog className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                {user.displayName}
              </p>
              <p className="text-[10px] text-slate-400">
                {role === "OWNER" ? "Owner · akses penuh" : "Admin"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="press-effect flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-[#1E2332] cursor-pointer"
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* TOP UTILITY BAR (Desktop & Mobile) */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E6E8F0] bg-white/85 px-4 sm:px-6 lg:px-8 backdrop-blur-md transition-colors duration-200 dark:border-[#232838] dark:bg-[#0F121A]/85">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="lg:hidden flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white"
            >
              <LampFloor className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-sm font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-50 leading-none">
                {getPageTitle(pathname)}
              </p>
              <p className="mt-1 hidden sm:block text-[11px] text-slate-400 dark:text-slate-500">
                Real-time portfolio & keuangan kontraktor PJU
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Animated Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="press-effect flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E8F0] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-[#282E40] dark:bg-[#171B26] dark:text-slate-300 dark:hover:bg-[#1F2536] cursor-pointer"
              aria-label="Ubah tema terang atau gelap"
              title={theme === "dark" ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400 transition-transform duration-300 rotate-0" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700 transition-transform duration-300 rotate-0" />
              )}
            </button>

            {/* Mobile: peran + keluar */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="press-effect lg:hidden inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E8F0] bg-white px-3 text-xs font-semibold text-slate-700 dark:border-[#282E40] dark:bg-[#171B26] dark:text-slate-200 cursor-pointer"
              title="Keluar"
            >
              {role === "OWNER" ? (
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              ) : (
                <UserCog className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              )}
              {role === "OWNER" ? "Owner" : "Admin"}
              <LogOut className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="animate-enter flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-12 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-[#E6E8F0] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#232838] dark:bg-[#0F121A]/95">
        <div className="grid grid-cols-5 h-16">
          {MOBILE_NAV.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "press-effect flex flex-col items-center justify-center gap-1 text-[10px] font-medium",
                  isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-400 dark:text-slate-500"
                )}
              >
                <Icon className={cn("h-5 w-5", isActive && "stroke-[2.3]")} />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
