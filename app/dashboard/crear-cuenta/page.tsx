import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import CreateAccountForm from "./create-account-form";

export const runtime = "nodejs";

export default async function CreateAccountPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/");
  if (!isAdmin(user)) redirect("/dashboard");

  return (
    <main className="dashboard-page">
      <header className="dashboard-topbar">
        <a className="brand-mark dashboard-brand" href="/dashboard" aria-label="Volver al dashboard">
          <span className="mark-symbol" aria-hidden="true">b.</span>
          <span className="brand-name">balam<span>desoft</span></span>
        </a>
        <span className="dashboard-email">{user.email}</span>
      </header>
      <section className="dashboard-content" aria-labelledby="create-account-title">
        <div className="form-heading">
          <span className="form-eyebrow">ADMINISTRACIÓN DE CUENTAS</span>
          <h1 id="create-account-title">Crear cuenta<span>.</span></h1>
          <p>Ingresa los datos de la nueva cuenta.</p>
        </div>
        <CreateAccountForm />
        <p><a className="text-button" href="/dashboard">Volver al dashboard</a></p>
      </section>
      <footer className="dashboard-footer">© 2026 Balam Desoft</footer>
    </main>
  );
}
