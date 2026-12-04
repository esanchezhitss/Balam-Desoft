export type FieldType = "text" | "int" | "decimal" | "date" | "ref" | "bool";

export type Field = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  ref?: string;
  hint?: string;
};

export type Resource = {
  title: string;
  singular: string;
  labelFields: string[];
  fields: Field[];
  searchable?: boolean;
  adminOnly?: boolean;
};

const descripcion: Field[] = [{ key: "descripcion", label: "Descripción", type: "text", required: true, max: 100 }];

export const resources: Record<string, Resource> = {
  clientes: {
    title: "Clientes",
    singular: "cliente",
    labelFields: ["nombre", "apellidoPaterno", "apellidoMaterno"],
    fields: [
      { key: "nombre", label: "Nombre", type: "text", required: true, max: 100 },
      { key: "apellidoPaterno", label: "Apellido paterno", type: "text", required: true, max: 100 },
      { key: "apellidoMaterno", label: "Apellido materno", type: "text", max: 100 },
      { key: "direccion", label: "Dirección", type: "text", max: 100 },
      { key: "telefono", label: "Teléfono", type: "text", max: 20 },
      { key: "referencias", label: "Referencias", type: "text", max: 100 },
      { key: "telReferencia", label: "Tel. referencia", type: "text", max: 100 },
      { key: "curp", label: "CURP", type: "text", max: 18 },
      { key: "ine", label: "INE", type: "text", max: 100 },
    ],
  },
  "estatus-pago": { title: "Estatus de pago", singular: "estatus de pago", labelFields: ["descripcion"],   fields: descripcion, adminOnly: true },
    "estatus-recibo": { title: "Estatus de recibo", singular: "estatus de recibo", labelFields: ["descripcion"], fields: descripcion, adminOnly: true },
  planes: {
    title: "Planes de renta",
    singular: "plan de renta",
    labelFields: ["descPlan"],
    fields: [
      { key: "descPlan", label: "Plan", type: "text", required: true, max: 100 },
      { key: "numeroRecibos", label: "Número de recibos", type: "int", required: true },
      { key: "costoPlan", label: "Costo del plan", type: "decimal", required: true },
      { key: "descuento", label: "Descuento", type: "decimal" },
      { key: "activo", label: "Estatus", type: "bool" },
    ],
  },
  recibos: {
    title: "Asignacion de Plan",
    singular: "asignación de plan",
    labelFields: [],
    fields: [
      { key: "fechaContrato", label: "Fecha de contrato", type: "date", required: true },
      { key: "idCliente", label: "Cliente", type: "ref", ref: "clientes", required: true },
      { key: "idPlanRenta", label: "Plan de renta", type: "ref", ref: "planes", required: true },
      { key: "idEstatusRecibo", label: "Estatus", type: "ref", ref: "estatus-recibo", hint: "Por omisión: PENDIENTE" },
      { key: "fechaVencimiento", label: "Fecha de vencimiento", type: "date", hint: "Por omisión: contrato + número de recibos en meses" },
      { key: "costoTotalPagar", label: "Costo total a pagar", type: "decimal", hint: "Por omisión: costo del plan - descuento" },
    ],
  },
  pagos: {
    title: "Pagos",
    singular: "pago",
    labelFields: [],
    searchable: true,
    fields: [
      { key: "idRecibo", label: "Recibo", type: "ref", ref: "recibos", required: true },
      { key: "idEstatusPago", label: "Estatus de pago", type: "ref", ref: "estatus-pago", required: true },
      { key: "fechaPago", label: "Fecha de pago", type: "date" },
      { key: "totalAPagar", label: "Total a pagar", type: "decimal", required: true },
    ],
  },
};

export function recordLabel(resource: Resource, row: Record<string, unknown>): string {
  if (row.activo === false) return `${recordLabelBase(resource, row)} (INACTIVO)`;
  return recordLabelBase(resource, row);
}

function recordLabelBase(resource: Resource, row: Record<string, unknown>): string {
  const cliente = row.cliente as Record<string, unknown> | undefined;
  const plan = row.planRenta as Record<string, unknown> | undefined;
  if (cliente && plan) {
    return `#${row.id} — ${recordLabel(resources.clientes, cliente)} — ${plan.descPlan}`;
  }
  if (resource.labelFields.length === 0) return `#${row.id}`;
  return resource.labelFields.map((key) => row[key]).filter(Boolean).join(" ");
}
