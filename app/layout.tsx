import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Iniciar sesión | Balam Desoft",
  description: "Accede a tu espacio de trabajo de Balam Desoft.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}