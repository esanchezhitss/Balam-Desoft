import { NextResponse } from "next/server";
import { deleteCurrentSession } from "@/lib/auth";
import { isSameOrigin } from "@/lib/request-security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403 });
  }

  await deleteCurrentSession();
  return NextResponse.json({ ok: true });
}