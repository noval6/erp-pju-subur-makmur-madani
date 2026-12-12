"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LampFloor, LogIn, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginScreen({ needsSetup }: { needsSetup: boolean }) {
  const router = useRouter();
  const [displayName, setDisplayName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [password2, setPassword2] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (needsSetup && password !== password2) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(needsSetup ? "/api/auth/setup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          needsSetup ? { displayName, username, password } : { username, password }
        ),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal masuk");
        return;
      }
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F5F8] px-4 dark:bg-[#0B0D12]">
      <div className="w-full max-w-sm rounded-2xl border border-[#E6E8F0] bg-white p-6 shadow-sm dark:border-[#232838] dark:bg-[#0F121A]">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <LampFloor className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
              SUBUR MAKMUR MADANI
            </p>
            <p className="text-[11px] text-slate-400">ERP Proyek PJU</p>
          </div>
        </div>

        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
          {needsSetup ? "Buat Akun Owner" : "Masuk"}
        </h1>
        <p className="mt-1 mb-5 text-xs text-slate-500 dark:text-slate-400">
          {needsSetup
            ? "Belum ada akun. Buat akun Owner dulu — Owner punya akses penuh dan bisa membuat akun Admin."
            : "Masuk dengan akun Owner atau Admin."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          {needsSetup && (
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Nama
              <Input
                className="mt-1"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nama pemilik"
                required
              />
            </label>
          )}
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Username
            <Input
              className="mt-1"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Password
            <Input
              className="mt-1"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={needsSetup ? "new-password" : "current-password"}
              required
            />
          </label>
          {needsSetup && (
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Ulangi Password
              <Input
                className="mt-1"
                type="password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
          )}

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {needsSetup ? <ShieldCheck className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            {loading ? "Memproses…" : needsSetup ? "Buat Akun & Masuk" : "Masuk"}
          </Button>
        </form>
      </div>
    </div>
  );
}
