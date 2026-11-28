"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { precioProducto } from "@/lib/calculo";
import { dos, monto } from "@/lib/formato";
import type { Categoria, Producto, Proveedor } from "@/lib/tipos";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import { cx, icono } from "../swing/util";
import { useApi } from "../swing/ApiContexto";
import FormularioArticulo from "./FormularioArticulo";

type Pestana = "lista" | "categorias" | "modificar";

const PESTANAS: { id: Pestana | null; titulo: string; icono: string }[] = [
  { id: "lista", titulo: "Lista", icono: "_24/search file.png" },
  { id: "categorias", titulo: "Categorias", icono: "_24/category.png" },
  { id: "modificar", titulo: "Agregar/Modificar", icono: "_24/add green.png" },
  { id: null, titulo: "Ingresos", icono: "_24/report products.png" },
  { id: null, titulo: "Descuentos", icono: "_24/search sale.png" },
  { id: null, titulo: "Bultos", icono: "_24/products.png" },
  { id: null, titulo: "Almacenes", icono: "_24/user change.png" },
];

const TITULOS: Record<Pestana, string> = {
  lista: "Lista de articulos",
  categorias: "Lista de categorias",
  modificar: "Agregar o modificar inventario",
};

/** producto/ArticuloI — inventario (Lista, Categorias y Agregar/Modificar activas). */
export default function Articulos() {
  const api = useApi();
  const app = useApp();
  const { mensaje, confirmar } = useMensajes();
  const tasa = app.config.dolar;
  const [pestana, setPestana] = useState<Pestana>("lista");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [catFiltro, setCatFiltro] = useState(0);
  const [tipo, setTipo] = useState<"entero" | "decimal">("entero");
  const [sel, setSel] = useState(-1);
  const [detallados, setDetallados] = useState(true);
  const [aModificar, setAModificar] = useState<{ codigo: string; n: number } | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  const cargar = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([
        api<{ productos: Producto[] }>("/api/productos"),
        api<{ categorias: Categoria[]; proveedores: Proveedor[] }>("/api/categorias"),
      ]);
      setProductos(p.productos);
      setCategorias(c.categorias);
      setProveedores(c.proveedores);
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }, [mensaje]);

  useEffect(() => { cargar(); }, [cargar, app.version]);

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    return productos.filter((p) =>
      (tipo === "decimal" ? p.es_decimal : !p.es_decimal) &&
      (!catFiltro || p.categoria_id === catFiltro) &&
      (!t || p.codigo.toLowerCase().includes(t) || p.descripcion.toLowerCase().includes(t) || p.categoria.toLowerCase().includes(t)));
  }, [productos, busqueda, catFiltro, tipo]);

  const resumen = useMemo(() => {
    const suma = (lista: Producto[], f: (p: Producto) => number) => lista.reduce((a, p) => a + f(p), 0);
    const p1 = (p: Producto) => precioProducto(p, tasa);
    const p2 = (p: Producto) => precioProducto({ precio: p.precio2, precio_dolar: p.precio_dolar2, precio_por_dolar: p.precio_por_dolar }, tasa);
    const base = detallados ? filtrados : productos;
    const precioBs = suma(base, (p) => p1(p).bs * p.stock), precioD = suma(base, (p) => p1(p).dolar * p.stock);
    const gastoBs = suma(base, (p) => (p.precio_por_dolar ? p.precio_compra_dolar * tasa : p.precio_compra) * p.stock);
    const gastoD = suma(base, (p) => p.precio_compra_dolar * p.stock);
    return {
      brutoBs: suma(productos, (p) => p1(p).bs * p.stock), brutoD: suma(productos, (p) => p1(p).dolar * p.stock),
      bruto2Bs: suma(productos, (p) => p2(p).bs * p.stock), bruto2D: suma(productos, (p) => p2(p).dolar * p.stock),
      busqueda: base.length,
      unidades: suma(base.filter((p) => !p.es_decimal), (p) => p.stock),
      pesos: suma(base.filter((p) => p.es_decimal), (p) => p.stock),
      precioBs, precioD, gastoBs, gastoD,
    };
  }, [productos, filtrados, detallados, tasa]);

  function abrirModificar(p: Producto) {
    setAModificar({ codigo: p.codigo, n: Date.now() });
    setPestana("modificar");
  }

  function exportarCsv() {
    const lineas = ["CODIGO;NOMBRE;STOCK;COSTO;PRECIO;NOMBRE CATEGORIA",
      ...productos.map((p) => [p.codigo, p.descripcion, p.stock, p.precio_compra_dolar, p.precio_dolar, p.categoria].join(";"))];
    const url = URL.createObjectURL(new Blob([lineas.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `respaldo-inventario-${app.espacio.codigo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importarCsv(f: File) {
    if (f.size > 300_000) return mensaje("El archivo es demasiado grande (máx. 300 KB)", { tipo: "advertencia" });
    if (!(await confirmar(<>Se importarán los artículos del archivo <b>{f.name}</b>.<br />Los códigos existentes se actualizarán. ¿Continuar?</>, "Importar"))) return;
    try {
      const r = await api<{ creados: number; actualizados: number; omitidos: number }>("/api/productos/importar", {
        method: "POST", body: await f.text(), headers: { "Content-Type": "text/plain" },
      });
      await cargar();
      app.notificarCambio();
      mensaje(`Importación terminada.\nCreados: ${r.creados} | Actualizados: ${r.actualizados} | Omitidos: ${r.omitidos}`, { titulo: "Importar" });
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  const colorFila = (p: Producto, i: number) => {
    if (p.stock <= p.stock_minimo) return { background: "#ff8c8c" };
    if (p.stock <= p.stock_minimo * 2) return { background: "#ffff8c" };
    return { background: i % 2 === 0 ? "#e1e1e1" : "#f5f5f5" };
  };
  const precioCelda = (p: Producto, bs: number, usd: number) => {
    const x = p.precio_por_dolar ? { bs: usd * tasa, dolar: usd } : { bs, dolar: tasa ? bs / tasa : 0 };
    const pct = p.precio_compra_dolar > 0 ? Math.round((x.dolar / p.precio_compra_dolar) * 100) : 0;
    return <span title={`${monto(x.bs)} Bs. (${monto(x.dolar)} $. ) (${pct} %)`}>{monto(x.bs)} Bs. ({monto(x.dolar)} $. )</span>;
  };

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col pl-[6px]">
        <div className="flex h-[42px] flex-none items-center text-[22px] font-light text-[#333]">{TITULOS[pestana]}</div>
        <div className="sw-tabs flex-none">
          {PESTANAS.map((t) => (
            <button
              key={t.titulo}
              type="button"
              className={cx("sw-tab", t.id === pestana && "activa")}
              disabled={!t.id}
              title={t.id ? undefined : NO_DISPONIBLE}
              onClick={() => t.id && setPestana(t.id)}
            >
              <img src={icono(t.icono)} alt="" />{t.titulo}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 pt-[6px] pb-[6px]">
          {pestana === "lista" && (
            <div className="flex h-full flex-col">
              <div className="flex h-[36px] flex-none items-center gap-[14px] px-[8px]">
                <button className="sw-boton w-[96px]" disabled={sel < 0 || !filtrados[sel]} onClick={() => abrirModificar(filtrados[sel])}>Modificar</button>
                <label className="sw-radio" title="Lista Peso"><input type="radio" checked={tipo === "decimal"} onChange={() => { setTipo("decimal"); setSel(-1); }} />Decimal</label>
                <label className="sw-radio" title="Lista Unidad"><input type="radio" checked={tipo === "entero"} onChange={() => { setTipo("entero"); setSel(-1); }} />Entero</label>
                <span className="ml-auto">Busqueda</span>
                <input data-k="art-busqueda" className="sw-campo w-[392px] max-w-[40%]" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setSel(-1); }} />
                <select className="sw-combo w-[108px]" value={catFiltro} onChange={(e) => { setCatFiltro(Number(e.target.value)); setSel(-1); }}>
                  <option value={0}></option>
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>
              <Tabla
                className="mx-[8px] min-h-0 flex-1"
                filas={filtrados}
                seleccion={sel}
                onSeleccion={setSel}
                onDoble={(i) => abrirModificar(filtrados[i])}
                estiloFila={colorFila}
                claveFila={(p) => p.id}
                columnas={[
                  { titulo: "#", ancho: 32, valor: (_p, i) => dos(i + 1) },
                  { titulo: "Código", ancho: "10%", valor: (p) => p.codigo },
                  { titulo: "Descripción", ancho: "10%", valor: (p) => <span title={p.descripcion}>{p.descripcion}</span> },
                  { titulo: "Categoria", ancho: "10%", valor: (p) => p.categoria },
                  { titulo: "Stock", ancho: 60, valor: (p) => (p.es_decimal ? p.stock.toFixed(3) : p.stock) },
                  { titulo: "Precio", ancho: "11%", valor: (p) => precioCelda(p, p.precio, p.precio_dolar) },
                  { titulo: "Precio2", ancho: "11%", valor: (p) => precioCelda(p, p.precio2, p.precio_dolar2) },
                  { titulo: "Precio3", ancho: "11%", valor: (p) => precioCelda(p, p.precio3, p.precio_dolar3) },
                  { titulo: "Tipo Precio", ancho: "8%", valor: (p) => (p.precio_por_dolar ? "Relativo al dolar" : "Fijo (Bs.)") },
                  { titulo: "Proveedor", valor: (p) => p.proveedor },
                ]}
              />
            </div>
          )}

          {pestana === "categorias" && <PestanaCategorias categorias={categorias} recargar={cargar} />}

          {pestana === "modificar" && (
            <FormularioArticulo
              categorias={categorias}
              proveedores={proveedores}
              inicial={aModificar}
              onGuardado={async () => { await cargar(); app.notificarCambio(); }}
            />
          )}
        </div>
      </div>

      {/* Barra lateral derecha */}
      <aside className="flex w-[172px] flex-none flex-col border-l border-[#d6d6d6] px-[7px] pt-[8px] leading-[22px]">
        <div className="flex"><span className="w-[100px]">Articulos:</span>{productos.length}</div>
        <div className="flex"><span className="w-[100px]">Categorias:</span>{categorias.length}</div>
        <div className="mt-[4px]">Monto bruto total:</div>
        <div className="mt-[6px] leading-[16px] font-bold">{monto(resumen.brutoBs)} Bs.<br />{monto(resumen.brutoD)} $.</div>
        <div className="mt-[14px] leading-[16px] font-bold">{monto(resumen.bruto2Bs)} Bs.<br />{monto(resumen.bruto2D)} $.</div>
        <button className="sw-boton primario mt-[14px] h-[26px] w-full" onClick={cargar}>Actualizar</button>
        <div className="mt-[12px] flex justify-between">
          <button className="sw-boton w-[66px]" title="Respaldo (exportar CSV)" onClick={exportarCsv}><img src={icono("_16/save.png")} alt="" /></button>
          <button className="sw-boton w-[66px]" title="Restaurar desde archivo" onClick={() => archivo.current?.click()}><img src={icono("_16/add.png")} alt="" /></button>
        </div>
        <button
          className="sw-boton mt-[6px] w-full"
          title="Archivo *.csv con formato CODIGO ; NOMBRE ; STOCK ; COSTO ; PRECIO ; NOMBRE CATEGORIA"
          onClick={() => archivo.current?.click()}
        >
          Importar desde archivo
        </button>
        <input ref={archivo} type="file" accept=".csv,text/csv,text/plain" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importarCsv(f); }} />
        <label className="sw-check mt-[14px]" title="Actualizar automaticamente con la busqueda los campos siguientes">
          <input type="checkbox" checked={detallados} onChange={(e) => setDetallados(e.target.checked)} />Resultados detallados
        </label>
        <div className="flex"><span className="w-[96px]">Busqueda actual:</span>{resumen.busqueda}</div>
        <div className="mt-[6px] flex"><span className="w-[70px]">Unidades:</span>{resumen.unidades}</div>
        <div className="flex"><span className="w-[70px]">Pesos:</span>{resumen.pesos.toFixed(2)}</div>
        <div className="mt-[4px]">Precio total:</div>
        <div className="truncate">( {monto(resumen.precioD)} $. ) - {monto(resumen.precioBs)}</div>
        <div>Gasto aproximado:</div>
        <div className="truncate">( {monto(resumen.gastoD)} $. ) - {monto(resumen.gastoBs)}</div>
        <div>Ganancia aproximada:</div>
        <div className="truncate">( {monto(resumen.precioD - resumen.gastoD)} $. ) - {monto(resumen.precioBs - resumen.gastoBs)}</div>
      </aside>
    </div>
  );
}

function PestanaCategorias({ categorias, recargar }: { categorias: Categoria[]; recargar: () => Promise<void> }) {
  const api = useApi();
  const { mensaje, confirmar } = useMensajes();
  const [nombre, setNombre] = useState("");
  const [sel, setSel] = useState(-1);
  const [info, setInfo] = useState("");
  const actual = sel >= 0 ? categorias[sel] : null;

  async function ejecutar(fn: () => Promise<unknown>, ok: string) {
    try {
      await fn();
      setInfo(ok);
      setNombre("");
      setSel(-1);
      await recargar();
    } catch (e) {
      setInfo("");
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[78px] flex-none gap-[16px] border-b border-[#d6d6d6] px-[8px] pt-[4px]">
        <div className="flex flex-1 flex-col">
          <div className="flex items-start gap-[12px]">
            <span className="text-[18px]">Lista de categorias</span>
            <div className="flex h-[32px] flex-1 items-center border border-[#d0d0d0] px-2 text-[#2e7d32]">{info}</div>
          </div>
          <span>Nombre</span>
          <form className="flex items-center gap-[12px]" onSubmit={(e) => { e.preventDefault(); ejecutar(() => api("/api/categorias", { method: "POST", json: { nombre } }), "Categoria agregada"); }}>
            <input
              className="sw-campo flex-1"
              value={nombre}
              title={`Los Caracteres especiales no son permitidos ( " ' ? # $ & % ^ )`}
              onChange={(e) => setNombre(e.target.value.toUpperCase().slice(0, 30))}
            />
            <button type="submit" className="sw-boton ml-[10px] w-[72px]">Agregar</button>
            <button type="button" className="sw-boton w-[72px]" disabled={!actual}
              onClick={async () => actual && (await confirmar(`¿Eliminar la categoria ${actual.nombre}?`, "Eliminar")) &&
                ejecutar(() => api(`/api/categorias/${actual.id}`, { method: "DELETE" }), "Categoria eliminada")}>
              Eliminar
            </button>
            <button type="button" className="sw-boton w-[80px]" disabled={!actual}
              onClick={() => actual && ejecutar(() => api(`/api/categorias/${actual.id}`, { method: "PUT", json: { nombre } }), "Categoria modificada")}>
              Modificar
            </button>
          </form>
        </div>
      </div>
      <Tabla
        className="mx-[2px] mt-[8px] min-h-0 flex-1"
        filas={categorias}
        seleccion={sel}
        onSeleccion={(i) => { setSel(i); setNombre(categorias[i].nombre); }}
        claveFila={(c) => c.id}
        columnas={[
          { titulo: "#", ancho: "33%", valor: (_c, i) => dos(i + 1), titulo_alinear: "center" },
          { titulo: "Id", ancho: "33%", valor: (c) => c.id, titulo_alinear: "center" },
          { titulo: "Nombre", valor: (c) => c.nombre, titulo_alinear: "center" },
        ]}
      />
    </div>
  );
}
