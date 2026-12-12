import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiUser } from "@/lib/auth";

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  active: true,
  createdAt: true,
} as const;

export async function GET() {
  const { error } = await requireApiUser("OWNER");
  if (error) return error;

  const users = await prisma.appUser.findMany({
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: userSelect,
  });
  return NextResponse.json({ users });
}

const createSchema = z.object({
  displayName: z.string().trim().min(2, "Nama minimal 2 karakter"),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya huruf, angka, titik, strip"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

/** Owner membuat akun Admin. */
export async function POST(request: Request) {
  const { error } = await requireApiUser("OWNER");
  if (error) return error;

  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }
    const username = parsed.data.username.toLowerCase();
    const taken = await prisma.appUser.findUnique({ where: { username } });
    if (taken) {
      return NextResponse.json({ error: "Username sudah dipakai." }, { status: 409 });
    }

    const user = await prisma.appUser.create({
      data: {
        displayName: parsed.data.displayName,
        username,
        role: "ADMIN",
        passwordHash: hashPassword(parsed.data.password),
      },
      select: userSelect,
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: "Gagal membuat akun" }, { status: 500 });
  }
}

const updateSchema = z.object({
  userId: z.string().min(1),
  password: z.string().min(8, "Password minimal 8 karakter").optional(),
  active: z.boolean().optional(),
});

/** Owner mengganti password (akun sendiri / admin) atau menonaktifkan admin. */
export async function PATCH(request: Request) {
  const { user: me, error } = await requireApiUser("OWNER");
  if (error) return error;

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }
    const { userId, password, active } = parsed.data;
    if (userId === me.id && active === false) {
      return NextResponse.json(
        { error: "Owner tidak bisa menonaktifkan akunnya sendiri." },
        { status: 400 }
      );
    }

    const updated = await prisma.appUser.update({
      where: { id: userId },
      data: {
        ...(password ? { passwordHash: hashPassword(password) } : {}),
        ...(active !== undefined ? { active } : {}),
      },
      select: userSelect,
    });

    // Admin yang diganti password / dinonaktifkan wajib login ulang
    if (userId !== me.id && (password || active === false)) {
      await prisma.appSession.deleteMany({ where: { userId } });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("PATCH /api/users error:", err);
    return NextResponse.json({ error: "Gagal memperbarui akun" }, { status: 500 });
  }
}
