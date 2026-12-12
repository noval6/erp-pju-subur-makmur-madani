import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const kasbonSchema = z.object({
  mandorId: z.string().min(1, "Mandor wajib dipilih"),
  projectId: z.string().min(1, "Proyek wajib dipilih"),
  date: z.string().min(1, "Tanggal wajib diisi"),
  entryType: z.enum(["CAIR", "LAPORAN_NOTA", "KEMBALI_KAS"]),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  description: z.string().min(2, "Keterangan wajib diisi"),
  receiptRef: z.string().optional().nullable(),
  createdBy: z.enum(["OWNER", "ADMIN"]).default("ADMIN"),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const entries = await prisma.mandorKasbon.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        mandor: true,
        project: { select: { id: true, code: true, name: true } },
      },
    });
    return NextResponse.json({ entries });
  } catch (error) {
    console.error("GET /api/kasbon error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data kasbon" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  // Peran diambil dari sesi login, bukan dari browser
  const actorRole = auth.user.role;
  try {
    const body = await request.json();
    const parsed = kasbonSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data kasbon tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const mandor = await prisma.mandor.findUnique({ where: { id: d.mandorId } });
    if (!mandor) {
      return NextResponse.json(
        { error: "Mandor tidak ditemukan" },
        { status: 404 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let cashTransactionId: string | null = null;

      if (d.entryType === "CAIR") {
        // Cairkan kasbon -> otomatis kurangi kas proyek (OUT kategori PROYEK)
        const cashTx = await tx.cashTransaction.create({
          data: {
            date: new Date(d.date),
            type: "OUT",
            category: "PROYEK",
            projectId: d.projectId,
            amount: d.amount,
            description: `Cair Kasbon Mandor: ${mandor.name} — ${d.description.trim()}`,
            referenceNo: d.receiptRef?.trim() || null,
            source: "KASBON_CAIR",
            createdBy: actorRole,
          },
        });
        cashTransactionId = cashTx.id;
      } else if (d.entryType === "KEMBALI_KAS") {
        // Pengembalian sisa kasbon -> otomatis masuk kembali ke kas proyek (IN kategori PROYEK)
        const cashTx = await tx.cashTransaction.create({
          data: {
            date: new Date(d.date),
            type: "IN",
            category: "PROYEK",
            projectId: d.projectId,
            amount: d.amount,
            description: `Pengembalian Sisa Kasbon: ${mandor.name} — ${d.description.trim()}`,
            referenceNo: d.receiptRef?.trim() || null,
            source: "KASBON_KEMBALI",
            createdBy: actorRole,
          },
        });
        cashTransactionId = cashTx.id;
      }
      // Jika LAPORAN_NOTA: tidak memotong kas bank dua kali,
      // otomatis memotong saldo utang mandor & masuk beban modal proyek di calculations.ts

      const entry = await tx.mandorKasbon.create({
        data: {
          mandorId: d.mandorId,
          projectId: d.projectId,
          date: new Date(d.date),
          entryType: d.entryType,
          amount: d.amount,
          description: d.description.trim(),
          receiptRef: d.receiptRef?.trim() || null,
          cashTransactionId,
        },
      });

      return entry;
    });

    return NextResponse.json({ entry: result }, { status: 201 });
  } catch (error) {
    console.error("POST /api/kasbon error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data kasbon" },
      { status: 500 }
    );
  }
}
