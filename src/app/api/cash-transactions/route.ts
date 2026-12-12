import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createTxSchema = z
  .object({
    date: z.string().min(1, "Tanggal wajib diisi"),
    type: z.enum(["IN", "OUT"]),
    category: z.enum(["PROYEK", "OPERASIONAL_KANTOR", "PRIBADI_PRIVE"]),
    projectId: z.string().optional().nullable(),
    amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
    description: z.string().min(2, "Keterangan wajib diisi"),
    referenceNo: z.string().optional().nullable(),
    createdBy: z.enum(["OWNER", "ADMIN"]).default("ADMIN"),
  })
  .refine(
    (data) => data.category !== "PROYEK" || Boolean(data.projectId),
    { message: "Transaksi kategori Proyek wajib memilih proyek terkait." }
  );

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const transactions = await prisma.cashTransaction.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        project: { select: { id: true, code: true, name: true } },
      },
    });
    return NextResponse.json({ transactions });
  } catch (error) {
    console.error("GET /api/cash-transactions error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil transaksi kas" },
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
    const parsed = createTxSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.cashTransaction.create({
      data: {
        date: new Date(d.date),
        type: d.type,
        category: d.category,
        projectId: d.category === "PROYEK" ? d.projectId : null,
        amount: d.amount,
        description: d.description.trim(),
        referenceNo: d.referenceNo?.trim() || null,
        source: "MANUAL",
        createdBy: actorRole,
      },
    });

    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/cash-transactions error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi" },
      { status: 500 }
    );
  }
}
