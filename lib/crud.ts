import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSameOrigin } from "@/lib/request-security";
import { PAGO_CANCELADO, PAGO_PENDIENTE, PAGO_PAGADO, RECIBO_PENDIENTE, RECIBO_TERMINADO } from "@/lib/catalogs";
import { resources, type Field } from "@/lib/resources";

type Delegate = {
  findMany(args?: object): Promise<unknown[]>;
  findUnique(args: object): Promise<unknown>;
  create(args: object): Promise<unknown>;
  update(args: object): Promise<unknown>;
  delete(args: object): Promise<unknown>;
};

const delegates: Record<string, Delegate> = {
  clientes: prisma.cliente,
  "estatus-pago": prisma.estatusPago,
  "estatus-recibo": prisma.estatusRecibo,
  planes: prisma.planRenta,
  recibos: prisma.recibo,
  pagos: prisma.dRecibo,
} as unknown as Record<string, Delegate>;

const userOwned = new Set(["recibos", "pagos"]);
const MAX_DECIMAL = 99999999.99;

class InputError extends Error {}

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function parseValue(field: Field, raw: unknown): unknown {
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) return null;

  switch (field.type) {
    case "text": {
      if (typeof raw !== "string" || raw.trim().length > (field.max ?? 100)) throw new InputError(`${field.label} no es válido.`);
      return raw.trim();
    }
    case "int":
    case "ref": {
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0 || value > 2147483647) throw new InputError(`${field.label} no es válido.`);
      return value;
    }
    case "decimal": {
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || value > MAX_DECIMAL) throw new InputError(`${field.label} no es válido.`);
      return value;
    }
    case "bool": {
      if (raw !== true && raw !== false && raw !== "true" && raw !== "false") throw new InputError(`${field.label} no es válido.`);
      return raw === true || raw === "true";
    }
    case "date": {
      if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new InputError(`${field.label} no es válida.`);
      const date = new Date(`${raw}T00:00:00Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) throw new InputError(`${field.label} no es válida.`);
      return date;
    }
  }
}

function parseBody(resourceKey: string, body: unknown, partial: boolean) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new InputError("Datos no válidos.");
  const source = body as Record<string, unknown>;
  const data: Record<string, unknown> = {};

  for (const field of resources[resourceKey].fields) {
    if (partial && !(field.key in source)) continue;
    const value = parseValue(field, source[field.key]);
    if (value === null && field.required) throw new InputError(`${field.label} es obligatorio.`);
    if (value !== null) data[field.key] = value;
    else if (partial) data[field.key] = null;
  }
  return data;
}

function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}

function roundCents(value: number) {
  return Math.round(value * 100) / 100;
}

const isFichas = (plan: { descPlan: string }) => plan.descPlan.toLowerCase().includes("ficha");

async function checkPagoFitsRecibo(idRecibo: number, total: number, excludeId?: number) {
  const recibo = await prisma.recibo.findUnique({ where: { id: idRecibo }, include: { planRenta: true } });
  if (!recibo) throw new InputError("El recibo no existe.");

  const others = await prisma.dRecibo.aggregate({
    where: { idRecibo, ...(excludeId ? { id: { not: excludeId } } : {}) },
    _count: true,
    _sum: { totalAPagar: true },
  });
  if (others._count >= recibo.planRenta.numeroRecibos) {
    throw new InputError(`El recibo ya tiene los ${recibo.planRenta.numeroRecibos} pagos que incluye su plan.`);
  }
  // En planes por fichas el monto depende de las fichas vendidas, no del costo del plan.
  if (!isFichas(recibo.planRenta) && roundCents(Number(others._sum.totalAPagar ?? 0) + total) > Number(recibo.costoTotalPagar)) {
    throw new InputError("Los pagos superan el costo total del recibo.");
  }
}

async function syncReciboStatus(idRecibo: number) {
  const recibo = await prisma.recibo.findUnique({ where: { id: idRecibo }, include: { estatusRecibo: true } });
  if (!recibo || recibo.estatusRecibo.descripcion === "CANCELADO") return;

  const pagos = await prisma.dRecibo.findMany({ where: { idRecibo }, include: { estatusPago: true } });
  const activos = pagos.filter((p) => p.estatusPago.descripcion !== PAGO_CANCELADO);
  const terminado = activos.length > 0 && activos.every((p) => p.estatusPago.descripcion === PAGO_PAGADO);
  const target = terminado ? RECIBO_TERMINADO : recibo.estatusRecibo.descripcion === RECIBO_TERMINADO ? RECIBO_PENDIENTE : null;
  if (!target || target === recibo.estatusRecibo.descripcion) return;

  const status = await prisma.estatusRecibo.findFirst({ where: { descripcion: target } })
    ?? await prisma.estatusRecibo.create({ data: { descripcion: target } });
  await prisma.recibo.update({ where: { id: idRecibo }, data: { idEstatusRecibo: status.id } });
}

async function syncFichasTotal(idRecibo: number) {
  const recibo = await prisma.recibo.findUnique({ where: { id: idRecibo }, include: { planRenta: true } });
  if (!recibo || !isFichas(recibo.planRenta)) return;
  const sum = await prisma.dRecibo.aggregate({ where: { idRecibo }, _sum: { totalAPagar: true } });
  await prisma.recibo.update({ where: { id: idRecibo }, data: { costoTotalPagar: sum._sum.totalAPagar ?? 0 } });
}

async function validateUpdate(resource: string, id: number, data: Record<string, unknown>) {
  if (resource === "recibos") {
    const current = await prisma.recibo.findUnique({ where: { id }, include: { planRenta: true } });
    if (!current) throw new InputError("Registro no encontrado.");
    if (data.idCliente !== undefined && data.idCliente !== current.idCliente) {
      throw new InputError("No se puede cambiar el cliente de un recibo; elimínalo y crea uno nuevo.");
    }
    if (data.idPlanRenta !== undefined && data.idPlanRenta !== current.idPlanRenta) {
      throw new InputError("No se puede cambiar el plan de un recibo; elimínalo y crea uno nuevo.");
    }
    for (const key of ["fechaVencimiento", "costoTotalPagar", "idEstatusRecibo"]) {
      if (data[key] === null) delete data[key];
    }
    if (typeof data.costoTotalPagar === "number" && !isFichas(current.planRenta)) {
      const paid = await prisma.dRecibo.aggregate({ where: { idRecibo: id }, _sum: { totalAPagar: true } });
      if (data.costoTotalPagar < Number(paid._sum.totalAPagar ?? 0)) {
        throw new InputError("El costo total no puede ser menor que la suma de sus pagos.");
      }
    }
  }

  if (resource === "pagos") {
    const current = await prisma.dRecibo.findUnique({ where: { id } });
    if (!current) throw new InputError("Registro no encontrado.");
    if (data.idRecibo !== undefined && data.idRecibo !== current.idRecibo) {
      throw new InputError("No se puede cambiar el recibo de un pago.");
    }
    if (typeof data.totalAPagar === "number") {
      const recibo = await prisma.recibo.findUnique({ where: { id: current.idRecibo }, include: { planRenta: true } });
      const status = await prisma.estatusPago.findUnique({ where: { id: current.idEstatusPago } });
      if (status?.descripcion === PAGO_PAGADO && recibo && isFichas(recibo.planRenta)) {
        throw new InputError("No se puede modificar el monto de un pago ya registrado.");
      }
      await checkPagoFitsRecibo(current.idRecibo, data.totalAPagar, id);
    }
  }
}

async function createRecibo(data: Record<string, unknown>, userId: string) {
  const plan = await prisma.planRenta.findUnique({ where: { id: data.idPlanRenta as number } });
  if (!plan) throw new InputError("El plan de renta no existe.");
  if (!plan.activo) throw new InputError("El plan de renta está inactivo.");

  const fechaContrato = data.fechaContrato as Date;
  const total = (data.costoTotalPagar as number | undefined)
    ?? Math.max(roundCents(Number(plan.costoPlan) - Number(plan.descuento)), 0);

  return prisma.$transaction(async (tx) => {
    let idEstatusRecibo = data.idEstatusRecibo as number | undefined;
    if (!idEstatusRecibo) {
      const pendienteRecibo = await tx.estatusRecibo.findFirst({ where: { descripcion: RECIBO_PENDIENTE } })
        ?? await tx.estatusRecibo.create({ data: { descripcion: RECIBO_PENDIENTE } });
      idEstatusRecibo = pendienteRecibo.id;
    }

    const recibo = await tx.recibo.create({
      data: {
        fechaContrato,
        fechaVencimiento: (data.fechaVencimiento as Date | undefined) ?? addMonths(fechaContrato, plan.numeroRecibos),
        costoTotalPagar: total,
        idPlanRenta: plan.id,
        idCliente: data.idCliente as number,
        idEstatusRecibo,
        idUsuario: userId,
      },
    });

    if (plan.numeroRecibos > 0) {
      const pendiente = await tx.estatusPago.findFirst({ where: { descripcion: PAGO_PENDIENTE } })
        ?? await tx.estatusPago.create({ data: { descripcion: PAGO_PENDIENTE } });
      const cuota = roundCents(total / plan.numeroRecibos);
      const cuotas = Array.from({ length: plan.numeroRecibos }, (_, index) => ({
        idRecibo: recibo.id,
        idEstatusPago: pendiente.id,
        idUsuario: userId,
        totalAPagar: index === plan.numeroRecibos - 1 ? roundCents(total - cuota * (plan.numeroRecibos - 1)) : cuota,
      }));
      await tx.dRecibo.createMany({ data: cuotas });
    }
    return recibo;
  });
}

function errorResponse(error: unknown) {
  if (error instanceof InputError) return fail(error.message, 400);
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return fail("Este cliente ya tiene contratado ese plan.", 409);
    if (error.code === "P2025") return fail("Registro no encontrado.", 404);
    if (error.code === "P2003") return fail("El registro está relacionado con otros datos o hace referencia a uno inexistente.", 409);
  }
  console.error("Error en CRUD:", error);
  return fail("No fue posible completar la operación.", 500);
}

type Context = { params: Promise<{ resource: string; id?: string }> };

async function guard(request: Request, context: Context, mutating: boolean) {
  if (mutating && !isSameOrigin(request)) return { response: fail("Solicitud no válida.", 403) };
  const user = await getCurrentUser();
  if (!user) return { response: fail("Inicia sesión para continuar.", 401) };
  const params = await context.params;
  if (!Object.hasOwn(resources, params.resource)) return { response: fail("Recurso no encontrado.", 404) };
  if (mutating && resources[params.resource].adminOnly && !isAdmin(user)) {
    return { response: fail("Solo el administrador puede modificar este catálogo.", 403) };
  }
  return { user, resource: params.resource, rawId: params.id };
}

function clienteSearch(q: string) {
  const text = { contains: q, mode: "insensitive" as const };
  const id = /^\d{1,9}$/.test(q) ? Number(q) : null;
  return {
    OR: [
      ...(id ? [{ id }] : []),
      { nombre: text },
      { apellidoPaterno: text },
      { apellidoMaterno: text },
      { curp: text },
      { telefono: text },
    ],
  };
}

export async function list(request: Request, context: Context) {
  const g = await guard(request, context, false);
  if (g.response) return g.response;
  try {
    const params = new URL(request.url).searchParams;
    const q = params.get("q")?.trim().slice(0, 100);
    const idCliente = parseId(params.get("idCliente") ?? "");
    const idRecibo = parseId(params.get("idRecibo") ?? "");
    const idEstatus = parseId(params.get("idEstatus") ?? "");
    const abiertos = params.get("abiertos") === "1";
    const resumen = params.get("resumen") === "1";
    let where: object | undefined;
    if (g.resource === "clientes" && q) where = clienteSearch(q);
    else if (g.resource === "recibos") where = { ...(idCliente ? { idCliente } : {}), ...(idEstatus ? { idEstatusRecibo: idEstatus } : {}), ...(abiertos ? { estatusRecibo: { descripcion: { notIn: [RECIBO_TERMINADO, "CANCELADO"] } } } : {}), ...(q ? { cliente: clienteSearch(q) } : {}) };
    else if (g.resource === "pagos") where = { ...(idRecibo ? { idRecibo } : {}), ...(q ? { recibo: { cliente: clienteSearch(q) } } : {}) };
    const include = g.resource === "recibos" ? { cliente: true, planRenta: true, estatusRecibo: true, ...(resumen ? { detalles: { select: { totalAPagar: true, fechaPago: true, estatusPago: { select: { descripcion: true } } } } } : {}) } : undefined;
    const rows = await delegates[g.resource!].findMany({ where, orderBy: { id: "desc" }, take: 500, include });
    return NextResponse.json({ rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function create(request: Request, context: Context) {
  const g = await guard(request, context, true);
  if (g.response) return g.response;
  try {
    const data = parseBody(g.resource!, await request.json().catch(() => null), false);
    if (g.resource === "pagos") await checkPagoFitsRecibo(data.idRecibo as number, data.totalAPagar as number);
    const row = g.resource === "recibos"
      ? await createRecibo(data, g.user!.id)
      : await delegates[g.resource!].create({ data: userOwned.has(g.resource!) ? { ...data, idUsuario: g.user!.id } : data });
    if (g.resource === "pagos") await syncReciboStatus((row as { idRecibo: number }).idRecibo);
    return NextResponse.json({ row }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function update(request: Request, context: Context) {
  const g = await guard(request, context, true);
  if (g.response) return g.response;
  const id = parseId(g.rawId ?? "");
  if (!id) return fail("Identificador no válido.", 400);
  try {
    const data = parseBody(g.resource!, await request.json().catch(() => null), true);
    await validateUpdate(g.resource!, id, data);
    const row = await delegates[g.resource!].update({ where: { id }, data });
    if (g.resource === "pagos") {
      const idRecibo = (row as { idRecibo: number }).idRecibo;
      if (typeof data.totalAPagar === "number") await syncFichasTotal(idRecibo);
      await syncReciboStatus(idRecibo);
    }
    return NextResponse.json({ row });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function remove(request: Request, context: Context) {
  const g = await guard(request, context, true);
  if (g.response) return g.response;
  const id = parseId(g.rawId ?? "");
  if (!id) return fail("Identificador no válido.", 400);
  try {
    const removed = await delegates[g.resource!].delete({ where: { id } });
    if (g.resource === "pagos") await syncReciboStatus((removed as { idRecibo: number }).idRecibo);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
