import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const updateRabSchema = z.object({
  itemName: z.string().min(2).optional(),
  category: z.enum(["MATERIAL", "JASA"]).optional(),
  unit: z.string().min(1).optional(),
  contractQty: z.coerce.number().positive().optional(),
  unitCost: z.coerce.number().nonnegative().optional(),
  actualQty: z.coerce.number().nonnegative().optional(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ rabId: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const { rabId } = await params;
    const body = await request.json();
    const parsed = updateRabSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.rabItem.update({
      where: { id: rabId },
      data: parsed.data,
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("PATCH /api/rab/[rabId] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui item RAB" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ rabId: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const { rabId } = await params;
    await prisma.rabItem.delete({ where: { id: rabId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/rab/[rabId] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus item RAB" },
      { status: 500 }
    );
  }
}
