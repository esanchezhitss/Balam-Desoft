"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { recordLabel, resources, type Field } from "@/lib/resources";

type Row = Record<string, unknown> & { id: number };

async function request(url: string, method = "GET", body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({})) as { error?: string; rows?: Row[] };
  if (!response.ok) throw new Error(result.error ?? "No fue posible completar la operación.");
  return result;
}

function formatValue(field: Field, value: unknown, options: Record<string, Row[]>) {
  if (value === null || value === undefined) return "";
  if (field.type === "date") return String(value).slice(0, 10);
  if (field.type === "bool") return value ? "ACTIVO" : "INACTIVO";
  if (field.type === "ref" && field.ref) {
    const target = options[field.ref]?.find((row) => row.id === value);
    return target ? recordLabel(resources[field.ref], target) : `#${value}`;
  }
  return String(value);
}

export default function CrudManager({ resourceKey, readOnly = false }: { resourceKey: string; readOnly?: boolean }) {
  const resource = resources[resourceKey];
  const [rows, setRows] = useState<Row[]>([]);
  const [options, setOptions] = useState<Record<string, Row[]>>({});
  const [editing, setEditing] = useState<Row | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const refs = [...new Set(resource.fields.filter((f) => f.ref).map((f) => f.ref as string))];
      const filters = new URLSearchParams();
      if (search) filters.set("q", search);
      if (statusFilter) filters.set("idEstatus", statusFilter);
      const mainUrl = `/api/crud/${resourceKey}${filters.size ? `?${filters}` : ""}`;
      const [main, ...others] = await Promise.all([
        request(mainUrl),
        ...refs.map((ref) => request(`/api/crud/${ref}`)),
      ]);
      setRows(main.rows ?? []);
      setOptions(Object.fromEntries(refs.map((ref, i) => [ref, others[i].rows ?? []])));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No fue posible cargar los datos.");
    }
  }, [resource, resourceKey, search, statusFilter]);

  useEffect(() => { void load(); }, [load]);

  function reset() {
    setEditing(null);
    setFormKey((key) => key + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(resource.fields.map((f) => [f.key, formData.get(f.key) ?? ""]));

    setIsSubmitting(true);
    try {
      await request(editing ? `/api/crud/${resourceKey}/${editing.id}` : `/api/crud/${resourceKey}`, editing ? "PUT" : "POST", body);
      reset();
      setNotice(editing ? "Registro actualizado." : "Registro creado.");
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No fue posible guardar.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(row: Row) {
    if (!window.confirm(`¿Eliminar ${resource.singular} #${row.id}?`)) return;
    try {
      await request(`/api/crud/${resourceKey}/${row.id}`, "DELETE");
      if (editing?.id === row.id) reset();
      setNotice("Registro eliminado.");
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No fue posible eliminar.");
    }
  }

  return (
    <>
      {readOnly && <p className="form-notice">Solo el administrador puede modificar este catálogo.</p>}
      {!readOnly && <form className="login-form crud-form" key={formKey} onSubmit={handleSubmit}>
        <h2 className="crud-subtitle">{editing ? `Editar ${resource.singular} #${editing.id}` : `Nuevo ${resource.singular}`}</h2>
        {resource.fields.map((field) => {
          const id = `field-${field.key}`;
          const current = editing?.[field.key];
          const initial = field.type === "date" && current ? String(current).slice(0, 10) : current ?? "";
          return (
            <div key={field.key}>
              <label className="field-label" htmlFor={id}>{field.label}{field.required ? " *" : ""}</label>
              {field.type === "bool" ? (
                <select className="crud-input" id={id} name={field.key} defaultValue={String(current ?? true)}>
                  <option value="true">ACTIVO</option>
                  <option value="false">INACTIVO</option>
                </select>
              ) : field.type === "ref" && field.ref ? (
                <select className="crud-input" id={id} name={field.key} defaultValue={String(initial)} required={field.required}>
                  <option value="">Selecciona…</option>
                  {(options[field.ref] ?? []).map((row) => (
                    <option key={row.id} value={row.id}>{recordLabel(resources[field.ref as string], row)}</option>
                  ))}
                </select>
              ) : (
                <input
                  className="crud-input"
                  id={id}
                  name={field.key}
                  type={field.type === "date" ? "date" : field.type === "text" ? "text" : "number"}
                  step={field.type === "decimal" ? "0.01" : undefined}
                  min={field.type === "int" || field.type === "decimal" ? 0 : undefined}
                  maxLength={field.type === "text" ? field.max : undefined}
                  defaultValue={String(initial)}
                  required={field.required}
                />
              )}
              {field.hint && <p className="form-notice">{field.hint}</p>}
            </div>
          );
        })}
        <button className="submit-button" type="submit" disabled={isSubmitting}>
          <span>{isSubmitting ? "Guardando..." : editing ? "Guardar cambios" : "Crear"}</span>
        </button>
        {editing && <button className="text-button" type="button" onClick={reset}>Cancelar edición</button>}
        <p className="form-notice" role="status" aria-live="polite">{notice}</p>
      </form>}

      {resource.searchable && (
        <form
          className="crud-search"
          role="search"
          onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()); }}
        >
          <input
            className="crud-input"
            type="search"
            value={query}
            maxLength={100}
            placeholder="Buscar por ID de cliente, CURP, nombre o teléfono"
            aria-label="Buscar por ID de cliente, CURP, nombre o teléfono"
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="submit-button" type="submit"><span>Buscar</span></button>
          {search && (
            <button className="text-button" type="button" onClick={() => { setQuery(""); setSearch(""); }}>Limpiar</button>
          )}
        </form>
      )}

      {resourceKey === "recibos" && (
        <div className="crud-search">
          <label className="field-label" htmlFor="filter-status">Filtrar por estatus</label>
          <select className="crud-input" id="filter-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">Todos</option>
            {(options["estatus-recibo"] ?? []).map((row) => <option key={row.id} value={row.id}>{String(row.descripcion)}</option>)}
          </select>
        </div>
      )}

      <div className="crud-table-wrap">
        <table className="crud-table">
          <thead>
            <tr>
              <th>ID</th>
              {resource.fields.map((field) => <th key={field.key}>{field.label}</th>)}
              {!readOnly && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={resource.fields.length + 2}>Sin registros.</td></tr>}
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                {resource.fields.map((field) => <td key={field.key}>{formatValue(field, row[field.key], options)}</td>)}
                {!readOnly && (
                  <td className="crud-actions">
                    <button className="text-button" type="button" onClick={() => { setEditing(row); setFormKey((k) => k + 1); }}>Editar</button>
                    <button className="text-button" type="button" onClick={() => void handleDelete(row)}>Eliminar</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
