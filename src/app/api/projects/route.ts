import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getProjectsWithFinancials } from "@/lib/calculations";

const createProjectSchema = z.object({
  code: z.string().min(2, "Kode proyek wajib diisi").max(40),
  name: z.string().min(3, "Nama proyek minimal 3 karakter"),
  agency: z.string().min(2, "Instansi dinas wajib diisi"),
  location: z.string().optional().nullable(),
  contractValue: z.coerce.number().positive("Nilai kontrak harus lebih dari 0"),
  status: z.enum(["SURVEY", "BERJALAN", "RETENSI", "SELESAI"]).default("SURVEY"),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const projects = await getProjectsWithFinancials();
    return NextResponse.json({ projects });
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data proyek" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser("OWNER");
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const taxConsultantRate = 0.01; // Otomatis 1% dari nilai kontrak
    const taxConsultantFee = Math.round(data.contractValue * taxConsultantRate);

    const created = await prisma.project.create({
      data: {
        code: data.code.trim().toUpperCase(),
        name: data.name.trim(),
        agency: data.agency.trim(),
        location: data.location?.trim() || null,
        contractValue: data.contractValue,
        taxConsultantRate,
        taxConsultantFee,
        status: data.status,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        notes: data.notes?.trim() || null,
      },
    });

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/projects error:", error);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Kode proyek sudah digunakan, gunakan kode lain." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Gagal membuat proyek baru" },
      { status: 500 }
    );
  }
}
