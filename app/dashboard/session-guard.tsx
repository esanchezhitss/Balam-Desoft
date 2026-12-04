"use client";

import { useEffect } from "react";

const CHECK_INTERVAL_MS = 30_000;

export default function SessionGuard() {
  useEffect(() => {
    let redirecting = false;

    async function check() {
      if (redirecting) return;
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        if (response.status === 401) {
          redirecting = true;
          window.location.replace("/");
        }
      } catch {
        // Sin conexión: se vuelve a intentar en la siguiente verificación.
      }
    }

    const timer = window.setInterval(check, CHECK_INTERVAL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
    };
  }, []);

  return null;
}
