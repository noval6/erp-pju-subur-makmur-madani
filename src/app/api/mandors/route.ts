import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createMandorSchema = z.object({
  name: z.string().min(2, "Nama mandor wajib diisi"),
  phone: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const mandors = await prisma.mandor.findMany({
      orderBy: { name: "asc" },
      include: { kasbons: true },
    });
    return NextResponse.json({ mandors });
  } catch (error) {
    console.error("GET /api/mandors error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data mandor" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const parsed = createMandorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data mandor tidak valid" },
        { status: 400 }
      );
    }

    const mandor = await prisma.mandor.create({
      data: {
        name: parsed.data.name.trim(),
        phone: parsed.data.phone?.trim() || null,
      },
    });
    return NextResponse.json({ mandor }, { status: 201 });
  } catch (error) {
    console.error("POST /api/mandors error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan mandor" },
      { status: 500 }
    );
  }
}
