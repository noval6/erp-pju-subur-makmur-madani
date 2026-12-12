import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  matches: z
    .array(z.object({ txId: z.string().min(1), bankRef: z.string().min(8) }))
    .max(3000),
  creates: z
    .array(
      z
        .object({
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          type: z.enum(["IN", "OUT"]),
          amount: z.number().positive(),
          description: z.string().min(1).max(500),
          referenceNo: z.string().max(100).nullable().optional(),
          category: z.enum(["PROYEK", "OPERASIONAL_KANTOR", "PRIBADI_PRIVE"]),
          projectId: z.string().nullable().optional(),
          bankRef: z.string().min(8),
        })
        .refine((r) => r.category !== "PROYEK" || Boolean(r.projectId), {
          message: "Baris kategori Proyek wajib memilih proyek.",
        })
    )
    .max(3000),
});

/** Simpan hasil rekonsiliasi: tandai transaksi yang cocok & buat transaksi baru. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  const actorRole = auth.user.role;

  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data import tidak valid" },
        { status: 400 }
      );
    }
    const { matches, creates } = parsed.data;
    if (matches.length === 0 && creates.length === 0) {
      return NextResponse.json({ error: "Tidak ada baris yang dipilih." }, { status: 400 });
    }

    // Cegah import ganda bila tombol simpan ditekan dua kali
    const refs = [...matches.map((m) => m.bankRef), ...creates.map((c) => c.bankRef)];
    const dup = await prisma.cashTransaction.count({ where: { bankRef: { in: refs } } });
    if (dup > 0) {
      return NextResponse.json(
        { error: "Sebagian baris sudah pernah diimpor. Ulangi proses cocokkan." },
        { status: 409 }
      );
    }

    const now = new Date();
    await prisma.$transaction([
      ...matches.map((m) =>
        prisma.cashTransaction.update({
          where: { id: m.txId },
          data: { bankReconciled: true, reconciledAt: now, bankRef: m.bankRef },
        })
      ),
      ...creates.map((c) =>
        prisma.cashTransaction.create({
          data: {
            date: new Date(`${c.date}T00:00:00Z`),
            type: c.type,
            category: c.category,
            projectId: c.category === "PROYEK" ? c.projectId : null,
            amount: c.amount,
            description: c.description.trim(),
            referenceNo: c.referenceNo?.trim() || null,
            source: "IMPORT_EXCEL",
            createdBy: actorRole,
            bankReconciled: true,
            reconciledAt: now,
            bankRef: c.bankRef,
          },
        })
      ),
    ]);

    return NextResponse.json({ matched: matches.length, created: creates.length });
  } catch (error) {
    console.error("POST /api/import/commit error:", error);
    return NextResponse.json({ error: "Gagal menyimpan hasil import" }, { status: 500 });
  }
}
