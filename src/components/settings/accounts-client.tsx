"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, UserCog, UserPlus, Power } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AccountDTO {
  id: string;
  username: string;
  displayName: string;
  role: string;
  active: boolean;
}

export function AccountsClient({ meId, users }: { meId: string; users: AccountDTO[] }) {
  const router = useRouter();
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  // Form admin baru
  const [displayName, setDisplayName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  // Ganti password
  const [pwFor, setPwFor] = React.useState<string | null>(null);
  const [newPw, setNewPw] = React.useState("");

  async function call(method: "POST" | "PATCH", body: unknown) {
    const res = await fetch("/api/users", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, json };
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setMsg(null);
    const { ok, json } = await call("POST", { displayName, username, password });
    setCreating(false);
    if (!ok) return setMsg({ ok: false, text: json.error ?? "Gagal membuat akun" });
    setMsg({ ok: true, text: `Akun Admin "${json.user.username}" berhasil dibuat.` });
    setDisplayName("");
    setUsername("");
    setPassword("");
    router.refresh();
  }

  async function handleChangePassword(userId: string) {
    setMsg(null);
    const { ok, json } = await call("PATCH", { userId, password: newPw });
    if (!ok) return setMsg({ ok: false, text: json.error ?? "Gagal mengganti password" });
    setMsg({ ok: true, text: `Password "${json.user.username}" berhasil diganti.` });
    setPwFor(null);
    setNewPw("");
  }

  async function handleToggleActive(u: AccountDTO) {
    setMsg(null);
    const { ok, json } = await call("PATCH", { userId: u.id, active: !u.active });
    if (!ok) return setMsg({ ok: false, text: json.error ?? "Gagal memperbarui akun" });
    setMsg({
      ok: true,
      text: `Akun "${u.username}" ${u.active ? "dinonaktifkan" : "diaktifkan kembali"}.`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-white">
          Akun & Akses
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Owner: akses penuh, termasuk membuat/mengubah/menghapus proyek & nilai kontrak serta
          mengatur akun. Admin: input, edit, hapus transaksi, kasbon, gudang, RAB, dan import Excel.
        </p>
      </div>

      {msg && (
        <p
          className={
            msg.ok
              ? "rounded-xl bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "rounded-xl bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
          }
        >
          {msg.text}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar Akun</CardTitle>
          <CardDescription>Ganti password atau nonaktifkan akun Admin.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="rounded-xl border border-[#E6E8F0] p-3 dark:border-[#232838]"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-[#1A1F2E]">
                  {u.role === "OWNER" ? (
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                  ) : (
                    <UserCog className="h-4 w-4 text-slate-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {u.displayName}{" "}
                    {u.id === meId && <span className="text-xs text-slate-400">(Anda)</span>}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">@{u.username}</p>
                </div>
                <Badge variant={u.role === "OWNER" ? "info" : "secondary"}>
                  {u.role === "OWNER" ? "Owner" : "Admin"}
                </Badge>
                {!u.active && <Badge variant="danger">Nonaktif</Badge>}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPwFor(pwFor === u.id ? null : u.id);
                    setNewPw("");
                  }}
                >
                  <KeyRound className="h-3.5 w-3.5" /> Ganti Password
                </Button>
                {u.id !== meId && (
                  <Button size="sm" variant="ghost" onClick={() => handleToggleActive(u)}>
                    <Power className="h-3.5 w-3.5" /> {u.active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                )}
              </div>
              {pwFor === u.id && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Input
                    type="password"
                    placeholder="Password baru (min. 8 karakter)"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    autoComplete="new-password"
                    className="max-w-xs"
                  />
                  <Button size="sm" variant="primary" onClick={() => handleChangePassword(u.id)}>
                    Simpan Password
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Buat Akun Admin</CardTitle>
          <CardDescription>Admin login dengan username & password yang Anda tentukan.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Nama (mis. Admin Kantor)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
            <Input
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none"
              required
            />
            <Input
              type="password"
              placeholder="Password (min. 8 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <div className="sm:col-span-3">
              <Button type="submit" variant="primary" disabled={creating}>
                <UserPlus className="h-4 w-4" /> {creating ? "Membuat…" : "Buat Akun Admin"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
