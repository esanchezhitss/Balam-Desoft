"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

export default function LogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) window.location.assign("/");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <button className="logout-button" type="button" onClick={handleLogout} disabled={isLoggingOut}>
      <LogOut size={15} aria-hidden="true" />
      <span>{isLoggingOut ? "Cerrando..." : "Cerrar sesión"}</span>
    </button>
  );
}