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
    const entry = await prisma.mandorKasbon.findUnique({ where: { id } });
    if (!entry) {
      return NextResponse.json(
        { error: "Data kasbon tidak ditemukan" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.mandorKasbon.delete({ where: { id } });
      if (entry.cashTransactionId) {
        await tx.cashTransaction
          .delete({ where: { id: entry.cashTransactionId } })
          .catch(() => null);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/kasbon/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus entri kasbon" },
      { status: 500 }
    );
  }
}
