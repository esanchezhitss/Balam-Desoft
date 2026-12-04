import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isSameOrigin } from "@/lib/request-security";
import { blockedFor, clientIp, recordAttempt } from "@/lib/rate-limit";

export const runtime = "nodejs";

const REGISTER_LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(12).max(128).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
  confirmation: z.string().max(128),
}).refine((data) => data.password === data.confirmation);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403 });
  }

  const ipKey = `register:${clientIp(request)}`;
  const wait = blockedFor(ipKey, REGISTER_LIMIT, WINDOW_MS);
  if (wait !== null) {
    return NextResponse.json(
      { error: `Demasiados intentos. Inténtalo de nuevo en ${Math.ceil(wait / 60)} minuto(s).` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }
  recordAttempt(ipKey, WINDOW_MS);

  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa el correo y las contraseñas: deben coincidir y tener al menos 12 caracteres y como máximo 72 bytes en UTF-8." }, { status: 400 });
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await prisma.user.create({ data: { email: parsed.data.email, passwordHash } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Ya existe una cuenta con ese correo." }, { status: 409 });
    }
    console.error("No fue posible registrar la cuenta:", error);
    return NextResponse.json({ error: "No fue posible registrar la cuenta. Inténtalo más tarde." }, { status: 500 });
  }
}
