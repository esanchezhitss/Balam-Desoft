import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import CreateAccountForm from "@/app/dashboard/crear-cuenta/create-account-form";

export const runtime = "nodejs";

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main className="dashboard-page">
      <header className="dashboard-topbar">
        <a className="brand-mark dashboard-brand" href="/" aria-label="Volver al inicio de sesión">
          <span className="mark-symbol" aria-hidden="true">b.</span>
          <span className="brand-name">balam<span>desoft</span></span>
        </a>
      </header>
      <section className="dashboard-content" aria-labelledby="register-title">
        <div className="form-heading">
          <span className="form-eyebrow">NUEVA CUENTA</span>
          <h1 id="register-title">Regístrate<span>.</span></h1>
          <p>Crea tu cuenta para acceder a tu espacio.</p>
        </div>
        <CreateAccountForm endpoint="/api/auth/register" />
        <p><a className="text-button" href="/">Ya tengo cuenta</a></p>
      </section>
      <footer className="dashboard-footer">© 2026 Balam Desoft</footer>
    </main>
  );
}
