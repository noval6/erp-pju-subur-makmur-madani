import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LampFloor } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateID, formatNumber } from "@/lib/utils";
import { PrintButton } from "@/components/inventory/print-button";

export const dynamic = "force-dynamic";

const TYPE_TITLES: Record<string, string> = {
  KELUAR_PROYEK: "SURAT JALAN PENGIRIMAN MATERIAL PROYEK",
  PINJAM_ANTAR_PROYEK: "SURAT JALAN PEMINJAMAN ANTAR PROYEK",
  RETUR: "BUKTI RETUR MATERIAL KE GUDANG",
  MASUK_SUPPLIER: "BUKTI PENERIMAAN BARANG GUDANG",
};

export default async function SuratJalanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const movement = await prisma.stockMovement.findUnique({
    where: { id },
    include: {
      item: true,
      fromProject: true,
      toProject: true,
    },
  });

  if (!movement) {
    notFound();
  }

  return (
    <div className="space-y-4">
      {/* Toolbar non-cetak */}
      <div className="no-print flex items-center justify-between">
        <Link
          href="/gudang"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Gudang
        </Link>
        <PrintButton />
      </div>

      {/* Lembar Surat Jalan Cetak */}
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-300 bg-white text-slate-900 p-6 sm:p-10 shadow-xs print:border-0 print:shadow-none print:p-0">
        {/* Kop Perusahaan */}
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
              <LampFloor className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                SUBUR MAKMUR MADANI
              </h1>
              <p className="text-xs text-slate-600">
                Spesialis Pengadaan & Pemasangan Penerangan Jalan Umum (PJU)
              </p>
            </div>
          </div>
          <div className="text-right text-xs">
            <p className="font-bold text-slate-900 text-sm">
              {movement.suratJalanNo ?? `SJ-${movement.id.slice(-6).toUpperCase()}`}
            </p>
            <p className="text-slate-600 mt-0.5">
              Tanggal: {formatDateID(movement.date)}
            </p>
          </div>
        </div>

        {/* Judul Dokumen */}
        <div className="my-5 text-center">
          <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">
            {TYPE_TITLES[movement.movementType] ?? "SURAT JALAN MATERIAL"}
          </h2>
        </div>

        {/* Info Pengiriman */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-lg border border-slate-200 p-4 text-xs">
          <div className="space-y-1.5">
            <p className="font-semibold uppercase text-slate-500 text-[11px]">
              Asal Pengiriman
            </p>
            {movement.fromProject ? (
              <>
                <p className="font-semibold text-slate-900">
                  {movement.fromProject.code} — {movement.fromProject.name}
                </p>
                <p className="text-slate-600">{movement.fromProject.agency}</p>
                {movement.fromProject.location && (
                  <p className="text-slate-500">{movement.fromProject.location}</p>
                )}
              </>
            ) : (
              <p className="font-semibold text-slate-900">
                Gudang Utama Subur Makmur Madani
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold uppercase text-slate-500 text-[11px]">
              Tujuan Pengiriman
            </p>
            {movement.toProject ? (
              <>
                <p className="font-semibold text-slate-900">
                  {movement.toProject.code} — {movement.toProject.name}
                </p>
                <p className="text-slate-600">{movement.toProject.agency}</p>
                {movement.toProject.location && (
                  <p className="text-slate-500">{movement.toProject.location}</p>
                )}
              </>
            ) : (
              <p className="font-semibold text-slate-900">
                Gudang Utama Subur Makmur Madani
              </p>
            )}
          </div>
        </div>

        {/* Tabel Material */}
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 text-left font-semibold text-slate-800">
              <th className="border border-slate-300 px-3 py-2 w-10 text-center">
                No
              </th>
              <th className="border border-slate-300 px-3 py-2 w-32">Kode SKU</th>
              <th className="border border-slate-300 px-3 py-2">
                Nama Material / Spesifikasi
              </th>
              <th className="border border-slate-300 px-3 py-2 w-28 text-right">
                Qty
              </th>
              <th className="border border-slate-300 px-3 py-2">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 px-3 py-3 text-center">1</td>
              <td className="border border-slate-300 px-3 py-3 font-mono">
                {movement.item.sku}
              </td>
              <td className="border border-slate-300 px-3 py-3 font-medium text-slate-900">
                {movement.item.name}
              </td>
              <td className="border border-slate-300 px-3 py-3 text-right font-mono font-bold">
                {formatNumber(movement.qty)} {movement.item.unit}
              </td>
              <td className="border border-slate-300 px-3 py-3 text-slate-700">
                {movement.notes || "-"}
              </td>
            </tr>
          </tbody>
        </table>

        <p className="mt-4 text-[11px] text-slate-500">
          * Mohon periksa kondisi dan jumlah material PJU saat diterima di lokasi. Surat jalan ini menjadi dasar pembebanan biaya material pada proyek terkait.
        </p>

        {/* Kolom Tanda Tangan */}
        <div className="mt-10 grid grid-cols-3 gap-6 text-center text-xs">
          <div>
            <p className="font-medium text-slate-700">Admin / Gudang</p>
            <div className="h-16" />
            <p className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
              ( Admin Gudang )
            </p>
          </div>
          <div>
            <p className="font-medium text-slate-700">Sopir / Pengirim</p>
            <div className="h-16" />
            <p className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
              ( {movement.driverName || "...................."} )
            </p>
          </div>
          <div>
            <p className="font-medium text-slate-700">Mandor / Penerima</p>
            <div className="h-16" />
            <p className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
              ( {movement.receiverName || "...................."} )
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
