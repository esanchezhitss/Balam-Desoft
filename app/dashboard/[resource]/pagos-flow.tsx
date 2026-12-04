"use client";

import { useState, type FormEvent } from "react";
import { recordLabel, resources } from "@/lib/resources";
import { PAGO_CANCELADO, PAGO_PAGADO } from "@/lib/catalogs";

type Row = Record<string, unknown> & { id: number };

async function request(url: string, method = "GET", body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({})) as { error?: string; rows?: Row[]; row?: Row };
  if (!response.ok) throw new Error(result.error ?? "No fue posible completar la operación.");
  return result;
}

const date = (value: unknown) => (value ? String(value).slice(0, 10) : "");

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export default function PagosFlow() {
  const [query, setQuery] = useState("");
  const [clientes, setClientes] = useState<Row[] | null>(null);
  const [cliente, setCliente] = useState<Row | null>(null);
  const [recibos, setRecibos] = useState<Row[]>([]);
  const [recibo, setRecibo] = useState<Row | null>(null);
  const [pagos, setPagos] = useState<Row[]>([]);
  const [estatus, setEstatus] = useState<Row[]>([]);
  const [notice, setNotice] = useState("");
  const [toPay, setToPay] = useState<{ pago: Row; number: number; editOnly: boolean } | null>(null);
  const [amount, setAmount] = useState("");
  const [confirming, setConfirming] = useState(false);

  const fail = (error: unknown) => setNotice(error instanceof Error ? error.message : "Ocurrió un error.");

  async function buscar(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setCliente(null);
    setRecibo(null);
    setRecibos([]);
    setPagos([]);
    const q = query.trim();
    if (!q) { setClientes(null); setNotice("Escribe un dato para buscar al cliente."); return; }
    try {
      setClientes((await request(`/api/crud/clientes?q=${encodeURIComponent(q)}`)).rows ?? []);
    } catch (error) { fail(error); }
  }

  async function elegirCliente(row: Row) {
    setNotice("");
    setCliente(row);
    setRecibo(null);
    setPagos([]);
    try {
      setRecibos((await request(`/api/crud/recibos?idCliente=${row.id}&abiertos=1`)).rows ?? []);
    } catch (error) { fail(error); }
  }

  async function cargarPagos(row: Row) {
    const [list, status] = await Promise.all([
      request(`/api/crud/pagos?idRecibo=${row.id}`),
      request("/api/crud/estatus-pago"),
    ]);
    setPagos([...(list.rows ?? [])].sort((a, b) => a.id - b.id));
    setEstatus(status.rows ?? []);
  }

  async function elegirRecibo(row: Row) {
    setNotice("");
    setRecibo(row);
    try { await cargarPagos(row); } catch (error) { fail(error); }
  }

  async function pagar(pago: Row, amount: string | null, editOnly: boolean) {
    if (!recibo) return;
    setNotice("");
    try {
      const body: Record<string, unknown> = {};
      if (amount !== null) body.totalAPagar = amount;
      if (!editOnly) {
        const pagado = estatus.find((s) => s.descripcion === PAGO_PAGADO);
        if (!pagado) throw new Error("Falta el estatus PAGADO en el catálogo de estatus de pago.");
        body.idEstatusPago = pagado.id;
        body.fechaPago = today();
      }
      await request(`/api/crud/pagos/${pago.id}`, "PUT", body);
      const refreshed = (await request(`/api/crud/recibos?idCliente=${recibo.idCliente}&abiertos=1`)).rows ?? [];
      setRecibos(refreshed);
      setRecibo(refreshed.find((r) => r.id === recibo.id) ?? recibo);
      await cargarPagos(recibo);
      setNotice(editOnly ? `Monto del pago #${pago.id} actualizado.` : `Pago #${pago.id} registrado.`);
    } catch (error) { fail(error); }
  }

  const fichas = String((recibo?.planRenta as Row | undefined)?.descPlan ?? "").toLowerCase().includes("ficha");

  const statusName = (id: unknown) => String(estatus.find((s) => s.id === id)?.descripcion ?? `#${id}`);
  const isPaid = (pago: Row) => statusName(pago.idEstatusPago) === PAGO_PAGADO;
  const isCancelled = (pago: Row) => statusName(pago.idEstatusPago) === PAGO_CANCELADO;
  const pendiente = pagos.filter((p) => !isPaid(p) && !isCancelled(p)).reduce((sum, p) => sum + Number(p.totalAPagar), 0);

  return (
    <>
      <form className="crud-search" role="search" onSubmit={buscar}>
        <input
          className="crud-input"
          type="search"
          value={query}
          maxLength={100}
          placeholder="1. Buscar cliente por ID, CURP, nombre o teléfono"
          aria-label="Buscar cliente por ID, CURP, nombre o teléfono"
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="submit-button" type="submit"><span>Buscar</span></button>
      </form>
      <p className="form-notice" role="status" aria-live="polite">{notice}</p>

      {clientes && (
        <div className="crud-table-wrap">
          <h2 className="crud-subtitle">2. Selecciona el cliente</h2>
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
                  <td><button className="text-button" type="button" onClick={() => void elegirCliente(c)}>{cliente?.id === c.id ? "Seleccionado" : "Seleccionar"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cliente && (
        <div className="crud-table-wrap">
          <h2 className="crud-subtitle">3. Recibos de {recordLabel(resources.clientes, cliente)}</h2>
          <table className="crud-table">
            <thead><tr><th>Recibo</th><th>Plan</th><th>Contrato</th><th>Vencimiento</th><th>Total</th><th /></tr></thead>
            <tbody>
              {recibos.length === 0 && <tr><td colSpan={6}>El cliente no tiene recibos.</td></tr>}
              {recibos.map((r) => (
                <tr key={r.id}>
                  <td>#{r.id}</td>
                  <td>{String((r.planRenta as Row | undefined)?.descPlan ?? "")}</td>
                  <td>{date(r.fechaContrato)}</td>
                  <td>{date(r.fechaVencimiento)}</td>
                  <td>{String(r.costoTotalPagar)}</td>
                  <td><button className="text-button" type="button" onClick={() => void elegirRecibo(r)}>{recibo?.id === r.id ? "Seleccionado" : "Ver detalle"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {recibo && (
        <div className="crud-table-wrap">
          <h2 className="crud-subtitle">4. Detalle a pagar del recibo #{recibo.id} — pendiente: {pendiente.toFixed(2)}</h2>
          <table className="crud-table">
            <thead><tr><th>Pago</th><th>Total a pagar</th><th>Estatus</th><th>Fecha de pago</th><th /></tr></thead>
            <tbody>
              {pagos.length === 0 && <tr><td colSpan={5}>El recibo no tiene detalle.</td></tr>}
              {pagos.map((p, index) => (
                <tr key={p.id}>
                  <td>{index + 1}</td>
                  <td>{String(p.totalAPagar)}</td>
                  <td>{statusName(p.idEstatusPago)}</td>
                  <td>{date(p.fechaPago)}</td>
                  <td>{!isPaid(p) && !isCancelled(p) && (
                    <>
                      <button className="text-button" type="button" onClick={() => { setAmount(String(p.totalAPagar)); setToPay({ pago: p, number: index + 1, editOnly: false }); }}>Registrar pago</button>
                      {fichas && <button className="text-button" type="button" onClick={() => { setAmount(String(p.totalAPagar)); setToPay({ pago: p, number: index + 1, editOnly: true }); }}>Editar monto</button>}
                    </>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {toPay && recibo && cliente && (
        <div className="modal-backdrop" onClick={() => !confirming && setToPay(null)}>
          <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="pay-title" onClick={(event) => event.stopPropagation()}>
            <h2 id="pay-title" className="crud-subtitle">{toPay.editOnly ? "Editar monto" : "Confirmar pago"}</h2>
            <dl className="modal-details">
              <dt>Cliente</dt><dd>{recordLabel(resources.clientes, cliente)}</dd>
              <dt>Recibo</dt><dd>#{recibo.id} — {String((recibo.planRenta as Row | undefined)?.descPlan ?? "")}</dd>
              <dt>Pago</dt><dd>{toPay.number} de {pagos.length}</dd>
              <dt>Total a pagar</dt>
              <dd>
                {fichas ? (
                  <input className="crud-input" type="number" min={0} step="0.01" value={amount} aria-label="Total a pagar según fichas vendidas" onChange={(event) => setAmount(event.target.value)} />
                ) : String(toPay.pago.totalAPagar)}
              </dd>
              {!toPay.editOnly && <><dt>Fecha de pago</dt><dd>{today()}</dd></>}
            </dl>
            {!toPay.editOnly && <p>¿Realmente deseas registrar este pago?</p>}
            <div className="modal-actions">
              <button className="text-button" type="button" disabled={confirming} onClick={() => setToPay(null)}>Cancelar</button>
              <button className="submit-button" type="button" disabled={confirming || (fichas && amount.trim() === "")} onClick={() => { setConfirming(true); void pagar(toPay.pago, fichas ? amount : null, toPay.editOnly).finally(() => { setConfirming(false); setToPay(null); }); }}>
                <span>{confirming ? "Guardando..." : toPay.editOnly ? "Guardar monto" : "Sí, registrar pago"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
