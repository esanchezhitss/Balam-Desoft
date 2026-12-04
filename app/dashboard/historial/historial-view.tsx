"use client";

import { Fragment, useState, type FormEvent } from "react";
import { recordLabel, resources } from "@/lib/resources";

type Row = Record<string, unknown> & { id: number };
type Detalle = { totalAPagar: string; fechaPago: string | null; estatusPago: { descripcion: string } };

async function request(url: string) {
  const response = await fetch(url);
  const result = await response.json().catch(() => ({})) as { error?: string; rows?: Row[] };
  if (!response.ok) throw new Error(result.error ?? "No fue posible cargar los datos.");
  return result.rows ?? [];
}

const date = (value: unknown) => (value ? String(value).slice(0, 10) : "");
const money = (value: number) => value.toFixed(2);

export default function HistorialView() {
  const [query, setQuery] = useState("");
  const [clientes, setClientes] = useState<Row[] | null>(null);
  const [cliente, setCliente] = useState<Row | null>(null);
  const [recibos, setRecibos] = useState<Row[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const fail = (error: unknown) => setNotice(error instanceof Error ? error.message : "Ocurrió un error.");

  async function buscar(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setCliente(null);
    setRecibos([]);
    const q = query.trim();
    if (!q) { setClientes(null); setNotice("Escribe un dato para buscar al cliente."); return; }
    try { setClientes(await request(`/api/crud/clientes?q=${encodeURIComponent(q)}`)); } catch (error) { fail(error); }
  }

  async function elegir(row: Row) {
    setNotice("");
    setCliente(row);
    setOpen(null);
    try { setRecibos(await request(`/api/crud/recibos?idCliente=${row.id}&resumen=1`)); } catch (error) { fail(error); }
  }

  return (
    <>
      <form className="crud-search" role="search" onSubmit={buscar}>
        <input
          className="crud-input"
          type="search"
          value={query}
          maxLength={100}
          placeholder="Buscar cliente por ID, CURP, nombre o teléfono"
          aria-label="Buscar cliente por ID, CURP, nombre o teléfono"
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="submit-button" type="submit"><span>Buscar</span></button>
      </form>
      <p className="form-notice" role="status" aria-live="polite">{notice}</p>

      {clientes && (
        <div className="crud-table-wrap">
          <table className="crud-table">
            <thead><tr><th>ID</th><th>Nombre</th><th>CURP</th><th>Teléfono</th><th /></tr></thead>
            <tbody>
              {clientes.length === 0 && <tr><td colSpan={5}>Sin coincidencias.</td></tr>}
              {clientes.map((c) => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td>{recordLabel(resources.clientes, c)}</td>
                  <td>{String(c.curp ?? "")}</td>
                  <td>{String(c.telefono ?? "")}</td>
                  <td><button className="text-button" type="button" onClick={() => void elegir(c)}>{cliente?.id === c.id ? "Seleccionado" : "Ver historial"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cliente && (
        <div className="crud-table-wrap">
          <h2 className="crud-subtitle">Planes de {recordLabel(resources.clientes, cliente)}</h2>
          <table className="crud-table">
            <thead>
              <tr><th>Recibo</th><th>Plan</th><th>Contrato</th><th>Vencimiento</th><th>Estatus</th><th>Pagos</th><th>Pagado</th><th>Pendiente</th><th /></tr>
            </thead>
            <tbody>
              {recibos.length === 0 && <tr><td colSpan={9}>El cliente no tiene planes contratados.</td></tr>}
              {recibos.map((r) => {
                const detalles = (r.detalles as Detalle[] | undefined) ?? [];
                const vigentes = detalles.filter((d) => d.estatusPago.descripcion !== "CANCELADO");
                const pagados = vigentes.filter((d) => d.estatusPago.descripcion === "PAGADO");
                const pagado = pagados.reduce((sum, d) => sum + Number(d.totalAPagar), 0);
                const pendiente = vigentes.filter((d) => d.estatusPago.descripcion !== "PAGADO").reduce((sum, d) => sum + Number(d.totalAPagar), 0);
                return (
                  <Fragment key={r.id}>
                    <tr>
                      <td>#{r.id}</td>
                      <td>{String((r.planRenta as Row | undefined)?.descPlan ?? "")}</td>
                      <td>{date(r.fechaContrato)}</td>
                      <td>{date(r.fechaVencimiento)}</td>
                      <td>{String((r.estatusRecibo as Row | undefined)?.descripcion ?? "")}</td>
                      <td>{pagados.length} de {vigentes.length}</td>
                      <td>{money(pagado)}</td>
                      <td>{money(pendiente)}</td>
                      <td><button className="text-button" type="button" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? "Ocultar" : "Ver pagos"}</button></td>
                    </tr>
                    {open === r.id && (
                      <tr>
                        <td colSpan={9}>
                          {detalles.length === 0 ? "Sin pagos." : detalles.map((d, i) => (
                            <div key={i}>Pago {i + 1}: {d.totalAPagar} — {d.estatusPago.descripcion}{d.fechaPago ? ` — ${date(d.fechaPago)}` : ""}</div>
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
