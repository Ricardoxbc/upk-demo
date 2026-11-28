"use client";

import { useEffect, useMemo, useState } from "react";
import { precioProducto } from "@/lib/calculo";
import { dos, fechaBarra, monto } from "@/lib/formato";
import type { Cliente, ItemFactura, Producto } from "@/lib/tipos";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import Ventana from "../swing/Ventana";
import { useApi } from "../swing/ApiContexto";

/* ------------------------------------------------------------------ */
/* Diálogo "Busqueda" (dialogoAgregar)                                 */
/* ------------------------------------------------------------------ */

export function DialogoBusqueda({ tasa, textoInicial, onAceptar, onCerrar }: {
  tasa: number;
  textoInicial: string;
  onAceptar: (p: Producto) => void;
  onCerrar: () => void;
}) {
  const api = useApi();
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [texto, setTexto] = useState(textoInicial);
  const [filtro, setFiltro] = useState(textoInicial);
  const [soloDisponible, setSoloDisponible] = useState(false);
  const [sel, setSel] = useState(0);

  useEffect(() => {
    api<{ productos: Producto[] }>("/api/productos").then((r) => setProductos(r.productos)).catch(() => setProductos([]));
  }, []);

  const filas = useMemo(() => {
    const t = filtro.trim().toLowerCase();
    return (productos ?? []).filter((p) =>
      (!soloDisponible || p.stock > 0) &&
      (!t || p.codigo.toLowerCase().includes(t) || p.descripcion.toLowerCase().includes(t) || p.categoria.toLowerCase().includes(t)));
  }, [productos, filtro, soloDisponible]);

  const actual = filas[sel];
  const precio = actual ? precioProducto(actual, tasa) : null;

  return (
    <Ventana ancho={700} alto={450} onCerrar={onCerrar}>
      <div className="flex h-full flex-col">
        <div className="flex h-[88px] flex-none">
          <div className="flex-1 pl-[14px]">
            <div className="sw-titulo-azul mt-[6px] text-[24px] leading-[30px]">Busqueda</div>
            <form className="mt-[7px] flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); setFiltro(texto); setSel(0); }}>
              <span className="whitespace-nowrap">Codigo o texto asociado</span>
              <input data-foco className="sw-campo w-[146px]" value={texto} onChange={(e) => { setTexto(e.target.value); setFiltro(e.target.value); setSel(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(filas.length - 1, s + 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
                  if (e.key === "Enter" && actual && filtro === texto) { e.preventDefault(); onAceptar(actual); }
                }} />
              <button className="sw-boton ml-1 w-[72px]" type="submit">Buscar</button>
              <label className="sw-check ml-2" title="Mostrar únicamente productos con inventario mayor a cero">
                <input type="checkbox" checked={soloDisponible} onChange={(e) => { setSoloDisponible(e.target.checked); setSel(0); }} />Solo disponible
              </label>
            </form>
          </div>
          <div className="mt-px flex h-[87px] w-[200px] flex-col items-end justify-between bg-[#666] px-2 py-2 text-[24px] leading-[28px] font-bold text-[#00ff00]">
            <span>{precio ? `${monto(precio.dolar)} $.` : ""}</span>
            <span>{precio ? `${monto(precio.bs)} Bs.` : ""}</span>
          </div>
        </div>
        <Tabla
          className="mx-[10px] mt-[3px] min-h-0 flex-1"
          centrada
          filas={filas}
          seleccion={actual ? sel : -1}
          onSeleccion={setSel}
          onDoble={(i) => onAceptar(filas[i])}
          altoFila={28}
          claveFila={(p) => p.id}
          columnas={[
            { titulo: "#", ancho: 40, valor: (_p, i) => dos(i + 1), alinear: "left" },
            { titulo: "Codigo", ancho: 108, valor: (p) => p.codigo, alinear: "left" },
            { titulo: "Descripcion", ancho: 108, valor: (p) => p.descripcion, alinear: "left" },
            { titulo: "Categoria", ancho: 108, valor: (p) => p.categoria, alinear: "left" },
            { titulo: "Stock", ancho: 108, valor: (p) => (p.es_decimal ? p.stock.toFixed(2) : p.stock), alinear: "left" },
            { titulo: "Precio", ancho: 108, valor: (p) => { const x = precioProducto(p, tasa); return `${monto(x.bs)} Bs. ( ${monto(x.dolar)} $. )`; }, alinear: "right" },
            { titulo: "Ubi", valor: (p) => p.ubicacion, alinear: "left" },
          ]}
        />
        {productos === null && <div className="absolute inset-x-0 top-[200px] text-center text-[#777]">Cargando...</div>}
        <div className="flex h-[46px] flex-none items-center justify-between px-[16px]">
          <button className="sw-boton w-[76px]" onClick={onCerrar}>Cancelar</button>
          <button className="sw-boton primario w-[72px]" disabled={!actual} onClick={() => actual && onAceptar(actual)}>Aceptar</button>
        </div>
      </div>
    </Ventana>
  );
}

/* ------------------------------------------------------------------ */
/* Diálogo "Registrar Cliente" (dialogoCliente)                        */
/* ------------------------------------------------------------------ */

export function DialogoCliente({ identificacion, onGuardado, onCerrar }: {
  identificacion: string;
  onGuardado: (c: Cliente) => void;
  onCerrar: () => void;
}) {
  const api = useApi();
  const { mensaje } = useMensajes();
  const [f, setF] = useState({ nombre: "", apellido: "", identificacion, tipo: "V", direccion: "", telefono: "" });
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function aceptar() {
    if (!f.nombre.trim() || !f.apellido.trim() || !f.identificacion.trim()) {
      return mensaje("Los campos con (*) son obligatorios", { tipo: "advertencia" });
    }
    setGuardando(true);
    try {
      const r = await api<{ cliente: Cliente }>("/api/clientes", { method: "POST", json: f });
      onGuardado(r.cliente);
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    } finally {
      setGuardando(false);
    }
  }

  const campo = (titulo: string, k: keyof typeof f, extra?: { foco?: boolean; numerico?: boolean }) => (
    <div className="flex flex-col items-center">
      <span className="mb-[3px]">{titulo}</span>
      <input
        className="sw-campo w-full"
        data-foco={extra?.foco || undefined}
        value={f[k]}
        onChange={extra?.numerico ? (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "").slice(0, 12) }) : set(k)}
      />
    </div>
  );

  return (
    <Ventana ancho={400} alto={400} onCerrar={onCerrar}>
      <form className="flex h-full flex-col gap-[9px] px-4 pt-1" onSubmit={(e) => { e.preventDefault(); aceptar(); }}>
        <div className="sw-titulo-azul text-center text-[18px]">Registrar Cliente</div>
        {campo("Nombre *", "nombre", { foco: true })}
        {campo("Apellido *", "apellido")}
        {campo("Identificación *", "identificacion", { numerico: true })}
        <div className="-mt-[3px] flex justify-center gap-3">
          {(["V", "E", "J"] as const).map((t) => (
            <label key={t} className="sw-radio"><input type="radio" checked={f.tipo === t} onChange={() => setF({ ...f, tipo: t })} />{t}-</label>
          ))}
        </div>
        {campo("Dirección", "direccion")}
        {campo("Teléfono", "telefono")}
        <div className="mt-auto mb-3 flex justify-between">
          <button type="button" className="sw-boton w-[76px]" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="sw-boton primario w-[74px]" disabled={guardando}>Aceptar</button>
        </div>
      </form>
    </Ventana>
  );
}

/* ------------------------------------------------------------------ */
/* Diálogo "Facturas guardadas" (dialogoFacturas)                      */
/* ------------------------------------------------------------------ */

export interface FacturaGuardada {
  id: number;
  items: ItemFactura[];
  total: number;
  total_dolar: number;
  fecha: string;
  cliente_id: number | null;
  identificacion: string | null;
  tipo: "V" | "E" | "J" | null;
  nombre: string | null;
  apellido: string | null;
  direccion: string | null;
  telefono: string | null;
}

export function DialogoFacturasGuardadas({ onSeleccionar, onCerrar }: {
  onSeleccionar: (f: FacturaGuardada) => void;
  onCerrar: () => void;
}) {
  const api = useApi();
  const { mensaje, confirmar } = useMensajes();
  const [facturas, setFacturas] = useState<FacturaGuardada[]>([]);
  const [sel, setSel] = useState(-1);

  async function cargar() {
    try {
      setFacturas((await api<{ facturas: FacturaGuardada[] }>("/api/facturas-guardadas")).facturas);
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function eliminar() {
    const f = facturas[sel];
    if (!f || !(await confirmar("¿Eliminar la factura guardada?", "Confirmar"))) return;
    await api(`/api/facturas-guardadas/${f.id}`, { method: "DELETE" }).catch(() => undefined);
    setSel(-1);
    cargar();
  }

  async function seleccionar() {
    const f = facturas[sel];
    if (!f) return;
    // "Al seleccionar la factura se eliminará de la lista"
    await api(`/api/facturas-guardadas/${f.id}`, { method: "DELETE" }).catch(() => undefined);
    onSeleccionar(f);
  }

  return (
    <Ventana ancho={600} alto={404} onCerrar={onCerrar}>
      <div className="flex h-full flex-col px-[14px]">
        <div className="flex h-[44px] flex-none items-center justify-between">
          <span className="text-[26px] font-light text-[#555]">Facturas guardadas</span>
          <button className="sw-boton w-[72px]" disabled={sel < 0} onClick={eliminar}>Eliminar</button>
        </div>
        <Tabla
          className="mt-1 min-h-0 flex-1 border-2 !border-[#89b0d9]"
          centrada
          filas={facturas}
          seleccion={sel}
          onSeleccion={setSel}
          onDoble={() => seleccionar()}
          altoFila={34}
          claveFila={(f) => f.id}
          columnas={[
            { titulo: "#", ancho: 50, valor: (f) => f.id, alinear: "left" },
            { titulo: "Productos", ancho: 128, valor: (f) => f.items.length, alinear: "left" },
            { titulo: "Total", ancho: 130, valor: (f) => `${monto(f.total)} Bs.  (${monto(f.total_dolar)} $.)`, alinear: "left" },
            { titulo: "Cliente", ancho: 130, valor: (f) => (f.identificacion ? `${f.identificacion}  ${f.nombre} ${f.apellido}` : "--"), alinear: "left" },
            { titulo: "Fecha", valor: (f) => fechaBarra(f.fecha), alinear: "left" },
          ]}
        />
        <div className="flex h-[44px] flex-none items-center justify-end">
          <button className="sw-boton primario w-[96px]" disabled={sel < 0} title="Al seleccionar la factura se eliminará de la lista" onClick={seleccionar}>
            Seleccionar
          </button>
        </div>
      </div>
    </Ventana>
  );
}
