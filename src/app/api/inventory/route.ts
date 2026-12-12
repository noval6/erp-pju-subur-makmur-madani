import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createInventorySchema = z.object({
  sku: z.string().min(2, "SKU / kode barang wajib diisi").max(40),
  name: z.string().min(2, "Nama barang wajib diisi"),
  category: z
    .enum(["TIANG", "LAMPU_LED", "KABEL", "ANGKUR", "PANEL", "LAINNYA"])
    .default("LAINNYA"),
  unit: z.string().min(1, "Satuan wajib diisi"),
  stockQty: z.coerce.number().nonnegative().default(0),
  avgUnitCost: z.coerce.number().nonnegative().default(0),
  minStock: z.coerce.number().nonnegative().default(5),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const items = await prisma.inventoryItem.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/inventory error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data inventaris" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const parsed = createInventorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data barang tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const item = await prisma.inventoryItem.create({
      data: {
        sku: d.sku.trim().toUpperCase(),
        name: d.name.trim(),
        category: d.category,
        unit: d.unit.trim(),
        stockQty: d.stockQty,
        avgUnitCost: d.avgUnitCost,
        minStock: d.minStock,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/inventory error:", error);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "SKU barang sudah terdaftar, gunakan kode SKU lain." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Gagal menambahkan barang gudang" },
      { status: 500 }
    );
  }
}
