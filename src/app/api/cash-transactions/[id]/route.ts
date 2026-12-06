import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tx = await prisma.cashTransaction.findUnique({ where: { id } });
    if (!tx) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan" },
        { status: 404 }
      );
    }
    if (tx.source !== "MANUAL") {
      return NextResponse.json(
        {
          error:
            "Transaksi ini berasal dari modul Kasbon Mandor. Hapus melalui halaman Kasbon agar saldo tetap sinkron.",
        },
        { status: 400 }
      );
    }
    await prisma.cashTransaction.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/cash-transactions/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus transaksi" },
      { status: 500 }
    );
  }
}
