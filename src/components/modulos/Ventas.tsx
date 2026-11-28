"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { dos, fechaTabla, hoyISO, monto } from "@/lib/formato";
import type { ItemFactura } from "@/lib/tipos";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import CampoFecha from "../swing/CampoFecha";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import { cx, icono } from "../swing/util";
import { useApi } from "../swing/ApiContexto";
import DialogoPagosRealizados from "./DialogoPagosRealizados";
import VisorFactura from "./VisorFactura";

export interface Venta {
  id: number;
  numero: number;
  empleado_id: number;
  vendedor: string;
  cliente: string;
  cliente_nombre: string;
  items: ItemFactura[];
  subtotal: number; iva: number; descuento: number; total: number;
  subtotal_dolar: number; iva_dolar: number; descuento_dolar: number; total_dolar: number;
  tasa: number; ganancia: number; ganancia_dolar: number;
  fecha: string;
  excepcion: boolean;
}

const PAGOS = ["Seleccione", "Efectivo", "Biopago", "Dólares", "Zelle", "USDT", "Punto de venta", "Transferencia", "Excepción de pago"];

/** venta/FacturaI — ventas realizadas. */
export default function Ventas() {
  const api = useApi();
  const app = useApp();
  const { mensaje, confirmar } = useMensajes();
  const hoy = hoyISO();
  const [filtro, setFiltro] = useState({ numero: "", cliente: "", pago: "Seleccione", vendedor: 0, desde: hoy, hasta: hoy });
  const [ventas, setVentas] = useState<Venta[] | null>(null);
  const [sel, setSel] = useState(-1);
  const [selDetalle, setSelDetalle] = useState(-1);
  const [formato, setFormato] = useState<"bs" | "dolar" | "a4">("bs");
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [dialogo, setDialogo] = useState<"pagos" | "visor" | null>(null);
  const [buscando, setBuscando] = useState(false);

  const buscar = useCallback(async (f = filtro) => {
    setBuscando(true);
    try {
      const p = new URLSearchParams({ desde: f.desde, hasta: f.hasta });
      if (f.numero) p.set("numero", f.numero);
      if (f.cliente) p.set("cliente", f.cliente);
      if (f.vendedor) p.set("vendedor", String(f.vendedor));
      if (f.pago !== "Seleccione") p.set("pago", f.pago);
      const r = await api<{ ventas: Venta[] }>(`/api/ventas?${p}`);
      setVentas(r.ventas);
      setSel(-1);
      setSelDetalle(-1);
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    } finally {
      setBuscando(false);
    }
  }, [filtro, mensaje]);

  // Buscar al abrir y cuando otra ventana registra cambios (nueva venta)
  useEffect(() => { buscar(); }, [app.version]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!menu) return;
    const c = () => setMenu(null);
    window.addEventListener("mousedown", c);
    return () => window.removeEventListener("mousedown", c);
  }, [menu]);

  const venta = ventas && sel >= 0 ? ventas[sel] : null;

  const resumen = useMemo(() => {
    const v = ventas ?? [];
    const s = (f: (x: Venta) => number) => v.reduce((a, x) => a + f(x), 0);
    const total = s((x) => x.total), totalD = s((x) => x.total_dolar);
    const comisionD = s((x) => x.items.reduce((a, i) => a + (i.comisionDolar ?? 0), 0));
    return {
      total, totalD,
      ganancia: s((x) => x.ganancia), gananciaD: s((x) => x.ganancia_dolar),
      iva: s((x) => x.iva), ivaD: s((x) => x.iva_dolar),
      incentivo: total * (app.config.incentivo / 100), incentivoD: totalD * (app.config.incentivo / 100),
      comision: s((x) => x.items.reduce((a, i) => a + (i.comisionDolar ?? 0), 0) * x.tasa), comisionD,
      tasaProm: v.length ? s((x) => x.tasa) / v.length : 0,
    };
  }, [ventas, app.config.incentivo]);

  async function devolucion() {
    if (!venta) return;
    if (app.sesion.rol !== "administrador") return mensaje("No permitido", { tipo: "advertencia" });
    if (!(await confirmar("Desea realizar esta devolución", "Devolucion"))) return;
    try {
      await api(`/api/ventas/${venta.id}`, { method: "DELETE" });
      app.notificarCambio();
      await buscar();
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  const ro = (v: string) => <div className="sw-etiqueta-ro w-[150px]">{v}</div>;
  const iconoBoton = (img: string, titulo: string, accion?: () => void, habilitado = true, requiereVenta = true) => (
    <button
      type="button"
      title={habilitado ? titulo : `${titulo} (${NO_DISPONIBLE})`}
      disabled={!habilitado || (requiereVenta ? !venta : !ventas?.length)}
      onClick={accion}
      className="disabled:opacity-35 disabled:grayscale"
    >
      <img src={icono(img)} alt={titulo} />
    </button>
  );

  return (
    <div className="flex h-full flex-col gap-[7px] p-[6px]">
      <div className="flex min-h-0 flex-1 gap-[7px]">
        {/* Lista de ventas */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[24px] flex-none items-center gap-[18px]">
            <span className="sw-titulo-azul text-[15px]">Ventas realizadas</span>
            <div className="sw-etiqueta-ro flex-1 justify-center text-[#0a8f2e]">
              {ventas && ventas.length > 0 && <>Resultados: <b className="mx-1">{ventas.length}</b> | Tasa prom: <b className="ml-1">{monto(resumen.tasaProm)}</b></>}
            </div>
            <button className="sw-boton w-[112px]" disabled title={NO_DISPONIBLE}>Imprimir ventas</button>
          </div>
          <Tabla
            className="mt-[8px] min-h-0 flex-1 border-2 !border-[#89b0d9]"
            filas={ventas ?? []}
            seleccion={sel}
            onSeleccion={(i) => { setSel(i); setSelDetalle(-1); }}
            onContexto={(_i, e) => setMenu({ x: e.clientX, y: e.clientY })}
            claveFila={(v) => v.id}
            columnas={[
              { titulo: "#", ancho: 40, valor: (_v, i) => dos(i + 1) },
              { titulo: "Numero", ancho: 75, valor: (v) => String(v.numero).padStart(6, "0") },
              { titulo: "Vendedor", ancho: "17%", valor: (v) => `${app.empleados.find((e) => e.id === v.empleado_id)?.cedula ?? ""} ${v.vendedor}` },
              { titulo: "Cliente", ancho: "17%", valor: (v) => v.cliente },
              { titulo: "Total", ancho: "17%", valor: (v) => `${monto(v.total)} Bs. ( ${monto(v.total_dolar)} $. )` },
              { titulo: "Filtro pago", ancho: "17%", valor: (v) => (v.excepcion ? "Excepción" : "--") },
              { titulo: "Fecha", valor: (v) => fechaTabla(v.fecha) },
            ]}
          />
        </div>

        {/* Filtros y totales */}
        <div className="flex w-[250px] flex-none flex-col">
          <form
            className="flex h-[226px] flex-none flex-col border border-[#d0d0d0] bg-[#f2f2f2] px-[8px] pt-[8px]"
            onSubmit={(e) => { e.preventDefault(); buscar(); }}
          >
            <div className="flex items-center justify-between">
              <span className="sw-titulo-azul text-[14px]">Filtrar facturas</span>
              <select className="sw-combo w-[102px]" title="Solo Ventas"><option>Solo Ventas</option></select>
            </div>
            <div className="mt-[10px] flex items-center">
              <span className="w-[52px]">Numero</span>
              <input className="sw-campo w-[64px]" value={filtro.numero} onChange={(e) => setFiltro({ ...filtro, numero: e.target.value.replace(/\D/g, "") })} />
              <span className="ml-auto mr-[6px]">Cliente</span>
              <input className="sw-campo w-[60px]" value={filtro.cliente} onChange={(e) => setFiltro({ ...filtro, cliente: e.target.value })} />
            </div>
            <div className="mt-[10px] flex items-center">
              <span className="w-[68px]">Pagos</span>
              <select className="sw-combo flex-1" value={filtro.pago} onChange={(e) => setFiltro({ ...filtro, pago: e.target.value })}>
                {PAGOS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="mt-[10px] flex items-center">
              <span className="w-[68px]">Vendedor</span>
              <select className="sw-combo flex-1" value={filtro.vendedor} onChange={(e) => setFiltro({ ...filtro, vendedor: Number(e.target.value) })}>
                <option value={0}>Seleccione</option>
                {app.empleados.map((e) => <option key={e.id} value={e.id}>{e.cedula} {e.nombre} {e.apellido}</option>)}
              </select>
            </div>
            <span className="mt-[10px]">Rango de fechas</span>
            <div className="mt-[6px] flex gap-[8px]">
              <CampoFecha className="flex-1" valor={filtro.desde} onCambio={(v) => setFiltro({ ...filtro, desde: v })} />
              <CampoFecha className="flex-1" valor={filtro.hasta} onCambio={(v) => setFiltro({ ...filtro, hasta: v })} />
            </div>
            <button className="sw-boton primario mt-[9px] h-[19px] w-full font-bold" type="submit" disabled={buscando}>Buscar</button>
          </form>
          <div className="mt-[6px] flex flex-col gap-[4px] pl-[2px]">
            <div className="flex justify-between"><span>Total en ventas:</span>{ro(ventas?.length ? `${monto(resumen.total)} Bs.` : "")}</div>
            <div className="flex justify-end">{ro(ventas?.length ? `${monto(resumen.totalD)} $.` : "")}</div>
            <div className="mt-[16px] flex justify-between"><span>Ganancia total</span>{ro(ventas?.length ? `${monto(resumen.ganancia)} Bs.` : "")}</div>
            <div className="flex justify-end">{ro(ventas?.length ? `${monto(resumen.gananciaD)} $.` : "")}</div>
          </div>
          <div className="mt-auto flex flex-col gap-[4px] pb-[2px] pl-[2px]">
            <div className="flex justify-between"><span>Iva total:</span>{ro(ventas?.length ? `${monto(resumen.iva)} Bs.` : "")}</div>
            <div className="flex justify-between"><span>Incentivo</span>{ro(ventas?.length ? `${monto(resumen.incentivo)} Bs. (${monto(resumen.incentivoD)} $.)` : "")}</div>
            <div className="flex justify-between"><span>Comisión</span>{ro(ventas?.length ? `${monto(resumen.comision)} Bs. (${monto(resumen.comisionD)} $.)` : "")}</div>
          </div>
        </div>
      </div>

      {/* Detalle de la venta */}
      <div className="flex h-[160px] flex-none gap-[8px] border border-[#c9c9c9] px-[6px] pt-[6px] pb-[8px]">
        <div className="w-[320px] flex-none leading-[21.5px]">
          <div className="text-[14px] font-bold text-[#555]">Detalle de la venta</div>
          {([
            ["Subtotal", venta && `${monto(venta.subtotal)} Bs. ( ${monto(venta.subtotal_dolar)} $.)`],
            ["Iva", venta && `${monto(venta.iva)} Bs. ( ${monto(venta.iva_dolar)} $.)`],
            ["Descuento", venta && `${monto(venta.descuento)} Bs. ( ${monto(venta.descuento_dolar)} $.)`],
            ["Total", venta && `${monto(venta.total)} Bs. ( ${monto(venta.total_dolar)} $.) +${monto(venta.ganancia)} Bs. (${monto(venta.ganancia_dolar)} $.)`],
          ] as const).map(([k, v]) => (
            <div key={k} className="flex"><span className="w-[67px] flex-none">{k}</span><span className="truncate">{v}</span></div>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[26px] flex-none items-center gap-[12px]">
            <button className="sw-boton !h-[24px] w-[96px]" disabled={!venta} onClick={() => setDialogo("visor")}>
              <img src={icono("_16/print.png")} alt="" />Imprimir
            </button>
            <label className="sw-radio"><input type="radio" checked={formato === "bs"} onChange={() => setFormato("bs")} />B</label>
            <label className="sw-radio"><input type="radio" checked={formato === "dolar"} onChange={() => setFormato("dolar")} />$</label>
            <label className="sw-radio"><input type="radio" checked={formato === "a4"} onChange={() => setFormato("a4")} />A4</label>
            <label className="sw-check" title={NO_DISPONIBLE}><input type="checkbox" disabled />Imp. Servidor</label>
            <div className="ml-auto flex items-center gap-[8px]">
              {iconoBoton("_24/money green.png", "Pagos realizados", () => setDialogo("pagos"), true, false)}
              {iconoBoton("_24/search sale.png", "Buscar ventas por producto", undefined, false)}
              {iconoBoton("_24/trash red.png", "Borrar Factura", devolucion)}
              {iconoBoton("_24/remove.png", "Ocultar los datos", () => setSel(-1))}
              {iconoBoton("_24/user change.png", "Ver comisiones", undefined, false)}
            </div>
          </div>
          <Tabla
            className="mt-[4px] min-h-0 flex-1"
            centrada
            filas={venta?.items ?? []}
            seleccion={selDetalle}
            onSeleccion={setSelDetalle}
            altoFila={22}
            columnas={[
              { titulo: "#", ancho: 40, valor: (_x, i) => dos(i + 1), alinear: "left" },
              { titulo: "Codigo", ancho: "15%", valor: (x) => x.codigo },
              { titulo: "Desc", ancho: "15%", valor: (x) => x.descripcion, alinear: "left" },
              { titulo: "Precio", ancho: "15%", valor: (x) => `${monto(x.precio)} Bs. ( ${monto(x.precioDolar)} $. )`, alinear: "left" },
              { titulo: "Cant", ancho: 66, valor: (x) => x.cantidad, alinear: "left" },
              {
                titulo: "Total", alinear: "left",
                valor: (x) => `${monto(x.precio * x.cantidad)} Bs. (${monto(x.precioDolar * x.cantidad)} $.) +(${monto((x.precioDolar - x.costoDolar) * x.cantidad * (venta?.tasa ?? 0))} Bs.)`,
              },
            ]}
          />
        </div>
      </div>

      {menu && venta && (
        <div className="sw-menu fixed" style={{ left: menu.x, top: menu.y }} onMouseDown={(e) => e.stopPropagation()}>
          {["Ver detalles de la venta", "Verificar método de pago", "Ver comisiones de la venta", "Rehacer la factura", "Imprimir garantía"].map((t) => (
            <div key={t} className="sw-menu-item deshabilitado !h-[24px] !pl-[14px]" title={NO_DISPONIBLE}>{t}</div>
          ))}
          <hr className="sw-separador my-[3px]" />
          <div className={cx("sw-menu-item !h-[24px] !pl-[14px] text-[red]")} onClick={() => { setMenu(null); devolucion(); }}>
            Hacer devolucion de la venta
          </div>
        </div>
      )}

      {dialogo === "pagos" && (
        <DialogoPagosRealizados desde={filtro.desde} hasta={filtro.hasta} ventaInicial={venta?.numero} onCerrar={() => setDialogo(null)} />
      )}
      {dialogo === "visor" && venta && <VisorFactura ventaId={venta.id} formato={formato} onCerrar={() => setDialogo(null)} />}
    </div>
  );
}
