"use client";

import { useState } from "react";
import { monto } from "@/lib/formato";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import { useMensajes } from "../swing/Mensajes";
import Ventana from "../swing/Ventana";
import { aNumero, cx } from "../swing/util";
import { useApi } from "../swing/ApiContexto";

const PESTANAS = ["Generales", "Varias", "Precios / Dólar", "Facturas", "x"];

/** Principal.dialogoConfiguracionInterna — solo la pestaña "Generales" está activa en la demo. */
export default function Configuracion({ onCerrar }: { onCerrar: () => void }) {
  const api = useApi();
  const app = useApp();
  const { mensaje } = useMensajes();
  const c = app.config;
  const [f, setF] = useState({
    dolar: String(c.dolar), iva: String(c.iva), nombre_empresa: c.nombre_empresa, direccion: c.direccion,
    telefono: c.telefono, rif: c.rif, incentivo: String(c.incentivo), acceso_especial: c.acceso_especial,
    info: c.info, info_factura1: c.info_factura1,
  });
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const dolar = aNumero(f.dolar);

  async function guardar() {
    if (!(dolar > 0)) return mensaje("Valor del dólar inválido", { tipo: "error", titulo: "Error" });
    const iva = aNumero(f.iva);
    if (Number.isNaN(iva)) return mensaje("Valor del impuesto inválido", { tipo: "error", titulo: "Error" });
    setGuardando(true);
    try {
      await api("/api/config", { method: "PUT", json: { ...f, dolar, iva, incentivo: aNumero(f.incentivo) || 0 } });
      await app.recargar();
      app.notificarCambio();
      await mensaje("Configuración guardada");
      onCerrar();
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    } finally {
      setGuardando(false);
    }
  }

  // Posiciones absolutas tomadas de Principal.form (DesignAbsoluteLayout)
  const etiqueta = (x: number, y: number, texto: string) => (
    <span className="absolute" style={{ left: x, top: y }}>{texto}</span>
  );
  const campo = (x: number, y: number, w: number, k: keyof typeof f, titulo?: string, tipo = "text") => (
    <input className="sw-campo absolute" style={{ left: x, top: y, width: w }} value={f[k]} onChange={set(k)} title={titulo} type={tipo} />
  );

  return (
    <Ventana ancho={361} alto={650} onCerrar={onCerrar}>
      <div className="flex h-full flex-col">
        <div className="sw-tabs flex-none px-1">
          {PESTANAS.map((p, i) => (
            <button key={p} type="button" className={cx("sw-tab !h-[30px]", i === 0 && "activa")} disabled={i !== 0} title={i ? NO_DISPONIBLE : undefined}>
              {p}
            </button>
          ))}
        </div>
        <div className="relative min-h-0 flex-1">
          <span className="absolute top-[6px] left-[6px] text-[20px]">Configuración</span>
          <input
            className="sw-campo absolute top-[11px] left-[223px] w-[100px]" type="password" value={f.acceso_especial}
            onChange={set("acceso_especial")}
            title="Esta clave te permitirá realizar operaciones que incluso los administradores no pueden hacer"
          />
          <hr className="sw-separador absolute top-[44px] left-[6px] w-[317px]" />

          {etiqueta(12, 60, "Dólar de sistema")}
          {campo(164, 55, 159, "dolar")}
          {etiqueta(12, 86, " 1 $ ")}
          <span className="absolute top-[86px] left-[164px] w-[159px]">{dolar > 0 ? monto(dolar) : "0.00"}</span>
          <hr className="sw-separador absolute top-[122px] left-[6px] w-[317px]" />

          {etiqueta(6, 138, "Dólar de recepción")}
          <input className="sw-campo absolute top-[133px] left-[165px] w-[158px]" value={c.dolar_recepcion > 0 ? String(c.dolar_recepcion) : ""} disabled title={NO_DISPONIBLE} readOnly />
          {etiqueta(6, 164, " 1 $ ")}
          <span className="absolute top-[164px] left-[165px] text-[#8c8c8c]">0,00</span>
          <hr className="sw-separador absolute top-[200px] left-[6px] w-[317px]" />

          {etiqueta(6, 214, "Valor del impuesto")}
          {campo(150, 211, 190, "iva", "Valor del iva, calculado en decímales.")}
          {etiqueta(6, 242, "Nombre para facturas")}
          {campo(150, 239, 190, "nombre_empresa")}
          {etiqueta(6, 270, "Dirección")}
          {campo(150, 267, 190, "direccion")}
          {etiqueta(6, 298, "Teléfono")}
          {campo(150, 295, 190, "telefono")}
          {etiqueta(6, 326, "Rif")}
          {campo(150, 323, 190, "rif")}
          {etiqueta(6, 354, "Incentivos %")}
          {campo(150, 351, 190, "incentivo", "Bonificación otorgada a los empleados de acuerdo a sus ventas")}
          {etiqueta(6, 382, "Información")}
          {campo(150, 379, 190, "info", "Información presente en las facturas detalladas")}
          {etiqueta(6, 410, "Info factura (head)")}
          {campo(150, 407, 190, "info_factura1", "Información presente en las facturas detalladas")}
        </div>
        <div className="relative h-[53px] flex-none">
          <button className="sw-boton absolute top-[6px] left-[205px] h-[39px] w-[141px]" onClick={guardar} disabled={guardando}>
            Guardar
          </button>
        </div>
      </div>
    </Ventana>
  );
}
