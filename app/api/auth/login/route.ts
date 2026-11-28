import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSameOrigin } from "@/lib/request-security";

export const runtime = "nodejs";

const credentialsSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(128),
  remember: z.boolean().optional().default(false),
});

const dummyPasswordHash = bcrypt.hash(randomBytes(32).toString("hex"), 12);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa el correo y la contraseña." }, { status: 400 });
  }

  try {
    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    const passwordHash = user?.passwordHash ?? await dummyPasswordHash;
    const passwordMatches = await bcrypt.compare(parsed.data.password, passwordHash);

    if (!user || !passwordMatches) {
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    await createSession(user.id, parsed.data.remember);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No fue posible iniciar sesión. Inténtalo más tarde." }, { status: 500 });
  }
}