import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import LogoutButton from "@/app/dashboard/logout-button";
import { resources } from "@/lib/resources";

export const runtime = "nodejs";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/");

  return (
    <main className="dashboard-page">
      <header className="dashboard-topbar">
        <a className="brand-mark dashboard-brand" href="/" aria-label="Balam Desoft">
          <span className="mark-symbol" aria-hidden="true">b.</span>
          <span className="brand-name">balam<span>desoft</span></span>
        </a>
        <div className="dashboard-account">
          <span className="dashboard-email">{user.email}</span>
          <LogoutButton />
        </div>
      </header>
      <section className="dashboard-content" aria-labelledby="dashboard-title">
        <span className="dashboard-eyebrow"><LockKeyhole size={13} /> SESIÓN ACTIVA</span>
        <h1 id="dashboard-title">Bienvenido de vuelta<span>.</span></h1>
        <p>Has iniciado sesión como <strong>{user.email}</strong>.</p>
        <div className="dashboard-next-step">
          <span className="tile-dot" />
          <span>Tu espacio de trabajo está listo.</span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </div>
        {isAdmin(user) && (
          <p><a className="text-button" href="/dashboard/crear-cuenta">Crear una cuenta</a></p>
        )}
        <nav className="crud-nav" aria-label="Catálogos y operación">
          {Object.entries(resources).map(([key, resource]) => (
            <a key={key} className="text-button" href={`/dashboard/${key}`}>{resource.title}</a>
          ))}
          <a className="text-button" href="/dashboard/historial">Historial de clientes</a>
          <a className="text-button" href="/dashboard/resumen-pagos">Resumen de pagos</a>
        </nav>
      </section>
      <footer className="dashboard-footer">© 2026 Balam Desoft</footer>
    </main>
  );
}