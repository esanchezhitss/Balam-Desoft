"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

export default function LoginPage() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
          remember: formData.get("remember") === "on",
        }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };

      if (!response.ok) {
        setNotice(result.error ?? "No fue posible iniciar sesión.");
        return;
      }

      window.location.assign("/dashboard");
    } catch {
      setNotice("No fue posible conectar con el servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="brand-panel" aria-label="Balam Desoft">
        <div className="brand-topline">
          <a className="brand-mark" href="#inicio" aria-label="Balam Desoft, inicio">
            <span className="mark-symbol" aria-hidden="true">b.</span>
            <span className="brand-name">balam<span>desoft</span></span>
          </a>
          <span className="edition-label">ESPACIO DE TRABAJO</span>
        </div>

        <div className="brand-message" id="inicio">
          <span className="section-index"><span /> TU SIGUIENTE PASO, MÁS CERCA</span>
          <h1>Las buenas ideas<br />merecen <em>seguir.</em></h1>
          <p>Vuelve a tu espacio y continúa construyendo algo que importa.</p>
        </div>

        <div className="workspace-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-cross cross-one" />
          <div className="art-cross cross-two" />
          <div className="workspace-tile">
            <div className="tile-heading"><span>PROYECTO EN CURSO</span><ArrowUpRight size={17} /></div>
            <div className="tile-title">Ideas en<br />movimiento<span>.</span></div>
            <div className="tile-footer"><span className="tile-dot" /> TODO SIGUE SU CURSO</div>
          </div>
          <div className="art-caption">01 — 04&nbsp;&nbsp; / &nbsp;&nbsp;ENFOQUE</div>
        </div>

        <div className="brand-footer">
          <span>HECHO PARA AVANZAR</span>
          <span>© BALAM DESOFT 2026</span>
        </div>
      </section>

      <section className="form-panel" aria-labelledby="login-title">
        <div className="form-topline">
          <span className="mobile-brand"><span className="mark-symbol">b.</span> balam<span>desoft</span></span>
          <span className="secure-label"><LockKeyhole size={13} /> ACCESO SEGURO</span>
        </div>

        <div className="form-content">
          <div className="form-heading">
            <span className="form-eyebrow">QUÉ BUENO TENERTE DE VUELTA</span>
            <h2 id="login-title">Inicia sesión<span>.</span></h2>
            <p>Ingresa tus datos para volver a tu espacio.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="email">Correo electrónico</label>
            <div className="input-wrap">
              <Mail className="input-icon" size={17} aria-hidden="true" />
              <input id="email" name="email" type="email" autoComplete="email" placeholder="nombre@empresa.com" required />
            </div>

            <div className="password-label-row">
              <label className="field-label" htmlFor="password">Contraseña</label>
              <button
                className="text-button"
                type="button"
                onClick={() => setNotice("Solicita el restablecimiento al administrador de tu equipo.")}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <div className="input-wrap">
              <LockKeyhole className="input-icon" size={17} aria-hidden="true" />
              <input
                id="password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Tu contraseña"
                required
              />
              <button
                className="visibility-button"
                type="button"
                aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                onClick={() => setPasswordVisible(!passwordVisible)}
              >
                {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <label className="remember-option">
              <input type="checkbox" name="remember" />
              <span className="custom-check" aria-hidden="true" />
              <span>Mantener mi sesión iniciada</span>
            </label>

            <button className="submit-button" type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Verificando..." : "Entrar a mi espacio"}</span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </button>
            <p className="form-notice" role="status" aria-live="polite">{notice}</p>
          </form>

          <p className="signup-note">¿No tienes cuenta? <a className="text-button" href="/registro">Regístrate</a></p>
        </div>

        <div className="form-footer">
          <span>© 2026 Balam Desoft</span>
          <span>Ayuda con tu administrador</span>
        </div>
      </section>
    </main>
  );
}