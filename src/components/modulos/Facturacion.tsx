"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject } from "react";
import { itemDesdeProducto, totalesFactura } from "@/lib/calculo";
import { dos, fechaReloj, monto } from "@/lib/formato";
import type { Cliente, ItemFactura, Pago, Producto } from "@/lib/tipos";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import { aNumero, cx, ErrorApi, icono } from "../swing/util";
import { useApi, useUrlPdf } from "../swing/ApiContexto";
import DialogoPago from "./DialogoPago";
import { DialogoBusqueda, DialogoCliente, DialogoFacturasGuardadas, type FacturaGuardada } from "./DialogosFacturacion";
import VisorFactura from "./VisorFactura";

export interface ControlFacturacion {
  nueva: () => void;
  facturar: () => void;
  cancelar: () => void;
  removerCliente: () => void;
}

type Dialogo =
  | { tipo: "busqueda"; texto: string }
  | { tipo: "cliente"; identificacion: string }
  | { tipo: "guardadas" }
  | { tipo: "pago" }
  | { tipo: "visor"; ventaId: number }
  | null;

/** venta/FacturacionI — pantalla de facturación. */
export default function Facturacion({ control }: { control: RefObject<ControlFacturacion | null> }) {
  const api = useApi();
  const urlPdf = useUrlPdf();
  const app = useApp();
  const { mensaje, confirmar } = useMensajes();
  const tasa = app.config.dolar;

  const [txtCliente, setTxtCliente] = useState("");
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [repetirCliente, setRepetirCliente] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [items, setItems] = useState<ItemFactura[]>([]);
  const [sel, setSel] = useState(-1);
  const [ops, setOps] = useState({ aumentarUno: true, mostrarDolares: true, imprimirDirecto: false, repetirProductos: true });
  const [formato, setFormato] = useState<"bs" | "dolar" | "a4">("bs");
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [procesando, setProcesando] = useState(false);
  const [reloj, setReloj] = useState(() => new Date());
  const refCodigo = useRef<HTMLInputElement>(null);
  const refCantidad = useRef<HTMLInputElement>(null);
  const refCliente = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setInterval(() => setReloj(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const totales = useMemo(() => totalesFactura(items, app.config.iva), [items, app.config.iva]);

  function limpiar(conservarCliente = repetirCliente) {
    setItems([]);
    setSel(-1);
    setCodigo("");
    setCantidad("");
    if (!conservarCliente) { setCliente(null); setTxtCliente(""); }
    refCodigo.current?.focus();
  }

  useImperativeHandle(control, () => ({
    nueva: () => limpiar(false),
    facturar: () => facturar(),
    cancelar: () => limpiar(false),
    removerCliente: () => { setCliente(null); setTxtCliente(""); refCliente.current?.focus(); },
  }));

  async function buscarCliente() {
    const id = txtCliente.trim();
    if (!id) { setCliente(null); refCodigo.current?.focus(); return; }
    try {
      const r = await api<{ cliente: Cliente | null }>(`/api/clientes?id=${encodeURIComponent(id)}`);
      if (r.cliente) {
        setCliente(r.cliente);
        refCodigo.current?.focus();
      } else {
        setDialogo({ tipo: "cliente", identificacion: id });
      }
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  function agregarProducto(p: Producto, cant: number) {
    if (!(cant > 0)) { mensaje("Cantidad inválida", { tipo: "advertencia" }); return; }
    if (!p.es_decimal && !Number.isInteger(cant)) { mensaje("Este producto solo admite cantidades enteras", { tipo: "advertencia" }); return; }
    setItems((actuales) => {
      const i = actuales.findIndex((x) => x.productoId === p.id);
      // Sin "Repetir productos" el mismo producto suma en su fila existente
      if (i >= 0 && !ops.repetirProductos) {
        const copia = [...actuales];
        copia[i] = { ...copia[i], cantidad: copia[i].cantidad + cant };
        setSel(i);
        return copia;
      }
      setSel(actuales.length);
      return [...actuales, itemDesdeProducto(p, tasa, cant)];
    });
    if (p.stock < cant) {
      mensaje(`Stock disponible de [${p.codigo}]: ${p.stock}`, { tipo: "advertencia", titulo: "Facturacion" });
    }
    setCodigo("");
    setCantidad("");
    refCodigo.current?.focus();
  }

  const productoPendiente = useRef<Producto | null>(null);

  async function buscarCodigo() {
    const c = codigo.trim();
    if (!c) {
      // Sin código: Enter con una fila seleccionada pasa a editar su cantidad
      if (sel >= 0) refCantidad.current?.focus();
      return;
    }
    setCodigo("");
    try {
      const r = await api<{ producto: Producto }>(`/api/productos?codigo=${encodeURIComponent(c)}`);
      if (ops.aumentarUno) agregarProducto(r.producto, 1);
      else {
        productoPendiente.current = r.producto;
        refCantidad.current?.focus();
      }
    } catch (e) {
      if (e instanceof ErrorApi && e.estado === 404) setDialogo({ tipo: "busqueda", texto: c });
      else mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  function confirmarCantidad() {
    const cant = aNumero(cantidad);
    if (productoPendiente.current) {
      const p = productoPendiente.current;
      productoPendiente.current = null;
      agregarProducto(p, cant || 1);
      return;
    }
    if (sel >= 0 && items[sel]) {
      if (!(cant > 0)) return;
      if (!items[sel].esDecimal && !Number.isInteger(cant)) { mensaje("Este producto solo admite cantidades enteras", { tipo: "advertencia" }); return; }
      setItems(items.map((it, i) => (i === sel ? { ...it, cantidad: cant } : it)));
      setCantidad("");
      refCodigo.current?.focus();
    }
  }

  function remover() {
    if (sel < 0) return;
    setItems(items.filter((_, i) => i !== sel));
    setSel(-1);
  }

  async function guardarFactura() {
    if (!items.length) return mensaje("La factura no tiene productos", { tipo: "advertencia" });
    try {
      await api("/api/facturas-guardadas", {
        method: "POST", json: { items, clienteId: cliente?.id, total: totales.total, totalDolar: totales.totalDolar },
      });
      await mensaje("Factura guardada");
      limpiar(false);
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  function cargarGuardada(f: FacturaGuardada) {
    setItems(f.items);
    setSel(-1);
    if (f.cliente_id && f.identificacion) {
      setCliente({ id: f.cliente_id, identificacion: f.identificacion, tipo: f.tipo ?? "V", nombre: f.nombre ?? "", apellido: f.apellido ?? "",
        direccion: f.direccion ?? "", telefono: f.telefono ?? "" });
      setTxtCliente(f.identificacion);
    } else {
      setCliente(null);
      setTxtCliente("");
    }
    setDialogo(null);
  }

  function facturar() {
    if (!items.length) {
      mensaje("Debes agregar productos a la factura", { tipo: "advertencia", titulo: "Facturacion" });
      return;
    }
    setDialogo({ tipo: "pago" });
  }

  async function confirmarPago(pago: Pago) {
    setProcesando(true);
    try {
      const r = await api<{ venta: { id: number; numero: number } }>("/api/ventas", {
        method: "POST",
        json: { clienteId: cliente?.id ?? null, items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })), pago },
      });
      setDialogo(null);
      limpiar();
      app.notificarCambio();
      if (ops.imprimirDirecto) {
        window.open(await urlPdf(r.venta.id, formato), "_blank");
      } else if (await confirmar("Desea ver la factura", "Facturacion")) {
        setDialogo({ tipo: "visor", ventaId: r.venta.id });
      }
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Facturacion" });
    } finally {
      setProcesando(false);
    }
  }

  async function ultimaFactura() {
    try {
      const r = await api<{ venta: { id: number } | null }>("/api/ventas?ultima=1");
      if (!r.venta) return mensaje("No hay facturas registradas", { titulo: "Facturacion" });
      setDialogo({ tipo: "visor", ventaId: r.venta.id });
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  const usd = ops.mostrarDolares;
  const chk = (k: keyof typeof ops, texto: string, titulo?: string) => (
    <label className="sw-check" title={titulo}>
      <input type="checkbox" checked={ops[k]} onChange={(e) => setOps({ ...ops, [k]: e.target.checked })} />{texto}
    </label>
  );
  const deshab = (texto: string, marcado = false) => (
    <label className="sw-check" title={NO_DISPONIBLE}><input type="checkbox" disabled checked={marcado} readOnly />{texto}</label>
  );

  return (
    <div className="flex h-full flex-col gap-[7px] p-[6px]">
      {/* ---------- Fila superior ---------- */}
      <div className="flex h-[134px] flex-none gap-[7px]">
        <div className="relative min-w-0 flex-1 border border-[#c9c9c9]">
          <span className="absolute top-[18px] left-[8px]">Cliente</span>
          <input
            ref={refCliente}
            className="sw-campo centro absolute top-[14px] left-[52px] w-[146px]"
            title="Cédula del cliente para la factura"
            value={txtCliente}
            onChange={(e) => setTxtCliente(e.target.value.replace(/\D/g, "").slice(0, 12))}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); buscarCliente(); } }}
          />
          <label className="sw-check absolute top-[18px] left-[216px]" title="Repetir el ultimo cliente">
            <input type="checkbox" checked={repetirCliente} onChange={(e) => setRepetirCliente(e.target.checked)} />
          </label>
          <div className="absolute top-[44px] left-[7px] h-[83px] w-[250px] border border-[#d3d3d3] bg-[#f2f2f2] px-[9px] py-[10px] leading-[17px]">
            {cliente && (
              <>
                <div>({cliente.tipo}) {cliente.nombre} {cliente.apellido}</div>
                {cliente.telefono && <div>{cliente.telefono}</div>}
                {cliente.direccion && <div className="truncate">{cliente.direccion}</div>}
              </>
            )}
          </div>
          <div className="absolute top-[13px] right-[6px] text-right">{fechaReloj(reloj)}</div>
          <div className="absolute top-[36px] right-[6px] text-right font-bold">Tasa del día: {monto(tasa)} Bs.</div>

          <span className="absolute top-[81px] right-[142px] w-[146px]">Código</span>
          <input
            ref={refCodigo}
            autoFocus
            className="sw-campo absolute top-[103px] right-[142px] w-[146px]"
            title="Código del producto a vender"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); buscarCodigo(); } }}
          />
          <button type="button" className="absolute top-[106px] right-[118px]" title="Agregar un articulo a la factura"
            onClick={() => setDialogo({ tipo: "busqueda", texto: codigo })}>
            <img src={icono("_16/add.png")} alt="" />
          </button>
          <span className="absolute top-[81px] right-[34px] w-[64px]">Cantidad:</span>
          <input
            ref={refCantidad}
            className="sw-campo absolute top-[103px] right-[34px] w-[64px]"
            title="Cantidad del producto seleccionado"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmarCantidad(); } }}
          />
          <span className="absolute top-[106px] right-[10px]" title={`${NO_DISPONIBLE} (balanza inteligente)`}>
            <img src={icono("_16/refresh disabled.png")} alt="" />
          </span>
        </div>

        {/* Panel de totales */}
        <div className="relative w-[312px] flex-none bg-[#666] font-bold text-white">
          {usd && (
            <>
              <div className="absolute top-[10px] left-[7px] text-[12px]">total dólares.</div>
              <div className="absolute top-[24px] left-[6px] text-[24px] leading-[30px] text-[#00ff00]">{monto(totales.totalDolar)} $.</div>
            </>
          )}
          <div className="absolute top-[2px] right-[16px] text-right text-[12px] leading-[16px]">
            <div>subtotal</div>
            <div>{monto(totales.subtotal)} Bs.</div>
            <div className="mt-[4px]">iva</div>
            <div>{monto(totales.iva)} Bs.</div>
          </div>
          <div className="monoespaciado absolute right-[8px] bottom-[2px] text-[28px] leading-[36px] text-[#00ff00]">
            {monto(totales.total)} Bs.
          </div>
        </div>
      </div>

      {/* ---------- Fila inferior ---------- */}
      <div className="flex min-h-0 flex-1 gap-[7px]">
        <div className="min-w-0 flex-1 border border-[#c9c9c9] p-[9px]">
          <Tabla
            className="h-full"
            filas={items}
            seleccion={sel}
            onSeleccion={(i) => { setSel(i); setCantidad(""); }}
            onTecla={(e) => { if (e.key === "Delete") { e.preventDefault(); remover(); } }}
            altoFila={32}
            columnas={[
              { titulo: "#", ancho: 40, valor: (_it, i) => dos(i + 1) },
              { titulo: "Codigo", ancho: "20%", valor: (it) => it.codigo },
              { titulo: "Descripcion", ancho: "20%", valor: (it) => it.descripcion },
              { titulo: "Precio", ancho: "20%", valor: (it) => `${monto(it.precio)} Bs.${usd ? ` (${monto(it.precioDolar)} $.)` : ""}` },
              { titulo: "Cantidad", ancho: 75, valor: (it) => (it.esDecimal ? it.cantidad.toFixed(3) : it.cantidad) },
              { titulo: "Total", valor: (it) => `${monto(it.precio * it.cantidad)} Bs.${usd ? ` (${monto(it.precioDolar * it.cantidad)} $.)` : ""}` },
            ]}
          />
        </div>

        <div className="relative flex w-[312px] flex-none flex-col border border-[#c9c9c9] px-[9px] pt-[8px]">
          <div className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-[9px]">
            <div className="col-span-2">{chk("aumentarUno", "Aumentar cantidad siempre en uno (1)", "Al tener esta opcion seleccionada cada producto ingresado aumentara automaticamente su cantidad en uno (1) dentro de la factura")}</div>
            {chk("mostrarDolares", "Mostrar dólares")}
            {deshab("Dolar reconversión", true)}
            {chk("imprimirDirecto", "Imprimir directo", "Imprimir sin ver la factura")}
            {chk("repetirProductos", "Repetir productos", "Permite ingresar varias veces el mismo producto a la factura")}
            {deshab("Punto directo")}
            {deshab("Precio alternativo")}
            {deshab("Adjudicar venta")}
            <div className="flex items-center gap-2">
              {deshab("P/todos")}
              <select className="sw-combo w-[48px]" disabled title={NO_DISPONIBLE}><option>2</option></select>
            </div>
          </div>
          <div className="mt-[9px] flex gap-[12px]">
            <select className="sw-combo flex-1" disabled title={NO_DISPONIBLE}><option>{app.sesion.cedula} {app.sesion.nombre}</option></select>
            <button className="sw-boton w-[124px]" disabled title={NO_DISPONIBLE}>Agregar comisión</button>
          </div>

          <div className="mt-[44px] flex items-center">
            <button className="sw-boton w-[98px]" disabled={sel < 0} onClick={remover} title="Eliminar el producto que esta seleccionado">
              <img src={icono("_16/x.png")} alt="" />Remover
            </button>
            <button className="sw-boton ml-auto w-[116px]" onClick={() => limpiar(false)} title="Iniciar una nueva factura">Cancelar factura</button>
            <span className="ml-2 opacity-50" title={NO_DISPONIBLE}><img src={icono("_24/calc.png")} alt="Calculadora" /></span>
          </div>
          <div className="mt-[12px] flex items-center gap-2">
            <span>Almacen</span>
            <select className="sw-combo ml-[10px] flex-1" disabled title={NO_DISPONIBLE}><option>Almacen 1</option></select>
            <span className="opacity-60" title={NO_DISPONIBLE}><img src={icono("_16/refresh.png")} alt="" /></span>
          </div>
          <div className="mt-[10px]">{deshab("Usar stock global")}</div>

          <div className="mt-auto flex flex-col pb-[8px]">
            <div className="flex items-center gap-2">
              {deshab("Imprimir en servidor")}
              <button className="sw-boton" disabled title={NO_DISPONIBLE}>Imprimir garantía</button>
            </div>
            <div className="mt-[10px] flex items-center gap-[10px]">
              <span>Factura:</span>
              <label className="sw-radio" title="Factura en Bolivares"><input type="radio" checked={formato === "bs"} onChange={() => setFormato("bs")} />Bs.</label>
              <label className="sw-radio" title="Factural en dolares"><input type="radio" checked={formato === "dolar"} onChange={() => setFormato("dolar")} />$.</label>
              <label className="sw-radio" title="Factura A4"><input type="radio" checked={formato === "a4"} onChange={() => setFormato("a4")} />A4</label>
              <button type="button" className="ml-[6px]" title="Mostrar última factura" onClick={ultimaFactura}>
                <img src={icono("_16/find sale.png")} alt="" />
              </button>
            </div>
            <div className="mt-[14px] flex items-end justify-between">
              <div className="flex flex-col gap-[10px]">
                <button className="sw-boton w-[130px]" onClick={guardarFactura}><img src={icono("_16/save.png")} alt="" />Guardar factura</button>
                <button className="sw-boton w-[130px]" title="Ver facturas guardadas" onClick={() => setDialogo({ tipo: "guardadas" })}>facturas guardadas</button>
              </div>
              <button className={cx("sw-boton primario h-[32px] w-[130px] text-[18px] font-bold")} onClick={facturar} disabled={procesando}>
                Facturar
              </button>
            </div>
          </div>
        </div>
      </div>

      {dialogo?.tipo === "busqueda" && (
        <DialogoBusqueda
          tasa={tasa}
          textoInicial={dialogo.texto}
          onCerrar={() => { setDialogo(null); refCodigo.current?.focus(); }}
          onAceptar={(p) => { setDialogo(null); agregarProducto(p, aNumero(cantidad) > 0 ? aNumero(cantidad) : 1); }}
        />
      )}
      {dialogo?.tipo === "cliente" && (
        <DialogoCliente
          identificacion={dialogo.identificacion}
          onCerrar={() => setDialogo(null)}
          onGuardado={(c) => { setCliente(c); setTxtCliente(c.identificacion); setDialogo(null); refCodigo.current?.focus(); }}
        />
      )}
      {dialogo?.tipo === "guardadas" && <DialogoFacturasGuardadas onCerrar={() => setDialogo(null)} onSeleccionar={cargarGuardada} />}
      {dialogo?.tipo === "pago" && (
        <DialogoPago
          total={totales.total}
          totalDolar={totales.totalDolar}
          tasa={tasa}
          procesando={procesando}
          onCerrar={() => setDialogo(null)}
          onConfirmar={confirmarPago}
        />
      )}
      {dialogo?.tipo === "visor" && <VisorFactura ventaId={dialogo.ventaId} formato={formato} onCerrar={() => setDialogo(null)} />}
    </div>
  );
}
