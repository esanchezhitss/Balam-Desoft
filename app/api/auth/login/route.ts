import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSameOrigin } from "@/lib/request-security";
import { clearAttempts, clientIp, recordAttempt, blockedFor } from "@/lib/rate-limit";

export const runtime = "nodejs";

const EMAIL_LIMIT = 5;
const IP_LIMIT = 20;
const WINDOW_MS = 15 * 60 * 1000;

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
    const ipKey = `login:ip:${clientIp(request)}`;
    const emailKey = `login:email:${email}`;
    const wait = Math.max(blockedFor(ipKey, IP_LIMIT, WINDOW_MS) ?? 0, blockedFor(emailKey, EMAIL_LIMIT, WINDOW_MS) ?? 0);
    if (wait > 0) {
      return NextResponse.json(
        { error: `Demasiados intentos. Inténtalo de nuevo en ${Math.ceil(wait / 60)} minuto(s).` },
        { status: 429, headers: { "Retry-After": String(wait) } },
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const passwordHash = user?.passwordHash ?? await dummyPasswordHash;
    const passwordMatches = await bcrypt.compare(parsed.data.password, passwordHash);

    if (!user || !passwordMatches) {
      recordAttempt(ipKey, WINDOW_MS);
      recordAttempt(emailKey, WINDOW_MS);
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    clearAttempts(emailKey);
    await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    await createSession(user.id, parsed.data.remember);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No fue posible iniciar sesión. Inténtalo más tarde." }, { status: 500 });
  }
}