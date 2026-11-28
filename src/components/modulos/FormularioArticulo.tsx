"use client";

import { useEffect, useRef, useState } from "react";
import { redondear } from "@/lib/formato";
import type { Categoria, Producto, Proveedor } from "@/lib/tipos";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import { useMensajes } from "../swing/Mensajes";
import { aNumero, ErrorApi, icono } from "../swing/util";
import { useApi } from "../swing/ApiContexto";
import DialogoSeriales from "./DialogoSeriales";

interface Props {
  categorias: Categoria[];
  proveedores: Proveedor[];
  inicial: { codigo: string; n: number } | null;
  onGuardado: () => Promise<void>;
}

type Modo = "vacio" | "nuevo" | "modificar";

const VACIO = {
  codigo: "", descripcion: "", categoria_id: 0, proveedor_id: 0, stock: "0", stock_minimo: "", costo: "", costoD: "",
  p1: "", p1d: "", p2: "", p2d: "", p3: "", p3d: "", es_decimal: false, tiene_iva: false, precio_por_dolar: true,
  es_serializado: false, ubicacion: "",
};
type Form = typeof VACIO;

const fmt = (v: number) => (v ? String(redondear(v, 4)) : "");

/** Pestaña "Agregar/Modificar" de ArticuloI. */
export default function FormularioArticulo({ categorias, proveedores, inicial, onGuardado }: Props) {
  const api = useApi();
  const app = useApp();
  const tasa = app.config.dolar;
  const { mensaje, confirmar } = useMensajes();
  const [modo, setModo] = useState<Modo>("vacio");
  const [f, setF] = useState<Form>(VACIO);
  const [producto, setProducto] = useState<Producto | null>(null);
  const [desbloquearStock, setDesbloquearStock] = useState(false);
  const [aviso, setAviso] = useState("");
  const [seriales, setSeriales] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const refCodigo = useRef<HTMLInputElement>(null);
  const refDescripcion = useRef<HTMLInputElement>(null);

  function cargarProducto(p: Producto) {
    setProducto(p);
    setModo("modificar");
    setDesbloquearStock(false);
    setF({
      codigo: p.codigo, descripcion: p.descripcion, categoria_id: p.categoria_id, proveedor_id: p.proveedor_id,
      stock: String(p.stock), stock_minimo: String(p.stock_minimo), costo: fmt(p.precio_compra), costoD: fmt(p.precio_compra_dolar),
      p1: fmt(p.precio_por_dolar ? p.precio_dolar * tasa : p.precio), p1d: fmt(p.precio_dolar),
      p2: fmt(p.precio_por_dolar ? p.precio_dolar2 * tasa : p.precio2), p2d: fmt(p.precio_dolar2),
      p3: fmt(p.precio_por_dolar ? p.precio_dolar3 * tasa : p.precio3), p3d: fmt(p.precio_dolar3),
      es_decimal: p.es_decimal, tiene_iva: p.tiene_iva, precio_por_dolar: p.precio_por_dolar, es_serializado: p.es_serializado,
      ubicacion: p.ubicacion,
    });
    setAviso(`Realiza cambios en los campos del articulo [${p.descripcion}] para modificarlo`);
  }

  async function buscar(codigo = f.codigo) {
    const c = codigo.trim().toUpperCase();
    if (!c) { refCodigo.current?.focus(); return; }
    try {
      const r = await api<{ producto: Producto }>(`/api/productos?codigo=${encodeURIComponent(c)}`);
      cargarProducto(r.producto);
    } catch (e) {
      if (e instanceof ErrorApi && e.estado === 404) {
        setProducto(null);
        setModo("nuevo");
        setDesbloquearStock(true);
        setF({ ...VACIO, codigo: c, categoria_id: categorias[0]?.id ?? 0, proveedor_id: proveedores[0]?.id ?? 0 });
        setAviso(`El código [${c}] no está registrado. Completa los campos para agregar el articulo`);
        setTimeout(() => refDescripcion.current?.focus(), 0);
      } else {
        mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
      }
    }
  }

  useEffect(() => { if (inicial) buscar(inicial.codigo); }, [inicial?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  function cancelar() {
    setModo("vacio");
    setF(VACIO);
    setProducto(null);
    setAviso("");
    refCodigo.current?.focus();
  }

  // Bs. ↔ $ enlazados por la tasa del día
  function precio(kBs: keyof Form, kD: keyof Form, desde: "bs" | "d", valor: string) {
    const x = aNumero(valor);
    if (desde === "d") setF((a) => ({ ...a, [kD]: valor, [kBs]: Number.isNaN(x) || !valor ? "" : fmt(x * tasa) }));
    else setF((a) => ({ ...a, [kBs]: valor, [kD]: Number.isNaN(x) || !valor ? "" : fmt(x / tasa) }));
  }

  const ganancia = (kD: keyof Form) => {
    const c = aNumero(f.costoD), p = aNumero(String(f[kD]));
    return c > 0 && p > 0 ? `${((p / c - 1) * 100).toFixed(2)} %` : "";
  };

  async function guardar() {
    const nums = [f.stock, f.stock_minimo, f.costo, f.costoD, f.p1, f.p1d, f.p2, f.p2d, f.p3, f.p3d].map(aNumero);
    if (nums.some(Number.isNaN)) return mensaje("Hay campos numéricos inválidos", { tipo: "advertencia" });
    const [stock, stock_minimo, costo, costoD, p1, p1d, p2, p2d, p3, p3d] = nums;
    const cuerpo = {
      codigo: f.codigo, descripcion: f.descripcion, categoria_id: f.categoria_id, proveedor_id: f.proveedor_id,
      es_decimal: f.es_decimal, stock, stock_minimo, precio_compra: costo, precio_compra_dolar: costoD,
      precio: p1, precio_dolar: p1d, precio2: p2, precio_dolar2: p2d, precio3: p3, precio_dolar3: p3d,
      precio_por_dolar: f.precio_por_dolar, tiene_iva: f.tiene_iva, ubicacion: f.ubicacion, es_serializado: f.es_serializado,
      desbloquear_stock: desbloquearStock,
    };
    setGuardando(true);
    try {
      if (modo === "nuevo") {
        const r = await api<{ producto: Producto }>("/api/productos", { method: "POST", json: cuerpo });
        await onGuardado();
        cargarProducto(r.producto);
        mensaje("Articulo registrado", { titulo: "Inventario" });
      } else if (producto) {
        const r = await api<{ producto: Producto }>(`/api/productos/${producto.id}`, { method: "PUT", json: cuerpo });
        await onGuardado();
        cargarProducto(r.producto);
        mensaje("Articulo modificado", { titulo: "Inventario" });
      }
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    if (!producto || !(await confirmar(`¿Eliminar el articulo [${producto.descripcion}]?`, "Eliminar"))) return;
    try {
      await api(`/api/productos/${producto.id}`, { method: "DELETE" });
      await onGuardado();
      cancelar();
      setAviso("Articulo eliminado");
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  const on = modo !== "vacio";
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const fila = "flex h-[32px] items-center";
  const etq = "w-[93px] flex-none";
  const proveedor = proveedores.find((p) => p.id === f.proveedor_id);
  const conIva = f.tiene_iva && aNumero(f.p1) > 0 ? (aNumero(f.p1) * (1 + app.config.iva)).toFixed(2) : "";

  const filaPrecio = (titulo: string, kBs: keyof Form, kD: keyof Form, ganTxt: string, medio?: React.ReactNode) => (
    <div className={fila}>
      <span className={etq}>{titulo} &nbsp;<span className="text-[11px]">Bs | $</span></span>
      <input className="sw-campo w-[101px]" disabled={!on} value={String(f[kBs])} onChange={(e) => precio(kBs, kD, "bs", e.target.value)} />
      <input data-k={String(kD)} className="sw-campo ml-[22px] w-[123px]" disabled={!on} value={String(f[kD])} onChange={(e) => precio(kBs, kD, "d", e.target.value)} />
      <input className="sw-campo ml-[10px] w-[46px]" disabled title={`Dólar de recepción (${NO_DISPONIBLE})`} />
      {medio}
      <span className="ml-auto pr-[4px]">{ganTxt}</span>
    </div>
  );

  return (
    <div className="flex h-full flex-col px-[6px]">
      <div className={fila}>
        <span className={etq}>Codigo</span>
        <input
          ref={refCodigo}
          className="sw-campo w-[188px]"
          value={f.codigo}
          readOnly={modo === "modificar"}
          disabled={modo === "modificar"}
          title={`Los caracteres especiales no se permiten ( ' " ! { % # $ / ? )`}
          onChange={(e) => setF({ ...f, codigo: e.target.value.toUpperCase().slice(0, 60) })}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); buscar(); } }}
        />
        <button className="sw-boton ml-[8px] flex-1" disabled={modo === "modificar"} onClick={() => buscar()}>Buscar</button>
      </div>
      <div className={fila}>
        <span className={etq}>Descripcion</span>
        <input ref={refDescripcion} className="sw-campo flex-1" disabled={!on} value={f.descripcion}
          title={`Los caracteres especiales no se permiten ( ' " ! { % # $ / ? )`}
          onChange={(e) => setF({ ...f, descripcion: e.target.value.toUpperCase().slice(0, 150) })} />
      </div>
      <div className={fila}>
        <span className={etq}>Categoria</span>
        <select className="sw-combo w-[160px]" disabled={!on} value={f.categoria_id} onChange={(e) => setF({ ...f, categoria_id: Number(e.target.value) })}>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <span className="ml-[14px] w-[72px]">Distribución</span>
        <input className="sw-campo flex-1" disabled value={on ? `Almacen 1: ${f.stock}` : ""} title={NO_DISPONIBLE} readOnly />
        <select className="sw-combo ml-[10px] w-[90px]" disabled title={NO_DISPONIBLE}><option>Almacen 1</option></select>
      </div>
      <div className="flex">
        <div className="flex w-[268px] flex-none flex-col">
          <div className={fila}>
            <span className={etq}>Stock</span>
            <input className="sw-campo w-[135px]" disabled={!on || !desbloquearStock || f.es_serializado} value={f.stock} onChange={set("stock")}
              title="Es recomendable ingresar los productos desde la pestaña de Ingresos." />
            <button type="button" className="ml-[10px]" disabled={modo !== "modificar" || f.es_serializado}
              title="Desbloquear la modificación de stock." onClick={() => setDesbloquearStock(!desbloquearStock)}>
              <img src={icono(desbloquearStock ? "_16/refresh.png" : "_16/refresh disabled.png")} alt="" />
            </button>
          </div>
          <div className={fila}>
            <span className={etq}>Stock minimo</span>
            <input className="sw-campo w-[160px]" disabled={!on} value={f.stock_minimo} onChange={set("stock_minimo")} title="Stock minimo aceptable" />
          </div>
        </div>
        <div className="my-[3px] flex flex-1 items-center justify-center border border-[#d0d0d0] bg-[#f2f2f2]">
          {on && proveedor ? `${proveedor.nombre}. Contacto: ${proveedor.contacto} |` : ""}
        </div>
      </div>
      <div className="flex h-[40px] items-center">
        <span className={etq}>Proveedor</span>
        <select className="sw-combo w-[220px]" disabled={!on} value={f.proveedor_id} onChange={(e) => setF({ ...f, proveedor_id: Number(e.target.value) })}>
          {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
        <button className="sw-boton ml-[10px] !h-[32px] !w-[32px] !px-0" disabled title={`Lista de proveedores del producto (${NO_DISPONIBLE})`}>
          <img src={icono("_24/search provider.png")} alt="" />
        </button>
        <button className="sw-boton ml-[34px] !h-[32px] !w-[32px] !px-0" disabled title={`Crear relacion entre productos (${NO_DISPONIBLE})`}>
          <img src={icono("_24/enlace.png")} alt="" />
        </button>
        <div className="ml-[8px] flex h-[32px] flex-1 items-center justify-center border border-[#d0d0d0] bg-[#f2f2f2]">...</div>
      </div>
      <div className={fila}>
        <span className={etq}>Costo &nbsp;<span className="text-[11px]">Bs | $</span></span>
        <input className="sw-campo w-[101px]" disabled={!on} value={f.costo} onChange={(e) => precio("costo", "costoD", "bs", e.target.value)} />
        <input className="sw-campo ml-[22px] w-[123px]" disabled={!on} value={f.costoD} onChange={(e) => precio("costo", "costoD", "d", e.target.value)} />
        <button className="ml-[14px]" disabled title={`Calcular costos externos o de importacion (${NO_DISPONIBLE})`}>
          <img src={icono("_16/add.png")} alt="" className="opacity-40 grayscale" />
        </button>
        <span className="mt-[16px] ml-[34px]">Con iva: (Bs.) {conIva}</span>
      </div>
      {filaPrecio("Precio", "p1", "p1d", on ? `Ganancia p-1 : ${ganancia("p1d")}` : "",
        <label className="sw-check ml-[12px]" title={NO_DISPONIBLE}><input type="checkbox" disabled />Mantener proporción</label>)}
      {filaPrecio("Precio 2", "p2", "p2d", on ? `Ganancia p-2 : ${ganancia("p2d")}` : "")}
      {filaPrecio("Precio 3", "p3", "p3d", on ? `Ganancia p-3 : ${ganancia("p3d")}` : "")}
      <div className={fila}>
        <span className={etq}>Tipo de stock</span>
        <label className="sw-radio"><input type="radio" disabled={modo !== "nuevo"} checked={f.es_decimal} onChange={() => setF({ ...f, es_decimal: true, es_serializado: false })} />Decimal</label>
        <label className="sw-radio ml-[14px]"><input type="radio" disabled={modo !== "nuevo"} checked={!f.es_decimal} onChange={() => setF({ ...f, es_decimal: false })} />Entero</label>
        <label className="sw-check ml-[50px]" title="Determinar si este producto se venderá con el valor de impuesto agregado IVA">
          <input type="checkbox" disabled={!on} checked={f.tiene_iva} onChange={(e) => setF({ ...f, tiene_iva: e.target.checked })} />Cobrar IVA
        </label>
        <label className="sw-check ml-[10px]" title="Al activar esta casilla el producto actualizará su precio cada vez que el administrador actualice el dólar">
          <input type="checkbox" disabled={!on} checked={f.precio_por_dolar} onChange={(e) => setF({ ...f, precio_por_dolar: e.target.checked })} />Relativo al dolar
        </label>
        <label className="sw-check ml-[10px]" title="Enfocado a dispositivos que necesitan ingresarse de forma individual. Ej, teléfonos.">
          <input type="checkbox" disabled={!on || f.es_decimal} checked={f.es_serializado} onChange={(e) => setF({ ...f, es_serializado: e.target.checked })} />Contiene serial
        </label>
        <button className="sw-boton ml-[10px] w-[72px]" title="Detalles del dispositivo" disabled={!on || !f.es_serializado}
          onClick={() => (producto?.es_serializado ? setSeriales(true) : mensaje("Guarda el articulo con 'Contiene serial' marcado antes de agregar seriales", { tipo: "advertencia" }))}>
          Detalles
        </button>
      </div>
      <div className={fila}>
        <span className={etq}>Fallas Aprox.</span>
        <input className="sw-campo w-[46px]" disabled title={`(%) Valor de error o perdida al ingresar — ${NO_DISPONIBLE}`} value={on ? "0" : ""} readOnly />
        <span className="ml-[14px]">Ubicación</span>
        <input className="sw-campo ml-[8px] w-[64px]" disabled={!on} value={f.ubicacion} onChange={set("ubicacion")} />
        <span className="ml-[14px]">Comisión</span>
        <input className="sw-campo ml-[8px] w-[62px]" disabled value={on && producto ? String(producto.comision) : ""} title={NO_DISPONIBLE} readOnly />
        <img src={icono("_16/refresh disabled.png")} alt="" className="ml-[8px]" title={`Desbloquear la modificación de comisión. (${NO_DISPONIBLE})`} />
        <div className="ml-auto flex gap-[22px]">
          <button className="sw-boton w-[72px]" disabled={modo !== "modificar"} onClick={eliminar}>Eliminar</button>
          <button className="sw-boton w-[76px]" disabled={!on} onClick={cancelar}>Cancelar</button>
          <button className="sw-boton primario w-[74px] font-bold" disabled={!on || guardando} onClick={guardar}>Guardar</button>
        </div>
      </div>
      <div className="mt-[6px] mb-[2px] flex min-h-[60px] flex-1 items-start justify-center border border-[#c2c2c2] px-[40px] pt-[10px] text-center text-[22px] leading-[30px] font-light text-[#555]">
        {aviso}
      </div>

      {seriales && producto && (
        <DialogoSeriales producto={producto} onCerrar={() => setSeriales(false)} onGuardado={async () => { await onGuardado(); await buscar(producto.codigo); }} />
      )}
    </div>
  );
}
