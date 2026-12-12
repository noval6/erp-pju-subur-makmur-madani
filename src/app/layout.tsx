import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AppShell } from "@/components/layout/app-shell";
import { LoginScreen } from "@/components/auth/login-screen";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Subur Makmur Madani — ERP Proyek PJU",
  description:
    "Aplikasi Web ERP responsif (PWA-ready) Subur Makmur Madani untuk kontraktor pemasangan Penerangan Jalan Umum (PJU) klien pemerintah.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Subur Makmur Madani",
  },
};

export const viewport: Viewport = {
  themeColor: "#090b10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Tanpa sesi valid, semua halaman diganti layar login — data tidak pernah dikirim ke browser.
  const user = await getCurrentUser();
  const needsSetup = user ? false : (await prisma.appUser.count()) === 0;

  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased selection:bg-blue-600 selection:text-white">
        <ThemeProvider>
          {user ? (
            <AppShell user={user}>{children}</AppShell>
          ) : (
            <LoginScreen needsSetup={needsSetup} />
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}
