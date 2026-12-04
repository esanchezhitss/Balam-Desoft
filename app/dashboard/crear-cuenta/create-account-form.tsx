"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, LockKeyhole, Mail } from "lucide-react";

export default function CreateAccountForm({ endpoint = "/api/auth/create-user" }: { endpoint?: string }) {
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    const form = event.currentTarget;
    const formData = new FormData(form);

    if (formData.get("password") !== formData.get("confirmation")) {
      setNotice("Las contraseñas no coinciden.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
          confirmation: formData.get("confirmation"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setNotice(result.error ?? "No fue posible crear la cuenta.");
        return;
      }

      form.reset();
      setNotice("La cuenta se creó correctamente.");
    } catch {
      setNotice("No fue posible conectar con el servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label className="field-label" htmlFor="email">Correo electrónico</label>
      <div className="input-wrap">
        <Mail className="input-icon" size={17} aria-hidden="true" />
        <input id="email" name="email" type="email" autoComplete="email" maxLength={320} placeholder="nombre@empresa.com" required />
      </div>

      <div className="password-label-row">
        <label className="field-label" htmlFor="password">Contraseña</label>
      </div>
      <div className="input-wrap">
        <LockKeyhole className="input-icon" size={17} aria-hidden="true" />
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby="password-hint" required />
      </div>
      <p className="form-notice" id="password-hint">Mínimo 12 caracteres y máximo 72 bytes en UTF-8.</p>

      <div className="password-label-row">
        <label className="field-label" htmlFor="confirmation">Confirmar contraseña</label>
      </div>
      <div className="input-wrap">
        <LockKeyhole className="input-icon" size={17} aria-hidden="true" />
        <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
      </div>

      <button className="submit-button" type="submit" disabled={isSubmitting}>
        <span>{isSubmitting ? "Creando..." : "Crear cuenta"}</span>
        <ArrowUpRight size={18} aria-hidden="true" />
      </button>
      <p className="form-notice" role="status" aria-live="polite">{notice}</p>
    </form>
  );
}
