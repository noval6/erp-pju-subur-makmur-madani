import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

const schema = z.object({
  username: z.string().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data login tidak valid" },
        { status: 400 }
      );
    }

    const username = parsed.data.username.trim().toLowerCase();
    const user = await prisma.appUser.findUnique({ where: { username } });
    if (!user || !user.active || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "Username atau password salah." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({ ok: true, role: user.role });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json({ error: "Gagal login" }, { status: 500 });
  }
}
