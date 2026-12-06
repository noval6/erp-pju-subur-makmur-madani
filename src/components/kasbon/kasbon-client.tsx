"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  HardHat,
  Plus,
  Receipt,
  Banknote,
  RotateCcw,
  UserPlus,
  Trash2,
  Phone,
} from "lucide-react";
import { formatIDR, formatDateID, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";

export interface MandorSummaryDTO {
  id: string;
  name: string;
  phone: string | null;
  totalCair: number;
  totalNota: number;
  totalKembali: number;
  outstandingBalance: number;
}

export interface KasbonEntryDTO {
  id: string;
  date: string;
  entryType: string;
  amount: number;
  description: string;
  receiptRef: string | null;
  mandorId: string;
  mandorName: string;
  projectId: string;
  projectCode: string;
  projectName: string;
}

export interface SimpleProject {
  id: string;
  code: string;
  name: string;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function KasbonClient({
  mandors,
  entries,
  projects,
}: {
  mandors: MandorSummaryDTO[];
  entries: KasbonEntryDTO[];
  projects: SimpleProject[];
}) {
  const router = useRouter();
  const [selectedMandorFilter, setSelectedMandorFilter] = React.useState("SEMUA");

  // Modal Transaksi Kasbon (CAIR | LAPORAN_NOTA | KEMBALI_KAS)
  const [txModalOpen, setTxModalOpen] = React.useState(false);
  const [entryType, setEntryType] = React.useState<
    "CAIR" | "LAPORAN_NOTA" | "KEMBALI_KAS"
  >("CAIR");
  const [mandorId, setMandorId] = React.useState(mandors[0]?.id ?? "");
  const [projectId, setProjectId] = React.useState(projects[0]?.id ?? "");
  const [date, setDate] = React.useState(todayISO());
  const [amount, setAmount] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [receiptRef, setReceiptRef] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Modal Tambah Mandor
  const [mandorModalOpen, setMandorModalOpen] = React.useState(false);
  const [newMandorName, setNewMandorName] = React.useState("");
  const [newMandorPhone, setNewMandorPhone] = React.useState("");
  const [savingMandor, setSavingMandor] = React.useState(false);

  const totalOutstanding = mandors.reduce(
    (sum, m) => sum + Math.max(0, m.outstandingBalance),
    0
  );

  const filteredEntries = entries.filter(
    (e) => selectedMandorFilter === "SEMUA" || e.mandorId === selectedMandorFilter
  );

  function openTxModal(
    type: "CAIR" | "LAPORAN_NOTA" | "KEMBALI_KAS",
    presetMandorId?: string
  ) {
    setEntryType(type);
    if (presetMandorId) setMandorId(presetMandorId);
    else if (!mandorId && mandors[0]) setMandorId(mandors[0].id);
    setError(null);
    setAmount("");
    setDescription("");
    setReceiptRef("");
    setTxModalOpen(true);
  }

  async function handleSubmitTx(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const role =
        (typeof window !== "undefined" &&
          (window.localStorage.getItem("pju_erp_role") as "OWNER" | "ADMIN")) ||
        "ADMIN";

      const res = await fetch("/api/kasbon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mandorId,
          projectId,
          date,
          entryType,
          amount: Number(amount),
          description,
          receiptRef,
          createdBy: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan entri kasbon");
        return;
      }
      setTxModalOpen(false);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddMandor(e: React.FormEvent) {
    e.preventDefault();
    setSavingMandor(true);
    try {
      const res = await fetch("/api/mandors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newMandorName,
          phone: newMandorPhone,
        }),
      });
      if (res.ok) {
        setMandorModalOpen(false);
        setNewMandorName("");
        setNewMandorPhone("");
        router.refresh();
      }
    } finally {
      setSavingMandor(false);
    }
  }

  async function handleDeleteEntry(entry: KasbonEntryDTO) {
    if (
      !window.confirm(
        `Hapus catatan ${entry.entryType} "${entry.description}" (${formatIDR(
          entry.amount
        )})?`
      )
    )
      return;
    await fetch(`/api/kasbon/${entry.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Kasbon & Laporan Mandor
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau utang pertanggungjawaban mandor secara real-time, tanpa catatan tercecer di WA.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMandorModalOpen(true)}
          >
            <UserPlus className="h-4 w-4" />
            Mandor Baru
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => openTxModal("LAPORAN_NOTA")}
          >
            <Receipt className="h-4 w-4" />
            Input Nota Mandor
          </Button>
          <Button size="sm" onClick={() => openTxModal("CAIR")}>
            <Banknote className="h-4 w-4" />
            Cairkan Kasbon
          </Button>
        </div>
      </div>

      {/* Ringkasan Total Sisa Kasbon */}
      <Card>
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <HardHat className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Sisa Kasbon Mandor Belum Dipertanggungjawabkan
              </p>
              <p className="text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
                {formatIDR(totalOutstanding)}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            Saat <strong className="text-slate-700 dark:text-slate-200">Cairkan Kasbon</strong>, kas proyek otomatis berkurang. Saat <strong className="text-slate-700 dark:text-slate-200">Input Nota</strong>, saldo kasbon terpotong & masuk beban modal proyek.
          </div>
        </CardContent>
      </Card>

      {/* Kartu Saldo per Mandor */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {mandors.map((m) => (
          <Card key={m.id} className="overflow-hidden">
            <CardContent className="p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {m.name}
                  </h2>
                  {m.phone && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Phone className="h-3 w-3" /> {m.phone}
                    </p>
                  )}
                </div>
                <Badge
                  variant={m.outstandingBalance > 0 ? "warning" : "success"}
                >
                  {m.outstandingBalance > 0 ? "Kasbon Aktif" : "Lunas"}
                </Badge>
              </div>

              <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 flex items-center justify-between dark:border-white/[0.06] dark:bg-[#161A26]">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Sisa Utang Pertanggungjawaban
                </span>
                <span
                  className={cn(
                    "text-lg font-bold font-mono tabular-nums",
                    m.outstandingBalance > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  )}
                >
                  {formatIDR(Math.max(0, m.outstandingBalance))}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
                <div className="rounded-xl border border-slate-200/70 py-2 px-1 dark:border-white/[0.06] dark:bg-[#141824]">
                  <div className="text-slate-400">Total Cair</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                    {formatIDR(m.totalCair, true)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/70 py-2 px-1 dark:border-white/[0.06] dark:bg-[#141824]">
                  <div className="text-slate-400">Total Nota</div>
                  <div className="font-semibold text-blue-600 dark:text-blue-400">
                    {formatIDR(m.totalNota, true)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/70 py-2 px-1 dark:border-white/[0.06] dark:bg-[#141824]">
                  <div className="text-slate-400">Kembali Kas</div>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatIDR(m.totalKembali, true)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => openTxModal("CAIR", m.id)}
                >
                  <Plus className="h-3.5 w-3.5" /> Cairkan
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  className="flex-1"
                  onClick={() => openTxModal("LAPORAN_NOTA", m.id)}
                >
                  <Receipt className="h-3.5 w-3.5" /> Input Nota
                </Button>
                {m.outstandingBalance > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openTxModal("KEMBALI_KAS", m.id)}
                    title="Pengembalian sisa kasbon ke kas perusahaan"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Riwayat Mutasi Kasbon */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4 dark:border-white/[0.07]">
          <div>
            <CardTitle className="text-base sm:text-lg">
              Riwayat Kasbon & Nota Belanja Lapangan
            </CardTitle>
            <CardDescription>
              Setiap nota belanja otomatis menambah beban modal pada proyek terkait.
            </CardDescription>
          </div>
          <select
            value={selectedMandorFilter}
            onChange={(e) => setSelectedMandorFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-200"
          >
            <option value="SEMUA">Semua Mandor</option>
            {mandors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </CardHeader>
        <CardContent className="p-0">
          {filteredEntries.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada mutasi kasbon.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07] dark:bg-[#151925] dark:text-slate-400">
                    <th className="px-5 py-3.5">Tanggal</th>
                    <th className="px-4 py-3.5">Mandor & Proyek</th>
                    <th className="px-3 py-3.5">Jenis</th>
                    <th className="px-4 py-3.5">Keterangan / Nota</th>
                    <th className="px-5 py-3.5 text-right">Nominal</th>
                    <th className="px-4 py-3.5 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-white/[0.06]">
                  {filteredEntries.map((e) => (
                    <tr
                      key={e.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        <div>{formatDateID(e.date)}</div>
                        {e.receiptRef && (
                          <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                            {e.receiptRef}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {e.mandorName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {e.projectCode} · {e.projectName}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {e.entryType === "CAIR" ? (
                          <Badge variant="warning">Cair Kasbon</Badge>
                        ) : e.entryType === "LAPORAN_NOTA" ? (
                          <Badge variant="info">Laporan Nota</Badge>
                        ) : (
                          <Badge variant="success">Kembali Kas</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 min-w-[200px]">
                        {e.description}
                      </td>
                      <td
                        className={cn(
                          "px-5 py-3.5 text-right font-mono text-xs font-semibold whitespace-nowrap",
                          e.entryType === "CAIR"
                            ? "text-amber-600 dark:text-amber-400"
                            : e.entryType === "LAPORAN_NOTA"
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        )}
                      >
                        {e.entryType === "CAIR" ? "+" : "−"}
                        {formatIDR(e.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(e)}
                          className="press-effect rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          aria-label="Hapus entri kasbon"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Cairkan / Input Nota / Kembalikan Kasbon */}
      <Dialog
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={
          entryType === "CAIR"
            ? "Cairkan Kasbon ke Mandor"
            : entryType === "LAPORAN_NOTA"
            ? "Input Cepat Laporan Nota Mandor"
            : "Pengembalian Sisa Kasbon"
        }
        description={
          entryType === "CAIR"
            ? "Otomatis mengurangi Saldo Kas Proyek dan menambah saldo utang pertanggungjawaban mandor."
            : entryType === "LAPORAN_NOTA"
            ? "Otomatis memotong saldo utang mandor dan mencatat nilai nota sebagai beban modal proyek."
            : "Otomatis memotong saldo utang mandor dan mengembalikan dana ke Saldo Kas Proyek."
        }
      >
        <form onSubmit={handleSubmitTx} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {/* Switcher tipe */}
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
            {(
              [
                ["CAIR", "Cair Kasbon"],
                ["LAPORAN_NOTA", "Laporan Nota"],
                ["KEMBALI_KAS", "Kembali Kas"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setEntryType(val)}
                className={cn(
                  "rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  entryType === val
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Mandor *
              </label>
              <select
                required
                value={mandorId}
                onChange={(e) => setMandorId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                {mandors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (Sisa: {formatIDR(Math.max(0, m.outstandingBalance), true)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tanggal *
              </label>
              <Input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Proyek Terkait *
            </label>
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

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
                placeholder="2500000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                No. Nota / Ref WA
              </label>
              <Input
                placeholder="WA-NOTA-01 / KSB-03"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Keterangan *
            </label>
            <Input
              required
              placeholder={
                entryType === "LAPORAN_NOTA"
                  ? "Contoh: Beli semen 20 zak, konsumsi 5 tukang, bensin genset"
                  : "Contoh: Kasbon upah galian & operasional minggu ke-3"
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTxModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Tambah Mandor */}
      <Dialog
        open={mandorModalOpen}
        onClose={() => setMandorModalOpen(false)}
        title="Tambah Mandor Lapangan"
      >
        <form onSubmit={handleAddMandor} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Mandor / Tim *
            </label>
            <Input
              required
              placeholder="Contoh: Mang Ujang (Tim Cor Pondasi)"
              value={newMandorName}
              onChange={(e) => setNewMandorName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              No. HP / WhatsApp
            </label>
            <Input
              placeholder="0812-xxxx-xxxx"
              value={newMandorPhone}
              onChange={(e) => setNewMandorPhone(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMandorModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={savingMandor}>
              {savingMandor ? "Menyimpan..." : "Simpan Mandor"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
