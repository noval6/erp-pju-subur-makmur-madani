import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const rowSchema = z
  .object({
    date: z.string().min(1, "Tanggal wajib diisi"),
    type: z.enum(["IN", "OUT"]),
    category: z.enum(["PROYEK", "OPERASIONAL_KANTOR", "PRIBADI_PRIVE"]),
    projectId: z.string().optional().nullable(),
    amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
    description: z.string().min(2, "Keterangan wajib diisi"),
    referenceNo: z.string().optional().nullable(),
  })
  .refine(
    (data) => data.category !== "PROYEK" || Boolean(data.projectId),
    { message: "Baris kategori Proyek wajib memilih proyek terkait." }
  );

const batchSchema = z.object({
  createdBy: z.enum(["OWNER", "ADMIN"]).default("ADMIN"),
  rows: z.array(rowSchema).min(1, "Minimal 1 baris transaksi untuk disimpan"),
});

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  // Peran diambil dari sesi login, bukan dari browser
  const actorRole = auth.user.role;
  try {
    const body = await request.json();
    const parsed = batchSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const rowIdx =
        typeof firstIssue?.path?.[1] === "number"
          ? `Baris #${firstIssue.path[1] + 1}: `
          : "";
      return NextResponse.json(
        { error: `${rowIdx}${firstIssue?.message ?? "Data batch tidak valid"}` },
        { status: 400 }
      );
    }

    const { rows } = parsed.data;

    const result = await prisma.$transaction(
      rows.map((r) =>
        prisma.cashTransaction.create({
          data: {
            date: new Date(r.date),
            type: r.type,
            category: r.category,
            projectId: r.category === "PROYEK" ? r.projectId : null,
            amount: r.amount,
            description: r.description.trim(),
            referenceNo: r.referenceNo?.trim() || null,
            source: "MANUAL",
            createdBy: actorRole,
          },
        })
      )
    );

    return NextResponse.json(
      { count: result.length, transactions: result },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/cash-transactions/batch error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan batch transaksi" },
      { status: 500 }
    );
  }
}
