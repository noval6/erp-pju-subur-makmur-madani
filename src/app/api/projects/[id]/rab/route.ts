import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createRabItemSchema = z.object({
  itemName: z.string().min(2, "Nama material/jasa wajib diisi"),
  category: z.enum(["MATERIAL", "JASA"]).default("MATERIAL"),
  unit: z.string().min(1, "Satuan wajib diisi"),
  contractQty: z.coerce.number().positive("Qty kontrak harus lebih dari 0"),
  unitCost: z.coerce.number().nonnegative("Harga modal satuan tidak boleh negatif"),
  actualQty: z.coerce.number().nonnegative().default(0),
  notes: z.string().optional().nullable(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const { id: projectId } = await params;
    const body = await request.json();
    const parsed = createRabItemSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data item RAB tidak valid" },
        { status: 400 }
      );
    }

    const item = await prisma.rabItem.create({
      data: {
        projectId,
        itemName: parsed.data.itemName.trim(),
        category: parsed.data.category,
        unit: parsed.data.unit.trim(),
        contractQty: parsed.data.contractQty,
        unitCost: parsed.data.unitCost,
        actualQty: parsed.data.actualQty,
        notes: parsed.data.notes?.trim() || null,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[id]/rab error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan item RAB" },
      { status: 500 }
    );
  }
}
