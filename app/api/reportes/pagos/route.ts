import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PAGO_PAGADO } from "@/lib/catalogs";

export const runtime = "nodejs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(value: string | null) {
  if (!value) return null;
  if (!DATE.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : date;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });

  const params = new URL(request.url).searchParams;
  const desde = parseDate(params.get("desde"));
  const hasta = parseDate(params.get("hasta"));
  if (desde === undefined || hasta === undefined) return NextResponse.json({ error: "Fecha no válida." }, { status: 400 });
  if (desde && hasta && desde > hasta) return NextResponse.json({ error: "La fecha inicial no puede ser mayor a la final." }, { status: 400 });

  const rawCliente = params.get("idCliente");
  const idCliente = rawCliente ? Number(rawCliente) : null;
  if (rawCliente && (!Number.isInteger(idCliente) || (idCliente as number) < 1)) {
    return NextResponse.json({ error: "Cliente no válido." }, { status: 400 });
  }

  const pagos = await prisma.dRecibo.findMany({
    where: {
      estatusPago: { descripcion: PAGO_PAGADO },
      ...(desde || hasta ? { fechaPago: { ...(desde ? { gte: desde } : {}), ...(hasta ? { lte: hasta } : {}) } } : {}),
      ...(idCliente ? { recibo: { idCliente } } : {}),
    },
    include: { recibo: { include: { cliente: true, planRenta: true } } },
    orderBy: [{ fechaPago: "asc" }, { id: "asc" }],
    take: 5000,
  });

  const porFecha = new Map<string, { fecha: string; total: number; clientes: Map<number, { idCliente: number; cliente: string; total: number; pagos: number }> }>();
  let total = 0;

  for (const pago of pagos) {
    const c = pago.recibo.cliente;
    const monto = Number(pago.totalAPagar);
    const fecha = pago.fechaPago ? pago.fechaPago.toISOString().slice(0, 10) : "Sin fecha";
    let grupo = porFecha.get(fecha);
    if (!grupo) {
      grupo = { fecha, total: 0, clientes: new Map() };
      porFecha.set(fecha, grupo);
    }
    let cliente = grupo.clientes.get(c.id);
    if (!cliente) {
      cliente = { idCliente: c.id, cliente: [c.nombre, c.apellidoPaterno, c.apellidoMaterno].filter(Boolean).join(" "), total: 0, pagos: 0 };
      grupo.clientes.set(c.id, cliente);
    }
    cliente.total += monto;
    cliente.pagos += 1;
    grupo.total += monto;
    total += monto;
  }

  const grupos = [...porFecha.values()]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((g) => ({ fecha: g.fecha, total: g.total, clientes: [...g.clientes.values()].sort((a, b) => a.cliente.localeCompare(b.cliente, "es")) }));
  return NextResponse.json({ grupos, total, cantidad: pagos.length }, { headers: { "Cache-Control": "no-store" } });
}