import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import SessionGuard from "./session-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  return (
    <>
      <SessionGuard />
      {children}
    </>
  );
}
