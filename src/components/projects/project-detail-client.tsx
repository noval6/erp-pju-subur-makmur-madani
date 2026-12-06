"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Plus,
  Save,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { ProjectFinancialSummary } from "@/lib/calculations";
import { formatIDR, formatNumber, PROJECT_STATUS_LABELS, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

export interface RabItemDTO {
  id: string;
  itemName: string;
  category: string;
  unit: string;
  contractQty: number;
  unitCost: number;
  actualQty: number;
  notes: string | null;
}

export function ProjectDetailClient({
  project,
  rabItems,
}: {
  project: ProjectFinancialSummary;
  rabItems: RabItemDTO[];
}) {
  const router = useRouter();
  const [status, setStatus] = React.useState(project.status);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);

  // Inline actualQty draft map
  const [actualDrafts, setActualDrafts] = React.useState<Record<string, string>>(
    () =>
      Object.fromEntries(rabItems.map((i) => [i.id, String(i.actualQty)]))
  );
  const [savingRabId, setSavingRabId] = React.useState<string | null>(null);

  // Modal tambah item RAB
  const [addOpen, setAddOpen] = React.useState(false);
  const [itemName, setItemName] = React.useState("");
  const [category, setCategory] = React.useState("MATERIAL");
  const [unit, setUnit] = React.useState("unit");
  const [contractQty, setContractQty] = React.useState("");
  const [unitCost, setUnitCost] = React.useState("");
  const [actualQty, setActualQty] = React.useState("0");
  const [notes, setNotes] = React.useState("");
  const [submittingRab, setSubmittingRab] = React.useState(false);

  React.useEffect(() => {
    setActualDrafts(
      Object.fromEntries(rabItems.map((i) => [i.id, String(i.actualQty)]))
    );
  }, [rabItems]);

  async function handleStatusChange(nextStatus: string) {
    setStatus(nextStatus);
    setUpdatingStatus(true);
    try {
      await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      router.refresh();
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleSaveActualQty(rabId: string) {
    const val = Number(actualDrafts[rabId]);
    if (Number.isNaN(val) || val < 0) return;
    setSavingRabId(rabId);
    try {
      await fetch(`/api/rab/${rabId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actualQty: val }),
      });
      router.refresh();
    } finally {
      setSavingRabId(null);
    }
  }

  async function handleAddRabItem(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingRab(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/rab`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemName,
          category,
          unit,
          contractQty: Number(contractQty),
          unitCost: Number(unitCost),
          actualQty: Number(actualQty) || 0,
          notes,
        }),
      });
      if (res.ok) {
        setAddOpen(false);
        setItemName("");
        setCategory("MATERIAL");
        setUnit("unit");
        setContractQty("");
        setUnitCost("");
        setActualQty("0");
        setNotes("");
        router.refresh();
      }
    } finally {
      setSubmittingRab(false);
    }
  }

  async function handleDeleteRab(rabId: string, name: string) {
    if (!window.confirm(`Hapus item RAB "${name}"?`)) return;
    await fetch(`/api/rab/${rabId}`, { method: "DELETE" });
    router.refresh();
  }

  const barClass =
    project.budgetHealth === "OVERBUDGET"
      ? "bg-rose-600"
      : project.budgetHealth === "WARNING"
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="space-y-3">
        <Link
          href="/proyek"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Proyek
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-semibold text-slate-500">
                {project.code}
              </span>
              {project.budgetHealth === "OVERBUDGET" ? (
                <Badge variant="danger" className="gap-1">
                  <XCircle className="h-3 w-3" /> Overbudget
                </Badge>
              ) : project.budgetHealth === "WARNING" ? (
                <Badge variant="warning" className="gap-1">
                  <AlertTriangle className="h-3 w-3" /> Mendekati Pagu
                </Badge>
              ) : (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Budget Aman
                </Badge>
              )}
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {project.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" /> {project.agency}
              </span>
              {project.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {project.location}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500">Status:</label>
            <select
              value={status}
              disabled={updatingStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              {(["SURVEY", "BERJALAN", "RETENSI", "SELESAI"] as const).map((s) => (
                <option key={s} value={s}>
                  {PROJECT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Ringkasan Laba Rugi Real-Time Proyek */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Nilai Kontrak Bruto</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {formatIDR(project.contractValue)}
            </p>
            <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
              Konsultan Pajak 1%: -{formatIDR(project.taxConsultantFee)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Nilai Kontrak Bersih</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {formatIDR(project.netContractValue)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Termin masuk: {formatIDR(project.cashInTotal, true)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Beban Modal Aktual</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {formatIDR(project.totalActualCost)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Kas {formatIDR(project.directCashOutTotal, true)} · Nota{" "}
              {formatIDR(project.mandorNotaTotal, true)} · Gudang{" "}
              {formatIDR(project.inventoryNetCost, true)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Estimasi Laba Bersih
            </p>
            <p
              className={cn(
                "mt-1 text-base sm:text-lg font-bold tabular-nums",
                project.estimatedNetProfit >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              )}
            >
              {formatIDR(project.estimatedNetProfit)}
            </p>
            <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Margin Bersih: {project.profitMarginPct.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bar Progres Budget */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Realisasi Beban Aktual vs Pagu RAB ({formatIDR(project.budgetBase)})
            </span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {project.budgetUsagePct.toFixed(1)}% terpakai
            </span>
          </div>
          <Progress value={project.budgetUsagePct} indicatorClassName={barClass} />
        </CardContent>
      </Card>

      {/* Tabel RAB Item */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4 dark:border-white/[0.07]">
          <div>
            <CardTitle className="text-base sm:text-lg">
              Rincian RAB & Deteksi Kerja Tambah/Kurang
            </CardTitle>
            <CardDescription className="mt-0.5">
              Ubah kolom <strong className="text-slate-700 dark:text-slate-200">Qty Aktual</strong> sesuai progres lapangan untuk mendeteksi selisih volume otomatis.
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Tambah Item RAB
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {rabItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada item RAB pada proyek ini. Klik &ldquo;Tambah Item RAB&rdquo; untuk mulai menyusun pagu modal.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07] dark:bg-[#151925] dark:text-slate-400">
                    <th className="px-5 py-3.5">Material / Jasa</th>
                    <th className="px-3 py-3.5 text-right">Qty Kontrak</th>
                    <th className="px-3 py-3.5 text-right">Harga Modal</th>
                    <th className="px-3 py-3.5 text-right">Pagu RAB</th>
                    <th className="px-3 py-3.5 text-center">Qty Aktual Terpasang</th>
                    <th className="px-3 py-3.5 text-center">Selisih</th>
                    <th className="px-3 py-3.5 text-right">Nilai Aktual</th>
                    <th className="px-4 py-3.5 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-white/[0.06]">
                  {rabItems.map((item) => {
                    const draftNum = Number(actualDrafts[item.id] ?? item.actualQty);
                    const isDirty = draftNum !== item.actualQty;
                    const diff = item.actualQty - item.contractQty;
                    const pagu = item.contractQty * item.unitCost;
                    const actualVal = item.actualQty * item.unitCost;

                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.025]"
                      >
                        <td className="px-5 py-3.5 min-w-[220px]">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {item.itemName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                              {item.category}
                            </span>
                            {item.notes && (
                              <span className="truncate max-w-[240px]">
                                {item.notes}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatNumber(item.contractQty)} {item.unit}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatIDR(item.unitCost)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatIDR(pagu)}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center justify-center gap-1.5">
                            <Input
                              type="number"
                              min="0"
                              step="any"
                              value={actualDrafts[item.id] ?? ""}
                              onChange={(e) =>
                                setActualDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              className="h-8 w-20 text-right font-mono text-xs px-2"
                            />
                            <button
                              type="button"
                              disabled={!isDirty || savingRabId === item.id}
                              onClick={() => handleSaveActualQty(item.id)}
                              className={cn(
                                "press-effect inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold cursor-pointer",
                                isDirty
                                  ? "bg-blue-600 text-white hover:bg-blue-500"
                                  : "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-600 cursor-not-allowed"
                              )}
                              title="Simpan Qty Aktual"
                            >
                              <Save className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-center whitespace-nowrap">
                          {diff > 0 ? (
                            <Badge variant="danger">
                              +{formatNumber(diff)} {item.unit} (Tambah)
                            </Badge>
                          ) : diff < 0 ? (
                            <Badge variant="info">
                              {formatNumber(diff)} {item.unit}
                            </Badge>
                          ) : (
                            <Badge variant="success">Sesuai</Badge>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatIDR(actualVal)}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteRab(item.id, item.itemName)}
                            className="press-effect rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            aria-label="Hapus item RAB"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200/80 bg-slate-50/80 font-semibold text-xs tabular-nums dark:border-white/[0.07] dark:bg-[#151925]">
                    <td colSpan={3} className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                      TOTAL RAB ({rabItems.length} Item)
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-slate-900 dark:text-white">
                      {formatIDR(project.rabBudgetTotal)}
                    </td>
                    <td colSpan={2}></td>
                    <td className="px-3 py-3.5 text-right font-mono text-slate-900 dark:text-white">
                      {formatIDR(project.rabActualTotal)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Tambah Item RAB */}
      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Item RAB"
        description="Masukkan material atau jasa PJU sesuai kontrak untuk pemantauan pagu modal."
      >
        <form onSubmit={handleAddRabItem} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Material / Jasa *
            </label>
            <Input
              required
              placeholder="Contoh: Lampu PJU LED 120W / Jasa Erection Tiang"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="MATERIAL">Material</option>
                <option value="JASA">Jasa / Upah</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Satuan *
              </label>
              <Input
                required
                placeholder="btg / unit / m / set / titik"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Qty Kontrak *
              </label>
              <Input
                required
                type="number"
                min="0.01"
                step="any"
                placeholder="40"
                value={contractQty}
                onChange={(e) => setContractQty(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Harga Modal (Rp) *
              </label>
              <Input
                required
                type="number"
                min="0"
                step="100"
                placeholder="2650000"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Qty Aktual
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={actualQty}
                onChange={(e) => setActualQty(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Catatan (opsional)
            </label>
            <Input
              placeholder="Misal: spesifikasi merk atau catatan lapangan"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submittingRab}>
              {submittingRab ? "Menyimpan..." : "Simpan Item RAB"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
