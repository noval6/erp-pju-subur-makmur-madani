import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const movementSchema = z.object({
  date: z.string().min(1, "Tanggal wajib diisi"),
  itemId: z.string().min(1, "Barang wajib dipilih"),
  movementType: z.enum([
    "MASUK_SUPPLIER",
    "KELUAR_PROYEK",
    "PINJAM_ANTAR_PROYEK",
    "RETUR",
  ]),
  qty: z.coerce.number().positive("Qty harus lebih dari 0"),
  unitCost: z.coerce.number().nonnegative().optional(),
  fromProjectId: z.string().optional().nullable(),
  toProjectId: z.string().optional().nullable(),
  suratJalanNo: z.string().optional().nullable(),
  supplierName: z.string().optional().nullable(),
  driverName: z.string().optional().nullable(),
  receiverName: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const movements = await prisma.stockMovement.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        item: true,
        fromProject: { select: { id: true, code: true, name: true } },
        toProject: { select: { id: true, code: true, name: true } },
      },
    });
    return NextResponse.json({ movements });
  } catch (error) {
    console.error("GET /api/stock-movements error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil mutasi barang" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const parsed = movementSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data mutasi tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    // Validasi aturan proyek sesuai tipe mutasi
    if (d.movementType === "KELUAR_PROYEK" && !d.toProjectId) {
      return NextResponse.json(
        { error: "Mutasi Keluar ke Proyek wajib memilih Proyek Tujuan." },
        { status: 400 }
      );
    }
    if (d.movementType === "RETUR" && !d.fromProjectId) {
      return NextResponse.json(
        { error: "Mutasi Retur wajib memilih Proyek Asal." },
        { status: 400 }
      );
    }
    if (d.movementType === "PINJAM_ANTAR_PROYEK") {
      if (!d.fromProjectId || !d.toProjectId) {
        return NextResponse.json(
          {
            error:
              "Pinjam Antar Proyek wajib memilih Proyek Asal dan Proyek Tujuan.",
          },
          { status: 400 }
        );
      }
      if (d.fromProjectId === d.toProjectId) {
        return NextResponse.json(
          { error: "Proyek Asal dan Proyek Tujuan tidak boleh sama." },
          { status: 400 }
        );
      }
    }

    const item = await prisma.inventoryItem.findUnique({
      where: { id: d.itemId },
    });
    if (!item) {
      return NextResponse.json(
        { error: "Barang gudang tidak ditemukan" },
        { status: 404 }
      );
    }

    if (d.movementType === "KELUAR_PROYEK" && item.stockQty < d.qty) {
      return NextResponse.json(
        {
          error: `Stok gudang tidak cukup! Sisa stok ${item.name} saat ini: ${item.stockQty} ${item.unit}.`,
        },
        { status: 400 }
      );
    }

    const effectiveUnitCost =
      d.unitCost !== undefined && d.unitCost > 0
        ? d.unitCost
        : item.avgUnitCost;
    const totalCost = Math.round(d.qty * effectiveUnitCost);

    // Auto generate nomor surat jalan jika belum diisi pada pengiriman/pinjam/retur
    const autoSj =
      d.suratJalanNo?.trim() ||
      (d.movementType !== "MASUK_SUPPLIER"
        ? `SJ-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`
        : null);

    const created = await prisma.$transaction(async (tx) => {
      if (d.movementType === "MASUK_SUPPLIER") {
        const prevVal = item.stockQty * item.avgUnitCost;
        const newQty = item.stockQty + d.qty;
        const nextAvgCost =
          newQty > 0 ? Math.round((prevVal + totalCost) / newQty) : effectiveUnitCost;

        await tx.inventoryItem.update({
          where: { id: item.id },
          data: {
            stockQty: newQty,
            avgUnitCost: nextAvgCost,
          },
        });
      } else if (d.movementType === "KELUAR_PROYEK") {
        await tx.inventoryItem.update({
          where: { id: item.id },
          data: {
            stockQty: { decrement: d.qty },
          },
        });
      } else if (d.movementType === "RETUR") {
        await tx.inventoryItem.update({
          where: { id: item.id },
          data: {
            stockQty: { increment: d.qty },
          },
        });
      }
      // PINJAM_ANTAR_PROYEK: stok gudang tetap, hanya memindahkan beban modal proyek A -> B

      return tx.stockMovement.create({
        data: {
          date: new Date(d.date),
          itemId: item.id,
          movementType: d.movementType,
          qty: d.qty,
          unitCost: effectiveUnitCost,
          totalCost,
          fromProjectId:
            d.movementType === "PINJAM_ANTAR_PROYEK" ||
            d.movementType === "RETUR"
              ? d.fromProjectId
              : null,
          toProjectId:
            d.movementType === "KELUAR_PROYEK" ||
            d.movementType === "PINJAM_ANTAR_PROYEK"
              ? d.toProjectId
              : null,
          suratJalanNo: autoSj,
          supplierName: d.supplierName?.trim() || null,
          driverName: d.driverName?.trim() || null,
          receiverName: d.receiverName?.trim() || null,
          notes: d.notes?.trim() || null,
        },
      });
    });

    return NextResponse.json({ movement: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/stock-movements error:", error);
    return NextResponse.json(
      { error: "Gagal mencatat mutasi barang" },
      { status: 500 }
    );
  }
}
