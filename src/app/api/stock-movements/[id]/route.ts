import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const movement = await prisma.stockMovement.findUnique({ where: { id } });
    if (!movement) {
      return NextResponse.json(
        { error: "Mutasi tidak ditemukan" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (movement.movementType === "MASUK_SUPPLIER" || movement.movementType === "RETUR") {
        await tx.inventoryItem.update({
          where: { id: movement.itemId },
          data: { stockQty: { decrement: movement.qty } },
        });
      } else if (movement.movementType === "KELUAR_PROYEK") {
        await tx.inventoryItem.update({
          where: { id: movement.itemId },
          data: { stockQty: { increment: movement.qty } },
        });
      }
      await tx.stockMovement.delete({ where: { id } });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/stock-movements/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus mutasi barang" },
      { status: 500 }
    );
  }
}
