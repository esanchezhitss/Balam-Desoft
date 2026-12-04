import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ResumenPagosView from "./resumen-pagos-view";

export const runtime = "nodejs";

export default async function ResumenPagosPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  return (
    <main className="dashboard-page">
      <header className="dashboard-topbar">
        <a className="brand-mark dashboard-brand" href="/dashboard" aria-label="Volver al dashboard">
          <span className="mark-symbol" aria-hidden="true">b.</span>
          <span className="brand-name">balam<span>desoft</span></span>
        </a>
        <span className="dashboard-email">{user.email}</span>
      </header>
      <section className="dashboard-content crud-content" aria-labelledby="resumen-title">
        <h1 id="resumen-title">Resumen de pagos<span>.</span></h1>
        <ResumenPagosView />
        <p><a className="text-button" href="/dashboard">Volver al dashboard</a></p>
      </section>
      <footer className="dashboard-footer">© 2026 Balam Desoft</footer>
    </main>
  );
}
