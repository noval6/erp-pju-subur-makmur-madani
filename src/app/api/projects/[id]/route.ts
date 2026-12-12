import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const updateProjectSchema = z.object({
  name: z.string().min(3).optional(),
  agency: z.string().min(2).optional(),
  location: z.string().optional().nullable(),
  contractValue: z.coerce.number().positive().optional(),
  status: z.enum(["SURVEY", "BERJALAN", "RETENSI", "SELESAI"]).optional(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        rabItems: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!project) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan" },
        { status: 404 }
      );
    }
    return NextResponse.json({ project });
  } catch (error) {
    console.error("GET /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil detail proyek" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser("OWNER");
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateProjectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data update tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updatePayload: Record<string, unknown> = {};

    if (data.name !== undefined) updatePayload.name = data.name.trim();
    if (data.agency !== undefined) updatePayload.agency = data.agency.trim();
    if (data.location !== undefined)
      updatePayload.location = data.location?.trim() || null;
    if (data.status !== undefined) updatePayload.status = data.status;
    if (data.notes !== undefined)
      updatePayload.notes = data.notes?.trim() || null;
    if (data.startDate !== undefined)
      updatePayload.startDate = data.startDate ? new Date(data.startDate) : null;
    if (data.endDate !== undefined)
      updatePayload.endDate = data.endDate ? new Date(data.endDate) : null;

    if (data.contractValue !== undefined) {
      updatePayload.contractValue = data.contractValue;
      updatePayload.taxConsultantRate = 0.01;
      updatePayload.taxConsultantFee = Math.round(data.contractValue * 0.01);
    }

    const updated = await prisma.project.update({
      where: { id },
      data: updatePayload,
    });

    return NextResponse.json({ project: updated });
  } catch (error) {
    console.error("PATCH /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui proyek" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser("OWNER");
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus proyek" },
      { status: 500 }
    );
  }
}
