"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Plus,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  RotateCcw,
  AlertTriangle,
  Printer,
  Trash2,
} from "lucide-react";
import { formatIDR, formatNumber, formatDateID, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";

export interface InventoryItemDTO {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  stockQty: number;
  avgUnitCost: number;
  minStock: number;
}

export interface StockMovementDTO {
  id: string;
  date: string;
  movementType: string;
  qty: number;
  unitCost: number;
  totalCost: number;
  suratJalanNo: string | null;
  supplierName: string | null;
  driverName: string | null;
  receiverName: string | null;
  notes: string | null;
  itemName: string;
  itemSku: string;
  itemUnit: string;
  fromProjectCode: string | null;
  fromProjectName: string | null;
  toProjectCode: string | null;
  toProjectName: string | null;
}

export interface SimpleProject {
  id: string;
  code: string;
  name: string;
}

type MovementType =
  | "MASUK_SUPPLIER"
  | "KELUAR_PROYEK"
  | "PINJAM_ANTAR_PROYEK"
  | "RETUR";

const MOVEMENT_LABELS: Record<string, string> = {
  MASUK_SUPPLIER: "Masuk Supplier",
  KELUAR_PROYEK: "Keluar ke Proyek",
  PINJAM_ANTAR_PROYEK: "Pinjam Antar Proyek",
  RETUR: "Retur ke Gudang",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function GudangClient({
  items,
  movements,
  projects,
}: {
  items: InventoryItemDTO[];
  movements: StockMovementDTO[];
  projects: SimpleProject[];
}) {
  const router = useRouter();
  const [movementFilter, setMovementFilter] = React.useState("SEMUA");

  // Modal Tambah Barang Baru
  const [itemModalOpen, setItemModalOpen] = React.useState(false);
  const [sku, setSku] = React.useState("");
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("LAMPU_LED");
  const [unit, setUnit] = React.useState("unit");
  const [stockQty, setStockQty] = React.useState("0");
  const [avgUnitCost, setAvgUnitCost] = React.useState("");
  const [minStock, setMinStock] = React.useState("5");
  const [itemError, setItemError] = React.useState<string | null>(null);
  const [savingItem, setSavingItem] = React.useState(false);

  // Modal Mutasi Barang
  const [moveModalOpen, setMoveModalOpen] = React.useState(false);
  const [movementType, setMovementType] =
    React.useState<MovementType>("KELUAR_PROYEK");
  const [moveDate, setMoveDate] = React.useState(todayISO());
  const [selectedItemId, setSelectedItemId] = React.useState(items[0]?.id ?? "");
  const [qty, setQty] = React.useState("");
  const [unitCost, setUnitCost] = React.useState("");
  const [fromProjectId, setFromProjectId] = React.useState(projects[0]?.id ?? "");
  const [toProjectId, setToProjectId] = React.useState(
    projects[1]?.id ?? projects[0]?.id ?? ""
  );
  const [suratJalanNo, setSuratJalanNo] = React.useState("");
  const [supplierName, setSupplierName] = React.useState("");
  const [driverName, setDriverName] = React.useState("");
  const [receiverName, setReceiverName] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [moveError, setMoveError] = React.useState<string | null>(null);
  const [savingMove, setSavingMove] = React.useState(false);

  const selectedItem = items.find((i) => i.id === selectedItemId);

  const totalInventoryValue = items.reduce(
    (sum, i) => sum + i.stockQty * i.avgUnitCost,
    0
  );
  const lowStockCount = items.filter((i) => i.stockQty <= i.minStock).length;

  const filteredMovements = movements.filter(
    (m) => movementFilter === "SEMUA" || m.movementType === movementFilter
  );

  function openMovementModal(type: MovementType, presetItemId?: string) {
    setMovementType(type);
    const targetItemId = presetItemId ?? selectedItemId ?? items[0]?.id ?? "";
    setSelectedItemId(targetItemId);
    const found = items.find((i) => i.id === targetItemId);
    setUnitCost(found ? String(found.avgUnitCost) : "");
    setQty("");
    setSuratJalanNo("");
    setSupplierName("");
    setDriverName("");
    setReceiverName("");
    setNotes("");
    setMoveError(null);
    setMoveModalOpen(true);
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    setSavingItem(true);
    setItemError(null);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku,
          name,
          category,
          unit,
          stockQty: Number(stockQty) || 0,
          avgUnitCost: Number(avgUnitCost) || 0,
          minStock: Number(minStock) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setItemError(json.error ?? "Gagal menambahkan barang");
        return;
      }
      setItemModalOpen(false);
      setSku("");
      setName("");
      setStockQty("0");
      setAvgUnitCost("");
      router.refresh();
    } catch {
      setItemError("Terjadi kesalahan jaringan");
    } finally {
      setSavingItem(false);
    }
  }

  async function handleCreateMovement(e: React.FormEvent) {
    e.preventDefault();
    setSavingMove(true);
    setMoveError(null);
    try {
      const res = await fetch("/api/stock-movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: moveDate,
          itemId: selectedItemId,
          movementType,
          qty: Number(qty),
          unitCost: Number(unitCost) || selectedItem?.avgUnitCost || 0,
          fromProjectId:
            movementType === "PINJAM_ANTAR_PROYEK" || movementType === "RETUR"
              ? fromProjectId
              : null,
          toProjectId:
            movementType === "KELUAR_PROYEK" ||
            movementType === "PINJAM_ANTAR_PROYEK"
              ? toProjectId
              : null,
          suratJalanNo,
          supplierName,
          driverName,
          receiverName,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMoveError(json.error ?? "Gagal mencatat mutasi barang");
        return;
      }
      setMoveModalOpen(false);
      router.refresh();
    } catch {
      setMoveError("Terjadi kesalahan jaringan");
    } finally {
      setSavingMove(false);
    }
  }

  async function handleDeleteMovement(m: StockMovementDTO) {
    if (
      !window.confirm(
        `Hapus mutasi ${MOVEMENT_LABELS[m.movementType]} (${m.qty} ${m.itemUnit} ${m.itemName})? Stok gudang akan disesuaikan kembali.`
      )
    )
      return;
    await fetch(`/api/stock-movements/${m.id}`, { method: "DELETE" });
    router.refresh();
  }

  const previewTotalCost =
    (Number(qty) || 0) * (Number(unitCost) || selectedItem?.avgUnitCost || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Gudang Material PJU & Mutasi Barang
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau stok tiang, lampu LED, kabel & angkur, catat pinjam antar proyek otomatis, dan cetak Surat Jalan.
          </p>
        </div>
        <Button onClick={() => setItemModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Barang Gudang Baru
        </Button>
      </div>

      {/* 3 Kartu Ringkasan Gudang */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="card-interactive">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Nilai Aset Gudang
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Package className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
              {formatIDR(totalInventoryValue)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              {items.length} SKU material PJU terdaftar
            </p>
          </CardContent>
        </Card>

        <Card className="card-interactive">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Peringatan Stok Menipis
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
              {lowStockCount} SKU
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              {lowStockCount > 0
                ? "Segera lakukan pembelian ke supplier."
                : "Semua stok material masih aman."}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900 text-white dark:border-white/[0.08] dark:bg-[#151A28]">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-300">
              Aksi Mutasi Cepat
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openMovementModal("KELUAR_PROYEK")}
                className="press-effect flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <ArrowUpFromLine className="h-3.5 w-3.5" /> Keluar Proyek
              </button>
              <button
                type="button"
                onClick={() => openMovementModal("PINJAM_ANTAR_PROYEK")}
                className="press-effect flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-2.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" /> Pinjam Proyek
              </button>
              <button
                type="button"
                onClick={() => openMovementModal("MASUK_SUPPLIER")}
                className="press-effect flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" /> Masuk Supplier
              </button>
              <button
                type="button"
                onClick={() => openMovementModal("RETUR")}
                className="press-effect flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retur
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabel Stok Material PJU */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-white/[0.07]">
          <CardTitle className="text-base sm:text-lg">
            Stok Material Gudang PJU
          </CardTitle>
          <CardDescription>
            Harga modal satuan otomatis diperbarui saat barang masuk dari supplier.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07] dark:bg-[#151925] dark:text-slate-400">
                  <th className="px-5 py-3.5">SKU & Nama Material</th>
                  <th className="px-3 py-3.5">Kategori</th>
                  <th className="px-3 py-3.5 text-right">Stok Saat Ini</th>
                  <th className="px-3 py-3.5 text-right">Harga Modal / Satuan</th>
                  <th className="px-3 py-3.5 text-right">Total Nilai</th>
                  <th className="px-5 py-3.5 text-right">Mutasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-white/[0.06]">
                {items.map((item) => {
                  const isLow = item.stockQty <= item.minStock;
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {item.sku} · Min stok: {formatNumber(item.minStock)}{" "}
                          {item.unit}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <Badge variant="secondary">{item.category}</Badge>
                      </td>
                      <td className="px-3 py-3.5 text-right whitespace-nowrap">
                        <span
                          className={cn(
                            "font-mono text-sm font-bold",
                            isLow
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-slate-900 dark:text-white"
                          )}
                        >
                          {formatNumber(item.stockQty)} {item.unit}
                        </span>
                        {isLow && (
                          <div className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                            Stok menipis!
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatIDR(item.avgUnitCost)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatIDR(item.stockQty * item.avgUnitCost)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            openMovementModal("KELUAR_PROYEK", item.id)
                          }
                        >
                          Kirim / Mutasi
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Riwayat Mutasi Barang & Cetak Surat Jalan */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4 dark:border-white/[0.07]">
          <div>
            <CardTitle className="text-base sm:text-lg">
              Riwayat Mutasi & Cetak Surat Jalan
            </CardTitle>
            <CardDescription>
              Pinjam Antar Proyek otomatis memindahkan beban modal dari Proyek A ke Proyek B secara real-time.
            </CardDescription>
          </div>
          <select
            value={movementFilter}
            onChange={(e) => setMovementFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-[#0D1017] dark:text-slate-200"
          >
            <option value="SEMUA">Semua Mutasi</option>
            <option value="MASUK_SUPPLIER">Masuk Supplier</option>
            <option value="KELUAR_PROYEK">Keluar ke Proyek</option>
            <option value="PINJAM_ANTAR_PROYEK">Pinjam Antar Proyek</option>
            <option value="RETUR">Retur ke Gudang</option>
          </select>
        </CardHeader>
        <CardContent className="p-0">
          {filteredMovements.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada riwayat mutasi barang.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07] dark:bg-[#151925] dark:text-slate-400">
                    <th className="px-5 py-3.5">Tanggal / No. SJ</th>
                    <th className="px-3 py-3.5">Tipe Mutasi</th>
                    <th className="px-4 py-3.5">Material & Rute Proyek</th>
                    <th className="px-3 py-3.5 text-right">Qty</th>
                    <th className="px-3 py-3.5 text-right">Nilai Beban</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-white/[0.06]">
                  {filteredMovements.map((m) => (
                    <tr
                      key={m.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        <div>{formatDateID(m.date)}</div>
                        {m.suratJalanNo && (
                          <div className="font-mono text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                            {m.suratJalanNo}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {m.movementType === "MASUK_SUPPLIER" ? (
                          <Badge variant="success">Masuk Supplier</Badge>
                        ) : m.movementType === "KELUAR_PROYEK" ? (
                          <Badge variant="info">Keluar Proyek</Badge>
                        ) : m.movementType === "PINJAM_ANTAR_PROYEK" ? (
                          <Badge variant="warning">Pinjam Proyek</Badge>
                        ) : (
                          <Badge variant="secondary">Retur</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 min-w-[240px]">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {m.itemName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {m.movementType === "MASUK_SUPPLIER" && (
                            <>Supplier: {m.supplierName || "-"}</>
                          )}
                          {m.movementType === "KELUAR_PROYEK" && (
                            <>
                              Gudang → <strong className="text-slate-700 dark:text-slate-200">{m.toProjectCode}</strong> (
                              {m.toProjectName})
                            </>
                          )}
                          {m.movementType === "PINJAM_ANTAR_PROYEK" && (
                            <>
                              <strong className="text-slate-700 dark:text-slate-200">{m.fromProjectCode}</strong> (−beban) →{" "}
                              <strong className="text-slate-700 dark:text-slate-200">{m.toProjectCode}</strong> (+beban)
                            </>
                          )}
                          {m.movementType === "RETUR" && (
                            <>
                              <strong className="text-slate-700 dark:text-slate-200">{m.fromProjectCode}</strong> → Gudang
                            </>
                          )}
                        </div>
                        {m.notes && (
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {m.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {formatNumber(m.qty)} {m.itemUnit}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatIDR(m.totalCost)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {m.movementType !== "MASUK_SUPPLIER" && (
                            <Link
                              href={`/gudang/surat-jalan/${m.id}`}
                              className="press-effect inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#171B26] dark:text-slate-200 dark:hover:bg-[#1F2536]"
                              title="Cetak Surat Jalan"
                            >
                              <Printer className="h-3.5 w-3.5" /> SJ
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteMovement(m)}
                            className="press-effect rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            aria-label="Hapus mutasi"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Tambah Barang Gudang */}
      <Dialog
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title="Tambah Material PJU ke Gudang"
      >
        <form onSubmit={handleCreateItem} className="space-y-4">
          {itemError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {itemError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Kode SKU *
              </label>
              <Input
                required
                placeholder="PJU-PNL-01"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="TIANG">Tiang PJU</option>
                <option value="LAMPU_LED">Lampu LED</option>
                <option value="KABEL">Kabel</option>
                <option value="ANGKUR">Angkur & Pondasi</option>
                <option value="PANEL">Panel & KWH</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Material *
            </label>
            <Input
              required
              placeholder="Contoh: Box Panel KWH Meter + Kontaktor 3 Phase"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Satuan *
              </label>
              <Input
                required
                placeholder="btg / unit / m"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Stok Awal
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Min. Stok Alert
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Harga Modal Satuan (Rp) *
            </label>
            <Input
              required
              type="number"
              min="0"
              step="100"
              placeholder="2650000"
              value={avgUnitCost}
              onChange={(e) => setAvgUnitCost(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setItemModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={savingItem}>
              {savingItem ? "Menyimpan..." : "Simpan Material"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Mutasi Barang */}
      <Dialog
        open={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        title={`Catat Mutasi: ${MOVEMENT_LABELS[movementType]}`}
        description={
          movementType === "KELUAR_PROYEK"
            ? "Mengurangi stok gudang dan otomatis menambah beban modal pada proyek tujuan."
            : movementType === "PINJAM_ANTAR_PROYEK"
            ? "Stok gudang tetap; beban modal otomatis dipindahkan dari Proyek Asal ke Proyek Tujuan."
            : movementType === "RETUR"
            ? "Menambah kembali stok gudang dan mengurangi beban modal pada proyek asal."
            : "Menambah stok gudang dan memperbarui harga modal rata-rata."
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateMovement} className="space-y-4">
          {moveError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {moveError}
            </div>
          )}

          {/* Switcher tipe mutasi */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-lg bg-slate-100 p-1">
            {(
              [
                ["MASUK_SUPPLIER", "Masuk"],
                ["KELUAR_PROYEK", "Ke Proyek"],
                ["PINJAM_ANTAR_PROYEK", "Pinjam"],
                ["RETUR", "Retur"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMovementType(val)}
                className={cn(
                  "rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  movementType === val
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
                Material PJU *
              </label>
              <select
                required
                value={selectedItemId}
                onChange={(e) => {
                  setSelectedItemId(e.target.value);
                  const found = items.find((i) => i.id === e.target.value);
                  if (found) setUnitCost(String(found.avgUnitCost));
                }}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Stok: {i.stockQty} {i.unit})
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
                value={moveDate}
                onChange={(e) => setMoveDate(e.target.value)}
              />
            </div>
          </div>

          {/* Pilihan Proyek sesuai tipe */}
          {(movementType === "PINJAM_ANTAR_PROYEK" ||
            movementType === "RETUR") && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Proyek Asal (Beban Modal Berkurang) *
              </label>
              <select
                required
                value={fromProjectId}
                onChange={(e) => setFromProjectId(e.target.value)}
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

          {(movementType === "KELUAR_PROYEK" ||
            movementType === "PINJAM_ANTAR_PROYEK") && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Proyek Tujuan (Beban Modal Bertambah) *
              </label>
              <select
                required
                value={toProjectId}
                onChange={(e) => setToProjectId(e.target.value)}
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
                Jumlah ({selectedItem?.unit ?? "unit"}) *
              </label>
              <Input
                required
                type="number"
                min="0.01"
                step="any"
                placeholder="10"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Harga Modal Satuan (Rp)
              </label>
              <Input
                type="number"
                min="0"
                step="100"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
              />
            </div>
          </div>

          {previewTotalCost > 0 && (
            <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs flex justify-between">
              <span className="text-slate-600">Total Nilai Mutasi / Beban:</span>
              <strong className="text-slate-900">
                {formatIDR(previewTotalCost)}
              </strong>
            </div>
          )}

          {movementType === "MASUK_SUPPLIER" ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Supplier / Pabrik
              </label>
              <Input
                placeholder="PT Baja Galvanis Nusantara"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  No. Surat Jalan
                </label>
                <Input
                  placeholder="Otomatis jika kosong"
                  value={suratJalanNo}
                  onChange={(e) => setSuratJalanNo(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Sopir / Pengirim
                </label>
                <Input
                  placeholder="Ujang"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Penerima / Mandor
                </label>
                <Input
                  placeholder="Kang Asep"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Catatan
            </label>
            <Input
              placeholder="Keterangan pengiriman atau alasan peminjaman antar proyek"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMoveModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={savingMove}>
              {savingMove ? "Menyimpan..." : "Simpan Mutasi"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
