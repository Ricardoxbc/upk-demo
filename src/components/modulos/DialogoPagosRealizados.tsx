"use client";

import { useEffect, useMemo, useState } from "react";
import { pagoAcumulado } from "@/lib/calculo";
import { monto } from "@/lib/formato";
import type { PagoRealizado } from "@/lib/tipos";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import Ventana from "../swing/Ventana";
import { useApi } from "../swing/ApiContexto";

/** FacturaI.dialogoPagos — "Pagos realizados". */
export default function DialogoPagosRealizados({ desde, hasta, ventaInicial, onCerrar }: {
  desde: string; hasta: string; ventaInicial?: number; onCerrar: () => void;
}) {
  const api = useApi();
  const { puntos } = useApp();
  const { mensaje } = useMensajes();
  const [txtVenta, setTxtVenta] = useState(ventaInicial ? String(ventaInicial) : "");
  const [pagos, setPagos] = useState<PagoRealizado[]>([]);
  const [sel, setSel] = useState(-1);
  const [info, setInfo] = useState("");

  async function cargar(venta?: string) {
    try {
      const p = new URLSearchParams(venta ? { venta } : { desde, hasta });
      const r = await api<{ pagos: PagoRealizado[] }>(`/api/pagos?${p}`);
      setPagos(r.pagos);
      setSel(r.pagos.length === 1 && venta ? 0 : -1);
      setInfo(r.pagos.length ? "" : "No se encontraron pagos");
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  useEffect(() => { if (ventaInicial) cargar(String(ventaInicial)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Resumen: el pago seleccionado o la suma de todos los listados
  const r = useMemo(() => {
    const lista = sel >= 0 ? [pagos[sel]] : pagos;
    const s = (f: (p: PagoRealizado) => number) => lista.reduce((a, p) => a + f(p), 0);
    const recibido = s((p) => pagoAcumulado(p, p.tasa));
    const recibidoD = s((p) => pagoAcumulado(p, p.tasa) / p.tasa);
    const totalVentas = s((p) => p.total), totalVentasD = s((p) => p.total_dolar);
    return {
      efectivo: s((p) => p.efectivo), dolares: s((p) => p.dolar), biopago: s((p) => p.biopago), usdt: s((p) => p.usdt),
      cambio: s((p) => p.cambio_bs), transferencia: s((p) => p.transferencia), punto: s((p) => p.punto), zelle: s((p) => p.zelle),
      infoZelle: sel >= 0 ? pagos[sel].info_zelle : "", nombrePunto: sel >= 0 ? pagos[sel].punto_nombre : "",
      loteRef: sel >= 0 && (pagos[sel].punto_lote || pagos[sel].punto_referencia) ? `${pagos[sel].punto_lote} -- ${pagos[sel].punto_referencia}` : "",
      transferencias: lista.flatMap((p) => p.transferencias),
      recibido, recibidoD, ganancia: recibido - totalVentas, gananciaD: recibidoD - totalVentasD,
    };
  }, [pagos, sel]);

  const hay = pagos.length > 0;
  const v = (x: number) => (hay ? monto(x) : "");
  const campo = (titulo: string, valor: string, ancho: number) => (
    <div className="flex flex-col">
      <span className="mb-[8px]">{titulo}</span>
      <div className="sw-etiqueta-ro !h-[22px]" style={{ width: ancho }}>{valor}</div>
    </div>
  );

  return (
    <Ventana ancho={824} alto={650} onCerrar={onCerrar}>
      <div className="flex h-full flex-col">
        <div className="relative h-[98px] flex-none border-b border-[#d6d6d6]">
          <span className="absolute top-[4px] left-[7px] text-[20px] text-[#555]">Pagos realizados</span>
          <span className="absolute top-[37px] left-[7px] text-[14px] text-[#555]">Buscar por venta</span>
          <input
            data-foco
            className="sw-campo absolute top-[67px] left-[8px] w-[107px]"
            value={txtVenta}
            onChange={(e) => setTxtVenta(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => { if (e.key === "Enter" && txtVenta) { e.preventDefault(); cargar(txtVenta); } }}
          />
          <label className="sw-check absolute top-[14px] left-[180px]" title={NO_DISPONIBLE}><input type="checkbox" checked disabled readOnly />Incluir Abonos</label>
          <label className="sw-check absolute top-[41px] left-[180px]" title={NO_DISPONIBLE}><input type="checkbox" disabled />Excluir ventas</label>
          <div className="absolute top-[6px] left-[308px] flex h-[53px] w-[492px] items-center justify-center border border-[#d0d0d0] text-[#555]">{info}</div>
          <select className="sw-combo absolute top-[67px] left-[308px] w-[352px]">
            {puntos.map((p) => <option key={p.id}>{p.nombre} - {p.serial}</option>)}
          </select>
          <button className="sw-boton primario absolute top-[67px] left-[682px] w-[117px] font-bold" onClick={() => { setTxtVenta(""); cargar(); }}>Ver todos</button>
        </div>

        <Tabla
          className="mx-[8px] mt-[8px] h-[193px] flex-none"
          centrada
          filas={pagos}
          seleccion={sel}
          onSeleccion={(i) => setSel(i === sel ? -1 : i)}
          claveFila={(p) => p.id}
          columnas={[
            { titulo: "Venta", ancho: 75, valor: (p) => p.venta, alinear: "left" },
            { titulo: "Efectivo", ancho: 167, valor: (p) => monto(p.efectivo), alinear: "left" },
            { titulo: "Dolares", ancho: 120, valor: (p) => `${monto(p.dolar + p.usdt)} | Zle: ${monto(p.zelle)} $.`, alinear: "left" },
            { titulo: "Transferencia", ancho: 143, valor: (p) => monto(p.transferencia), alinear: "left" },
            { titulo: "Punto", ancho: 143, valor: (p) => monto(p.punto), alinear: "left" },
            { titulo: "Total", valor: (p) => `${monto(p.total)}  (${monto(pagoAcumulado(p, p.tasa) - p.total)})`, alinear: "left" },
          ]}
        />

        <div className="relative min-h-0 flex-1 px-[12px] pt-[14px]">
          <div className="flex gap-[22px]">
            {campo("Efectivo", v(r.efectivo), 86)}
            {campo("Dólares", v(r.dolares), 88)}
            {campo("Biopago", v(r.biopago), 96)}
            {campo("USDT", v(r.usdt), 96)}
            {campo("Cambio Bs", v(r.cambio), 64)}
            {campo("Transferencia", v(r.transferencia), 228)}
          </div>
          <div className="mt-[10px] flex gap-[22px]">
            {campo("Punto de venta", v(r.punto), 196)}
            {campo("Zelle", v(r.zelle), 96)}
            {campo("Info Zelle", r.infoZelle, 96)}
            <div className="flex flex-col pt-[6px]">
              <span className="mb-[8px]">Deuda $</span>
              <div className="sw-etiqueta-ro !h-[22px] w-[64px]">{hay ? "0.00" : ""}</div>
            </div>
          </div>
          <div className="mt-[10px] flex gap-[22px]">
            {campo("Nombre del punto", r.nombrePunto, 196)}
            {campo("Lote  --  Referencia", r.loteRef, 96)}
            <div title={NO_DISPONIBLE}>{campo("Pesos", hay ? "0.00" : "", 96)}</div>
          </div>
          <div className="mt-[10px] flex flex-col">
            <span className="mb-[8px]">Abonos recibidos</span>
            <div className="sw-etiqueta-ro !h-[22px] w-[514px]">
              {hay ? "Abonos/Créditos recibidos: 0  |  0.00 Bs.  |  0.00 $.  |  Total: 0.00 $" : ""}
            </div>
          </div>

          <div className="absolute bottom-[50px] left-[12px]">Total recibido / Ganancia al dólar</div>
          <div className="absolute bottom-[16px] left-[12px] text-[14px] text-[#555]">
            {hay
              ? `${monto(r.recibido)} Bs. (${monto(r.recibidoD)} $.)  ${monto(r.ganancia)} Bs. (${monto(r.gananciaD)} $.)`
              : "0.00"}
          </div>
          <div className="absolute bottom-[14px] left-[468px] flex flex-col gap-[10px]">
            <button className="sw-boton w-[76px]" disabled title={NO_DISPONIBLE}>Imprimir</button>
            <button className="sw-boton w-[76px]" onClick={onCerrar}>Cerrar</button>
          </div>

          <Tabla
            className="absolute top-[106px] right-[8px] bottom-[10px] w-[228px]"
            centrada
            filas={r.transferencias}
            columnas={[
              { titulo: "Banco", ancho: 76, valor: (t) => t.banco },
              { titulo: "Total", ancho: 76, valor: (t) => monto(t.monto) },
              { titulo: "Referencia", valor: (t) => t.referencia },
            ]}
          />
        </div>
      </div>
    </Ventana>
  );
}
