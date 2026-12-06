"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Building2,
  MapPin,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Trash2,
} from "lucide-react";
import type { ProjectFinancialSummary } from "@/lib/calculations";
import { formatIDR, PROJECT_STATUS_LABELS, cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

const STATUS_TABS = ["SEMUA", "SURVEY", "BERJALAN", "RETENSI", "SELESAI"] as const;

export function ProjectsClient({
  initialProjects,
}: {
  initialProjects: ProjectFinancialSummary[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = React.useState<string>("SEMUA");
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Form state
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [agency, setAgency] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [contractValue, setContractValue] = React.useState("");
  const [status, setStatus] = React.useState("SURVEY");
  const [notes, setNotes] = React.useState("");

  const numericContract = Number(contractValue) || 0;
  const taxFeePreview = Math.round(numericContract * 0.01);
  const netContractPreview = numericContract - taxFeePreview;

  const filtered = initialProjects.filter((p) => {
    const matchStatus = statusFilter === "SEMUA" || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.agency.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name,
          agency,
          location,
          contractValue: numericContract,
          status,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal menambahkan proyek");
        setSubmitting(false);
        return;
      }
      setModalOpen(false);
      setCode("");
      setName("");
      setAgency("");
      setLocation("");
      setContractValue("");
      setStatus("SURVEY");
      setNotes("");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(projectId: string, projectName: string) {
    const ok = window.confirm(
      `Hapus proyek "${projectName}" beserta seluruh item RAB-nya?`
    );
    if (!ok) return;
    await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Master Proyek & RAB
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola kontrak PJU dinas, potongan konsultan pajak otomatis 1%, dan rincian RAB.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Proyek Baru
        </Button>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 dark:border-white/[0.07] dark:bg-[#151925]">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                "press-effect rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer",
                statusFilter === tab
                  ? "bg-white text-slate-900 shadow-xs dark:bg-[#23293B] dark:text-white"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              )}
            >
              {tab === "SEMUA" ? "Semua" : PROJECT_STATUS_LABELS[tab]}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari proyek / dinas..."
            className="pl-9 h-9"
          />
        </div>
      </div>

      {/* List Proyek */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Tidak ada proyek yang cocok dengan filter saat ini.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((p) => {
            const barClass =
              p.budgetHealth === "OVERBUDGET"
                ? "bg-rose-600"
                : p.budgetHealth === "WARNING"
                ? "bg-amber-500"
                : "bg-emerald-500";
            return (
              <Card key={p.id} className="overflow-hidden hover:border-slate-300 transition-colors">
                <CardContent className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          {p.code}
                        </span>
                        <Badge
                          variant={
                            p.status === "BERJALAN"
                              ? "info"
                              : p.status === "RETENSI"
                              ? "warning"
                              : p.status === "SELESAI"
                              ? "success"
                              : "secondary"
                          }
                        >
                          {PROJECT_STATUS_LABELS[p.status] ?? p.status}
                        </Badge>
                        {p.budgetHealth === "OVERBUDGET" ? (
                          <Badge variant="danger" className="gap-1">
                            <XCircle className="h-3 w-3" /> Overbudget
                          </Badge>
                        ) : p.budgetHealth === "WARNING" ? (
                          <Badge variant="warning" className="gap-1">
                            <AlertTriangle className="h-3 w-3" /> Dekat Pagu
                          </Badge>
                        ) : (
                          <Badge variant="success" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Aman
                          </Badge>
                        )}
                      </div>
                      <h2 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                        {p.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" /> {p.agency}
                        </span>
                        {p.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" /> {p.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Ringkasan Angka */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 text-xs tabular-nums dark:border-white/[0.06] dark:bg-[#161A26]">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Kontrak Bersih</p>
                      <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                        {formatIDR(p.netContractValue, true)}
                      </p>
                      <p className="text-[10px] text-rose-600 dark:text-rose-400">
                        Pajak 1%: -{formatIDR(p.taxConsultantFee, true)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Beban Aktual</p>
                      <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                        {formatIDR(p.totalActualCost, true)}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Pagu RAB: {formatIDR(p.rabBudgetTotal, true)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Est. Laba</p>
                      <p
                        className={cn(
                          "mt-0.5 font-bold",
                          p.estimatedNetProfit >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {formatIDR(p.estimatedNetProfit, true)}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Margin {p.profitMarginPct.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  {/* Progress Budget */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Pemakaian Budget</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {p.budgetUsagePct.toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={p.budgetUsagePct} indicatorClassName={barClass} />
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.name)}
                      className="press-effect inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </button>
                    <Link
                      href={`/proyek/${p.id}`}
                      className="press-effect inline-flex items-center gap-1.5 rounded-xl bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-500/20 dark:text-blue-400 transition-colors"
                    >
                      Kelola RAB & Laba Rugi <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Proyek */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tambah Proyek PJU Baru"
        description="Potongan biaya konsultan pajak 1% akan dihitung otomatis dari nilai kontrak."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Kode Proyek *
              </label>
              <Input
                required
                placeholder="PJU-2026-005"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Status Proyek
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                <option value="SURVEY">Survey</option>
                <option value="BERJALAN">Berjalan</option>
                <option value="RETENSI">Retensi</option>
                <option value="SELESAI">Selesai</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Paket Pekerjaan / Proyek *
            </label>
            <Input
              required
              placeholder="Pemasangan PJU LED Ruas Jl. Merdeka (30 Titik)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Instansi Dinas *
              </label>
              <Input
                required
                placeholder="Dinas Perhubungan Kota..."
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Lokasi Pemasangan
              </label>
              <Input
                placeholder="Kec. Coblong"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nilai Kontrak Bruto (Rp) *
            </label>
            <Input
              required
              type="number"
              min="1"
              step="1000"
              placeholder="350000000"
              value={contractValue}
              onChange={(e) => setContractValue(e.target.value)}
            />
            {numericContract > 0 && (
              <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50/70 p-2.5 text-xs space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Potongan Konsultan Pajak (1% otomatis):</span>
                  <span className="font-semibold text-rose-600">
                    - {formatIDR(taxFeePreview)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-slate-900 border-t border-blue-200/70 pt-1">
                  <span>Nilai Kontrak Bersih:</span>
                  <span>{formatIDR(netContractPreview)}</span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Catatan
            </label>
            <Input
              placeholder="Keterangan termin, jadwal survey, dll."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan Proyek"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
