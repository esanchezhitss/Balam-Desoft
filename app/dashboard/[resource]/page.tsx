import { notFound, redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { resources } from "@/lib/resources";
import CrudManager from "./crud-manager";
import PagosFlow from "./pagos-flow";

export const runtime = "nodejs";

export default async function ResourcePage({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!Object.hasOwn(resources, resource)) notFound();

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
      <section className="dashboard-content crud-content" aria-labelledby="crud-title">
        <h1 id="crud-title">{resources[resource].title}<span>.</span></h1>
        {resource === "pagos" ? <PagosFlow /> : <CrudManager resourceKey={resource} readOnly={Boolean(resources[resource].adminOnly) && !isAdmin(user)} />}
        <p><a className="text-button" href="/dashboard">Volver al dashboard</a></p>
      </section>
      <footer className="dashboard-footer">© 2026 Balam Desoft</footer>
    </main>
  );
}
