"use client";

import { useEffect, useState, type FormEvent } from "react";

type Grupo = {
  fecha: string;
  total: number;
  clientes: { idCliente: number; cliente: string; total: number; pagos: number }[];
};
type Resumen = { grupos: Grupo[]; total: number; cantidad: number };
type ClienteOption = { id: number; nombre: string; apellidoPaterno?: string | null; apellidoMaterno?: string | null };

const money = (value: number) => value.toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export default function ResumenPagosView() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [idCliente, setIdCliente] = useState("");
  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/crud/clientes")
      .then((response) => response.json())
      .then((result: { rows?: ClienteOption[] }) => setClientes(result.rows ?? []))
      .catch(() => setNotice("No fue posible cargar los clientes."));
  }, []);

  async function consultar(event?: FormEvent) {
    event?.preventDefault();
    setNotice("");
    const query = new URLSearchParams();
    if (desde) query.set("desde", desde);
    if (hasta) query.set("hasta", hasta);
    if (idCliente) query.set("idCliente", idCliente);
    setLoading(true);
    try {
      const response = await fetch(`/api/reportes/pagos?${query}`);
      const result = await response.json().catch(() => ({})) as Partial<Resumen> & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible consultar.");
      setResumen(result as Resumen);
    } catch (error) {
      setResumen(null);
      setNotice(error instanceof Error ? error.message : "No fue posible consultar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="login-form crud-form" onSubmit={consultar}>
        <label className="field">
          <span>Desde</span>
          <input className="crud-input" type="date" value={desde} max={hasta || undefined} onChange={(event) => setDesde(event.target.value)} />
        </label>
        <label className="field">
          <span>Hasta</span>
          <input className="crud-input" type="date" value={hasta} min={desde || undefined} onChange={(event) => setHasta(event.target.value)} />
        </label>
        <label className="field">
          <span>Cliente</span>
          <select className="crud-input" value={idCliente} onChange={(event) => setIdCliente(event.target.value)}>
            <option value="">Todos los clientes</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>{[c.nombre, c.apellidoPaterno, c.apellidoMaterno].filter(Boolean).join(" ")} (#{c.id})</option>
            ))}
          </select>
        </label>
        <button className="submit-button" type="submit" disabled={loading}><span>{loading ? "Consultando..." : "Consultar"}</span></button>
        <p className="form-notice" role="status" aria-live="polite">{notice}</p>
      </form>

      {resumen && (
        <div className="crud-table-wrap">
          <h2 className="crud-subtitle">Total pagado: {money(resumen.total)} ({resumen.cantidad} pagos)</h2>
          {resumen.grupos.length === 0 && <p>No hay pagos en el periodo seleccionado.</p>}
          {resumen.grupos.map((g) => (
            <table className="crud-table" key={g.fecha}>
              <caption>Fecha de pago: {g.fecha} — {money(g.total)}</caption>
              <thead><tr><th>Cliente</th><th>Pagos</th><th>Total pagado</th></tr></thead>
              <tbody>
                {g.clientes.map((c) => (
                  <tr key={c.idCliente}>
                    <td>{c.cliente} (#{c.idCliente})</td>
                    <td>{c.pagos}</td>
                    <td>{money(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
    </>
  );
}
