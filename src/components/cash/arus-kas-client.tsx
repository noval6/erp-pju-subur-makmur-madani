"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Table2,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  EyeOff,
  Landmark,
  Wallet,
  Copy,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import { formatIDR, formatDateID, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";

export interface CashTxDTO {
  id: string;
  date: string;
  type: string;
  category: string;
  projectId: string | null;
  projectCode: string | null;
  projectName: string | null;
  amount: number;
  description: string;
  referenceNo: string | null;
  source: string;
  createdBy: string;
  bankReconciled: boolean;
}

export interface SimpleProject {
  id: string;
  code: string;
  name: string;
}

interface BatchRow {
  key: string;
  date: string;
  type: "IN" | "OUT";
  category: "PROYEK" | "OPERASIONAL_KANTOR" | "PRIBADI_PRIVE";
  projectId: string;
  description: string;
  referenceNo: string;
  amount: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  PROYEK: "Proyek",
  OPERASIONAL_KANTOR: "Operasional Kantor",
  PRIBADI_PRIVE: "Pribadi (Prive)",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function makeEmptyRow(defaultProjectId: string): BatchRow {
  return {
    key: Math.random().toString(36).slice(2, 10),
    date: todayISO(),
    type: "OUT",
    category: "PROYEK",
    projectId: defaultProjectId,
    description: "",
    referenceNo: "",
    amount: "",
  };
}

export function ArusKasClient({
  transactions,
  projects,
  cleanCashBalance,
  totalPriveFiltered,
  bankReconciliationBalance,
}: {
  transactions: CashTxDTO[];
  projects: SimpleProject[];
  cleanCashBalance: number;
  totalPriveFiltered: number;
  bankReconciliationBalance: number;
}) {
  const router = useRouter();
  const defaultProjectId = projects[0]?.id ?? "";

  // Filter state
  const [includePrive, setIncludePrive] = React.useState(false);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("SEMUA");

  // Single modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [singleDate, setSingleDate] = React.useState(todayISO());
  const [singleType, setSingleType] = React.useState<"IN" | "OUT">("OUT");
  const [singleCategory, setSingleCategory] = React.useState<
    "PROYEK" | "OPERASIONAL_KANTOR" | "PRIBADI_PRIVE"
  >("PROYEK");
  const [singleProjectId, setSingleProjectId] = React.useState(defaultProjectId);
  const [singleAmount, setSingleAmount] = React.useState("");
  const [singleDesc, setSingleDesc] = React.useState("");
  const [singleRef, setSingleRef] = React.useState("");
  const [singleSubmitting, setSingleSubmitting] = React.useState(false);
  const [singleError, setSingleError] = React.useState<string | null>(null);

  // Desktop Spreadsheet Batch Entry state
  const [showBatch, setShowBatch] = React.useState(false);
  const [batchRows, setBatchRows] = React.useState<BatchRow[]>(() => [
    makeEmptyRow(defaultProjectId),
    makeEmptyRow(defaultProjectId),
    makeEmptyRow(defaultProjectId),
  ]);
  const [batchSubmitting, setBatchSubmitting] = React.useState(false);
  const [batchError, setBatchError] = React.useState<string | null>(null);
  const [batchSuccess, setBatchSuccess] = React.useState<string | null>(null);

  const filteredTx = transactions.filter((tx) => {
    if (!includePrive && tx.category === "PRIBADI_PRIVE") return false;
    if (categoryFilter !== "SEMUA" && tx.category !== categoryFilter) return false;
    return true;
  });

  function updateBatchRow(key: string, patch: Partial<BatchRow>) {
    setBatchRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  }

  function addBatchRow() {
    setBatchRows((prev) => [...prev, makeEmptyRow(defaultProjectId)]);
  }

  function duplicateBatchRow(row: BatchRow) {
    setBatchRows((prev) => [
      ...prev,
      { ...row, key: Math.random().toString(36).slice(2, 10) },
    ]);
  }

  function removeBatchRow(key: string) {
    setBatchRows((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  }

  async function handleBatchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBatchError(null);
    setBatchSuccess(null);

    const filledRows = batchRows.filter(
      (r) => r.description.trim() !== "" || r.amount.trim() !== ""
    );

    if (filledRows.length === 0) {
      setBatchError("Isi minimal 1 baris transaksi terlebih dahulu.");
      return;
    }

    setBatchSubmitting(true);
    try {
      const role =
        (typeof window !== "undefined" &&
          (window.localStorage.getItem("pju_erp_role") as "OWNER" | "ADMIN")) ||
        "ADMIN";

      const res = await fetch("/api/cash-transactions/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          createdBy: role,
          rows: filledRows.map((r) => ({
            date: r.date,
            type: r.type,
            category: r.category,
            projectId: r.category === "PROYEK" ? r.projectId : null,
            amount: Number(r.amount),
            description: r.description,
            referenceNo: r.referenceNo,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBatchError(json.error ?? "Gagal menyimpan batch transaksi");
        return;
      }

      setBatchSuccess(`Berhasil menyimpan ${json.count} transaksi sekaligus!`);
      setBatchRows([
        makeEmptyRow(defaultProjectId),
        makeEmptyRow(defaultProjectId),
        makeEmptyRow(defaultProjectId),
      ]);
      router.refresh();
    } catch {
      setBatchError("Terjadi kesalahan jaringan");
    } finally {
      setBatchSubmitting(false);
    }
  }

  async function handleSingleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSingleError(null);
    setSingleSubmitting(true);
    try {
      const role =
        (typeof window !== "undefined" &&
          (window.localStorage.getItem("pju_erp_role") as "OWNER" | "ADMIN")) ||
        "ADMIN";

      const res = await fetch("/api/cash-transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: singleDate,
          type: singleType,
          category: singleCategory,
          projectId: singleCategory === "PROYEK" ? singleProjectId : null,
          amount: Number(singleAmount),
          description: singleDesc,
          referenceNo: singleRef,
          createdBy: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSingleError(json.error ?? "Gagal menyimpan transaksi");
        return;
      }
      setModalOpen(false);
      setSingleAmount("");
      setSingleDesc("");
      setSingleRef("");
      router.refresh();
    } catch {
      setSingleError("Terjadi kesalahan jaringan");
    } finally {
      setSingleSubmitting(false);
    }
  }

  async function handleDelete(tx: CashTxDTO) {
    if (!window.confirm(`Hapus transaksi "${tx.description}"?`)) return;
    const res = await fetch(`/api/cash-transactions/${tx.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      window.alert(json.error ?? "Gagal menghapus transaksi");
      return;
    }
    router.refresh();
  }

  const batchTotalOut = batchRows
    .filter((r) => r.type === "OUT")
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const batchTotalIn = batchRows
    .filter((r) => r.type === "IN")
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Dompet Virtual & Arus Kas
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pisahkan kas proyek, operasional kantor, dan Pribadi (Prive) dari rekening bank yang tercampur.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={showBatch ? "primary" : "outline"}
            onClick={() => setShowBatch((v) => !v)}
            className="hidden lg:inline-flex"
          >
            <Table2 className="h-4 w-4" />
            {showBatch ? "Tutup Input Massal" : "Input Massal (Spreadsheet)"}
          </Button>
          <Link href="/import-excel">
            <Button variant="outline">
              <FileSpreadsheet className="h-4 w-4" />
              Import Excel
            </Button>
          </Link>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Catat Transaksi
          </Button>
        </div>
      </div>

      {/* 3 Kartu Dompet Virtual */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="card-interactive">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Saldo Kas Bersih (Exclude Prive)
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <Wallet className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
              {formatIDR(cleanCashBalance)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Dasar perhitungan kas proyek & laba rugi perusahaan.
            </p>
          </CardContent>
        </Card>

        <Card className="card-interactive">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Pribadi (Prive) Difilter
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400">
                <EyeOff className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
              {formatIDR(totalPriveFiltered)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Otomatis dikeluarkan dari Laba Rugi Proyek & Perusahaan.
            </p>
          </CardContent>
        </Card>

        <Card className="card-interactive">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Saldo Rekening Bank Fisik
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Landmark className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
              {formatIDR(bankReconciliationBalance)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Termasuk Prive — cocok dengan mutasi m-Banking.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* DESKTOP VIEW: FORM INPUT MASSAL BERGAYA SPREADSHEET */}
      {showBatch && (
        <Card className="hidden lg:block border-blue-500/30 shadow-sm overflow-hidden">
          <CardHeader className="border-b border-slate-200/80 bg-blue-50/40 pb-4 dark:border-white/[0.07] dark:bg-blue-500/[0.06]">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Table2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Input Massal Nota Harian (Mode Spreadsheet Cepat)
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Pindahkan banyak catatan dari WhatsApp / buku tulis sekaligus. Gunakan tombol Tab untuk pindah kolom cepat.
                </CardDescription>
              </div>
              <div className="text-right text-xs tabular-nums">
                <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Total Masuk: {formatIDR(batchTotalIn)}
                </div>
                <div className="text-rose-600 dark:text-rose-400 font-semibold">
                  Total Keluar: {formatIDR(batchTotalOut)}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <form onSubmit={handleBatchSubmit} className="space-y-3">
              {batchError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                  {batchError}
                </div>
              )}
              {batchSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> {batchSuccess}
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.07]">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left font-semibold text-slate-500 dark:border-white/[0.07] dark:bg-[#151925] dark:text-slate-400">
                      <th className="px-2 py-2.5 w-8 text-center">#</th>
                      <th className="px-2 py-2.5 w-32">Tanggal</th>
                      <th className="px-2 py-2.5 w-24">Arus</th>
                      <th className="px-2 py-2.5 w-40">Kategori</th>
                      <th className="px-2 py-2.5 w-48">Proyek</th>
                      <th className="px-2 py-2.5">Keterangan / Isi Nota</th>
                      <th className="px-2 py-2.5 w-28">No. Ref</th>
                      <th className="px-2 py-2.5 w-36 text-right">Nominal (Rp)</th>
                      <th className="px-2 py-2.5 w-16 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {batchRows.map((row, idx) => (
                      <tr key={row.key} className="bg-white dark:bg-[#11141D]">
                        <td className="px-2 py-1.5 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="date"
                            value={row.date}
                            onChange={(e) =>
                              updateBatchRow(row.key, { date: e.target.value })
                            }
                            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <select
                            value={row.type}
                            onChange={(e) =>
                              updateBatchRow(row.key, {
                                type: e.target.value as "IN" | "OUT",
                              })
                            }
                            className={cn(
                              "h-8 w-full rounded-lg border border-slate-200 px-1.5 text-xs font-semibold focus:border-blue-500 focus:outline-none dark:border-white/10",
                              row.type === "IN"
                                ? "text-emerald-700 bg-emerald-50/50 dark:bg-emerald-500/15 dark:text-emerald-400"
                                : "text-rose-700 bg-rose-50/50 dark:bg-rose-500/15 dark:text-rose-400"
                            )}
                          >
                            <option value="OUT">Keluar</option>
                            <option value="IN">Masuk</option>
                          </select>
                        </td>
                        <td className="px-1.5 py-1.5">
                          <select
                            value={row.category}
                            onChange={(e) =>
                              updateBatchRow(row.key, {
                                category: e.target.value as BatchRow["category"],
                              })
                            }
                            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-100"
                          >
                            <option value="PROYEK">Proyek</option>
                            <option value="OPERASIONAL_KANTOR">
                              Operasional Kantor
                            </option>
                            <option value="PRIBADI_PRIVE">Pribadi (Prive)</option>
                          </select>
                        </td>
                        <td className="px-1.5 py-1.5">
                          <select
                            disabled={row.category !== "PROYEK"}
                            value={row.category === "PROYEK" ? row.projectId : ""}
                            onChange={(e) =>
                              updateBatchRow(row.key, {
                                projectId: e.target.value,
                              })
                            }
                            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-1.5 text-xs text-slate-900 disabled:opacity-45 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-100"
                          >
                            {row.category !== "PROYEK" ? (
                              <option value="">— Non Proyek —</option>
                            ) : (
                              projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.code} · {p.name.slice(0, 26)}
                                </option>
                              ))
                            )}
                          </select>
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            placeholder="Contoh: Beli semen 15 zak, solar mobil, dll..."
                            value={row.description}
                            onChange={(e) =>
                              updateBatchRow(row.key, {
                                description: e.target.value,
                              })
                            }
                            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-100 dark:placeholder:text-slate-500"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            placeholder="WA / Nota"
                            value={row.referenceNo}
                            onChange={(e) =>
                              updateBatchRow(row.key, {
                                referenceNo: e.target.value,
                              })
                            }
                            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-100 dark:placeholder:text-slate-500"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="number"
                            min="0"
                            step="100"
                            placeholder="0"
                            value={row.amount}
                            onChange={(e) =>
                              updateBatchRow(row.key, { amount: e.target.value })
                            }
                            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => duplicateBatchRow(row)}
                              className="press-effect rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200 cursor-pointer"
                              title="Duplikat baris"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeBatchRow(row.key)}
                              className="press-effect rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                              title="Hapus baris"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addBatchRow}
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Baris
                </Button>
                <Button type="submit" disabled={batchSubmitting}>
                  {batchSubmitting
                    ? "Menyimpan..."
                    : `Simpan Semua (${
                        batchRows.filter(
                          (r) => r.description.trim() || r.amount.trim()
                        ).length
                      } Baris)`}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filter Bar — Segmented Control Modern */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 dark:border-white/[0.07] dark:bg-[#151925]">
          {["SEMUA", "PROYEK", "OPERASIONAL_KANTOR", "PRIBADI_PRIVE"].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  if (cat === "PRIBADI_PRIVE") setIncludePrive(true);
                }}
                className={cn(
                  "press-effect rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer",
                  categoryFilter === cat
                    ? "bg-white text-slate-900 shadow-xs dark:bg-[#23293B] dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                )}
              >
                {cat === "SEMUA" ? "Semua" : CATEGORY_LABELS[cat]}
              </button>
            )
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includePrive}
            onChange={(e) => setIncludePrive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 bg-white text-blue-600 focus:ring-blue-500 dark:border-white/15 dark:bg-[#0D1017]"
          />
          Tampilkan Pribadi (Prive) untuk Rekonsiliasi Bank
        </label>
      </div>

      {/* Tabel / List Riwayat Transaksi */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {filteredTx.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada transaksi pada filter ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07] dark:bg-[#151925] dark:text-slate-400">
                    <th className="px-5 py-3.5">Tanggal</th>
                    <th className="px-4 py-3.5">Keterangan & Proyek</th>
                    <th className="px-3 py-3.5">Kategori</th>
                    <th className="px-5 py-3.5 text-right">Nominal</th>
                    <th className="px-4 py-3.5 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-white/[0.06]">
                  {filteredTx.map((tx) => (
                    <tr
                      key={tx.id}
                      className={cn(
                        "transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.025]",
                        tx.category === "PRIBADI_PRIVE" &&
                          "bg-purple-50/40 dark:bg-purple-500/[0.04]"
                      )}
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        <div className="font-medium">{formatDateID(tx.date)}</div>
                        {tx.referenceNo && (
                          <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {tx.referenceNo}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 min-w-[240px]">
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                              tx.type === "IN"
                                ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
                                : "bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
                            )}
                          >
                            {tx.type === "IN" ? (
                              <ArrowDownLeft className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {tx.description}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>
                                {tx.projectCode
                                  ? `${tx.projectCode} · ${tx.projectName}`
                                  : "Non-Proyek"}
                              </span>
                              {tx.source.startsWith("KASBON") && (
                                <span className="rounded-md border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                                  Auto Kasbon
                                </span>
                              )}
                              {tx.source === "IMPORT_EXCEL" && (
                                <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:text-blue-400">
                                  Import Excel
                                </span>
                              )}
                              {tx.bankReconciled && (
                                <span className="inline-flex items-center gap-0.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Cocok Bank
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {tx.category === "PROYEK" ? (
                          <Badge variant="info">Proyek</Badge>
                        ) : tx.category === "OPERASIONAL_KANTOR" ? (
                          <Badge variant="secondary">Operasional Kantor</Badge>
                        ) : (
                          <Badge className="border-purple-200/80 bg-purple-50 text-purple-700 dark:border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-300">
                            Pribadi (Prive)
                          </Badge>
                        )}
                      </td>
                      <td
                        className={cn(
                          "px-5 py-3.5 text-right font-mono text-xs font-semibold whitespace-nowrap",
                          tx.type === "IN"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {tx.type === "IN" ? "+" : "−"}
                        {formatIDR(tx.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {tx.source === "MANUAL" || tx.source === "IMPORT_EXCEL" ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(tx)}
                            className="press-effect rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 cursor-pointer"
                            aria-label="Hapus transaksi"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            Via Kasbon
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Input Transaksi Satuan */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Transaksi Kas"
        description="Pilih kategori Proyek, Operasional Kantor, atau Pribadi (Prive) agar laporan Laba Rugi tetap bersih."
      >
        <form onSubmit={handleSingleSubmit} className="space-y-4">
          {singleError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {singleError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tanggal *
              </label>
              <Input
                type="date"
                required
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Jenis Arus *
              </label>
              <select
                value={singleType}
                onChange={(e) => setSingleType(e.target.value as "IN" | "OUT")}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium"
              >
                <option value="OUT">Kas Keluar (Belanja / Biaya)</option>
                <option value="IN">Kas Masuk (Termin / Retensi)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Kategori Wajib *
            </label>
            <select
              value={singleCategory}
              onChange={(e) =>
                setSingleCategory(
                  e.target.value as
                    | "PROYEK"
                    | "OPERASIONAL_KANTOR"
                    | "PRIBADI_PRIVE"
                )
              }
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="PROYEK">Proyek (Masuk Laba Rugi Proyek)</option>
              <option value="OPERASIONAL_KANTOR">
                Operasional Kantor (Gaji, Listrik, Internet)
              </option>
              <option value="PRIBADI_PRIVE">
                Pribadi / Prive Owner (Otomatis Exclude Laba Rugi)
              </option>
            </select>
          </div>

          {singleCategory === "PROYEK" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Proyek Terkait *
              </label>
              <select
                required
                value={singleProjectId}
                onChange={(e) => setSingleProjectId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nominal (Rp) *
              </label>
              <Input
                required
                type="number"
                min="1"
                step="100"
                placeholder="1500000"
                value={singleAmount}
                onChange={(e) => setSingleAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                No. Nota / Bukti
              </label>
              <Input
                placeholder="INV / SP2D / WA"
                value={singleRef}
                onChange={(e) => setSingleRef(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Keterangan *
            </label>
            <Input
              required
              placeholder="Contoh: Beli semen 30 zak & batu split di TB Makmur"
              value={singleDesc}
              onChange={(e) => setSingleDesc(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={singleSubmitting}>
              {singleSubmitting ? "Menyimpan..." : "Simpan Transaksi"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
