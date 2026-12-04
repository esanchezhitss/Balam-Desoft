import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ active: Boolean(user) }, { status: user ? 200 : 401, headers: { "Cache-Control": "no-store" } });
}
