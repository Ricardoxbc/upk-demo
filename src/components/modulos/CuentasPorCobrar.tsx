"use client";

import { useMemo, useState } from "react";
import { dos, fechaBarra, hoyISO, monto } from "@/lib/formato";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import CampoFecha from "../swing/CampoFecha";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import { aNumero, cx, icono } from "../swing/util";

/**
 * Recreación de dependencia/CuentasPorCobrarI (pestaña «Lista de deudores») para la presentación.
 * Trabaja con datos locales de ejemplo: no forma parte de la demo con base de datos.
 */

interface Abono { fecha: string; dolar: number; bs: number; referencia: string }
interface Cuenta { numero: string; cliente: string; ident: string; fecha: string; total: number; abonos: Abono[] }

const hace = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();

/** Cuentas de ejemplo (fechas relativas a hoy). */
const crearCuentas = (): Cuenta[] => [
  { numero: "000118", cliente: "COMERCIAL EJEMPLO C.A.", ident: "J-300000001", fecha: hace(12), total: 450, abonos: [{ fecha: hace(8), dolar: 300, bs: 12000, referencia: "0098812" }] },
  { numero: "000121", cliente: "MARIA PEREZ", ident: "V-12345678", fecha: hace(9), total: 120, abonos: [{ fecha: hace(4), dolar: 30, bs: 1200, referencia: "EFECTIVO" }] },
  { numero: "000124", cliente: "JOSE RAMIREZ", ident: "V-20456789", fecha: hace(6), total: 80, abonos: [] },
  { numero: "000127", cliente: "INVERSIONES DEMO", ident: "J-401234567", fecha: hace(5), total: 260, abonos: [{ fecha: hace(2), dolar: 200, bs: 8000, referencia: "0154870" }] },
  { numero: "000130", cliente: "ANA GOMEZ", ident: "V-18222333", fecha: hace(3), total: 64, abonos: [{ fecha: hace(1), dolar: 64, bs: 2560, referencia: "ZELLE 22" }] },
  { numero: "000133", cliente: "TECNO SERVICIOS", ident: "J-405556667", fecha: hace(1), total: 175, abonos: [] },
];

const abonado = (c: Cuenta) => c.abonos.reduce((a, x) => a + x.dolar, 0);
const restante = (c: Cuenta) => Math.max(0, c.total - abonado(c));

export default function CuentasPorCobrar() {
  const app = useApp();
  const { mensaje } = useMensajes();
  const tasa = app.config.dolar;
  const [cuentas, setCuentas] = useState<Cuenta[]>(crearCuentas);
  const [pendientes, setPendientes] = useState(false);
  const [numero, setNumero] = useState("");
  const [sel, setSel] = useState(-1);
  const [selPago, setSelPago] = useState(-1);
  const [f, setF] = useState({ dolar: "", bs: "", referencia: "" });
  const [rango] = useState(() => [hoyISO(new Date(Date.now() - 30 * 86_400_000)), hoyISO()]);

  const filas = useMemo(
    () => cuentas.filter((c) => (!pendientes || restante(c) > 0) && (!numero || c.numero.includes(numero))),
    [cuentas, pendientes, numero],
  );
  const cuenta = sel >= 0 ? filas[sel] : undefined;
  const totales = useMemo(() => {
    const total = filas.reduce((a, c) => a + c.total, 0), ab = filas.reduce((a, c) => a + abonado(c), 0);
    return { total, ab, falta: total - ab, deudas: filas.filter((c) => restante(c) > 0).length };
  }, [filas]);

  function cambiar(k: "dolar" | "bs", v: string) {
    const x = aNumero(v);
    if (k === "dolar") setF({ ...f, dolar: v, bs: Number.isNaN(x) || !v ? "" : (x * tasa).toFixed(2) });
    else setF({ ...f, bs: v, dolar: Number.isNaN(x) || !v ? "" : (x / tasa).toFixed(2) });
  }

  async function agregar() {
    if (!cuenta) return;
    const d = aNumero(f.dolar);
    if (!(d > 0)) return mensaje("Ingresa el monto del pago", { tipo: "advertencia", titulo: "Cuentas por cobrar" });
    if (d > restante(cuenta) + 0.001) return mensaje(`El pago supera el monto restante (${monto(restante(cuenta))} $)`, { tipo: "advertencia", titulo: "Cuentas por cobrar" });
    const nueva: Abono = { fecha: new Date().toISOString(), dolar: d, bs: d * tasa, referencia: f.referencia.trim() || "S/R" };
    const saldada = restante(cuenta) - d <= 0.001;
    setCuentas(cuentas.map((c) => (c.numero === cuenta.numero ? { ...c, abonos: [...c.abonos, nueva] } : c)));
    setF({ dolar: "", bs: "", referencia: "" });
    if (saldada) await mensaje(`La cuenta ${cuenta.numero} de ${cuenta.cliente} quedó saldada.`, { titulo: "Cuentas por cobrar" });
  }

  const ro = (v: string, w = 150) => <div className="sw-etiqueta-ro" style={{ width: w }}>{v}</div>;

  return (
    <div className="flex h-full flex-col p-[6px]">
      <div className="sw-tabs flex-none">
        <button type="button" className="sw-tab activa"><img src={icono("_24/debt.png")} alt="" />Lista de deudores</button>
        <button type="button" className="sw-tab" disabled title={NO_DISPONIBLE}><img src={icono("_24/search file.png")} alt="" />Detalles de las cuentas</button>
      </div>

      <div className="flex min-h-0 flex-1 gap-[7px] pt-[6px]">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[34px] flex-none items-center gap-[10px]">
            <span className="sw-titulo-azul text-[15px]">Cuentas por cobrar</span>
            <span className="ml-auto">Sucursal:</span>
            <select className="sw-combo w-[120px]" title={NO_DISPONIBLE}><option>Todas</option></select>
            <span>Numero:</span>
            <input className="sw-campo w-[80px]" value={numero} onChange={(e) => { setNumero(e.target.value.replace(/\D/g, "")); setSel(-1); }} />
            <label className="sw-check" title="Buscar solo cuentas sin facturar">
              <input type="checkbox" checked={pendientes} onChange={(e) => { setPendientes(e.target.checked); setSel(-1); }} />Pendientes
            </label>
          </div>
          <Tabla
            className="min-h-0 flex-1 border-2 !border-[#89b0d9]"
            filas={filas}
            seleccion={sel}
            onSeleccion={(i) => { setSel(i); setSelPago(-1); }}
            claveFila={(c) => c.numero}
            altoFila={27}
            estiloFila={(c) => (restante(c) <= 0 ? { color: "#1c6fd1" } : undefined)}
            columnas={[
              { titulo: "#", ancho: 34, valor: (_c, i) => dos(i + 1) },
              { titulo: "Numero", ancho: 70, valor: (c) => c.numero },
              { titulo: "Cliente", valor: (c) => c.cliente },
              { titulo: "Identificacion", ancho: 100, valor: (c) => c.ident },
              { titulo: "Fecha", ancho: 150, valor: (c) => fechaBarra(c.fecha) },
              { titulo: "Total $", ancho: 80, valor: (c) => monto(c.total), alinear: "right" },
              { titulo: "Abonado $", ancho: 80, valor: (c) => monto(abonado(c)), alinear: "right" },
              { titulo: "Restante $", ancho: 84, valor: (c) => monto(restante(c)), alinear: "right" },
              {
                titulo: "Estado", ancho: 84, alinear: "center",
                valor: (c) => (restante(c) <= 0
                  ? <b className="rounded-[9px] bg-[#e7f1fd] px-[7px] text-[11px] text-[#1c6fd1]">Pagada</b>
                  : <b className="rounded-[9px] bg-[#fff3bf] px-[7px] text-[11px] text-[#a15c07]">Pendiente</b>),
              },
            ]}
          />
        </div>

        <div className="flex w-[230px] flex-none flex-col gap-[5px] border border-[#d0d0d0] bg-[#f2f2f2] p-[8px]">
          <b className="sw-titulo-azul text-[14px]">Resumen</b>
          <div className="flex justify-between"><span>Resultados</span><b>{filas.length}</b></div>
          <span className="mt-[4px]">Rango de fechas</span>
          <CampoFecha valor={rango[0]} onCambio={() => undefined} />
          <CampoFecha valor={rango[1]} onCambio={() => undefined} />
          <span className="mt-[6px]">Total en cuentas</span>{ro(`${monto(totales.total)} $`, 212)}
          <span>Total pagado</span>{ro(`${monto(totales.ab)} $`, 212)}
          <span>Total para cobrar</span>
          <div className="sw-etiqueta-ro !h-[26px] w-full text-[14px] font-bold text-[#1c6fd1]">{monto(totales.falta)} $ ({monto(totales.falta * tasa)} Bs.)</div>
          <div className="flex justify-between"><span>Deudas</span><b>{totales.deudas}</b></div>
          <div className="mt-auto flex flex-col gap-[5px]">
            <button className="sw-boton w-full" disabled title={NO_DISPONIBLE}>Combinar cuentas seleccionadas</button>
            <button className="sw-boton w-full" disabled title={NO_DISPONIBLE}>Agregar nueva cuenta</button>
          </div>
        </div>
      </div>

      <div className={cx("mt-[7px] flex h-[176px] flex-none gap-[10px] border border-[#c9c9c9] p-[8px]", !cuenta && "opacity-60")}>
        <div className="flex w-[330px] flex-none flex-col gap-[6px]">
          <b className="text-[14px] text-[#555]">Agregar pago</b>
          <div className="flex items-center"><span className="w-[100px]">Cliente</span><span className="truncate font-bold">{cuenta ? `${cuenta.cliente} (${cuenta.numero})` : "Selecciona una cuenta"}</span></div>
          <div className="flex items-center"><span className="w-[100px]">Total Dólares</span>
            <input className="sw-campo w-[110px]" data-k="cxc-dolar" disabled={!cuenta} value={f.dolar} onChange={(e) => cambiar("dolar", e.target.value)} />
            <span className="ml-[10px] text-[#666]">Tasa {monto(tasa)}</span></div>
          <div className="flex items-center"><span className="w-[100px]">Total Bolívares</span>
            <input className="sw-campo w-[110px]" disabled={!cuenta} value={f.bs} onChange={(e) => cambiar("bs", e.target.value)} /></div>
          <div className="flex items-center"><span className="w-[100px]">Descripción</span>
            <input className="sw-campo flex-1" data-k="cxc-ref" disabled={!cuenta} placeholder="Referencia" value={f.referencia}
              onChange={(e) => setF({ ...f, referencia: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregar(); } }} /></div>
          <div className="flex justify-end">
            <button className="sw-boton primario w-[96px]" data-k="cxc-agregar" disabled={!cuenta || restante(cuenta) <= 0} onClick={agregar}>
              <img src={icono("_16/add.png")} alt="" className="brightness-0 invert" />Agregar
            </button>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-[4px] flex items-center justify-between">
            <span>Lista de pagos agregados</span>
            {cuenta && <span className="text-[#666]">Restante: <b className={restante(cuenta) <= 0 ? "text-[#1c6fd1]" : "text-[#c92a2a]"}>{monto(restante(cuenta))} $</b></span>}
          </div>
          <Tabla
            className="min-h-0 flex-1"
            filas={cuenta?.abonos ?? []}
            seleccion={selPago}
            onSeleccion={setSelPago}
            altoFila={24}
            columnas={[
              { titulo: "Fecha", ancho: 150, valor: (p) => fechaBarra(p.fecha) },
              { titulo: "Monto $", ancho: 90, valor: (p) => monto(p.dolar), alinear: "right" },
              { titulo: "Monto Bs.", ancho: 110, valor: (p) => monto(p.bs), alinear: "right" },
              { titulo: "Referencia", valor: (p) => p.referencia },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
