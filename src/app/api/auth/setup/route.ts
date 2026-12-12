import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";

// Hanya bisa dipakai SEKALI: saat belum ada akun sama sekali, untuk membuat akun Owner pertama.
const schema = z.object({
  displayName: z.string().trim().min(2, "Nama minimal 2 karakter"),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya huruf, angka, titik, strip"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

export async function POST(request: Request) {
  try {
    const existing = await prisma.appUser.count();
    if (existing > 0) {
      return NextResponse.json(
        { error: "Akun Owner sudah dibuat. Silakan login." },
        { status: 409 }
      );
    }

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const owner = await prisma.appUser.create({
      data: {
        displayName: parsed.data.displayName,
        username: parsed.data.username.toLowerCase(),
        role: "OWNER",
        passwordHash: hashPassword(parsed.data.password),
      },
    });

    await createSession(owner.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/auth/setup error:", error);
    return NextResponse.json({ error: "Gagal membuat akun Owner" }, { status: 500 });
  }
}
