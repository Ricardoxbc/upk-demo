"use client";

import { useEffect, useState } from "react";
import { dos } from "@/lib/formato";
import type { Producto, Serial } from "@/lib/tipos";
import { useMensajes } from "../swing/Mensajes";
import Tabla from "../swing/Tabla";
import Ventana from "../swing/Ventana";
import { icono } from "../swing/util";
import { useApi } from "../swing/ApiContexto";

type Campos = Omit<Serial, "id" | "estado">;
const VACIO: Campos = { serial: "", imei1: "", imei2: "", color: "", condicion: "NUEVO" };

/**
 * ArticuloI.dialogoSeriales + dialogoProductoSerial:
 * inventario disponible por serial/IMEI. Al guardar, el stock queda igual al número de seriales disponibles.
 */
export default function DialogoSeriales({ producto, onCerrar, onGuardado }: {
  producto: Producto;
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}) {
  const api = useApi();
  const { mensaje, confirmar } = useMensajes();
  const [lista, setLista] = useState<Serial[]>([]);
  const [vendidos, setVendidos] = useState<Serial[]>([]);
  const [todos, setTodos] = useState(false);
  const [sel, setSel] = useState(-1);
  const [nuevo, setNuevo] = useState<Campos>(VACIO);
  const [mantener, setMantener] = useState<Record<keyof Campos, boolean>>({ serial: false, imei1: false, imei2: false, color: true, condicion: true });
  const [cambios, setCambios] = useState(false);

  useEffect(() => {
    api<{ seriales: Serial[] }>(`/api/productos/${producto.id}/seriales?todos=1`).then((r) => {
      setLista(r.seriales.filter((s) => s.estado === "DISPONIBLE"));
      setVendidos(r.seriales.filter((s) => s.estado !== "DISPONIBLE"));
    }).catch((e) => mensaje(e.message, { tipo: "error", titulo: "Error" }));
  }, [producto.id, mensaje]);

  const filas = todos ? [...lista, ...vendidos] : lista;

  function ingresar() {
    const s = { ...nuevo, serial: nuevo.serial.trim().toUpperCase(), imei1: nuevo.imei1.trim(), imei2: nuevo.imei2.trim(), color: nuevo.color.trim().toUpperCase(), condicion: nuevo.condicion.trim().toUpperCase() || "NUEVO" };
    if (!s.imei1) return mensaje("El Imei 1 es obligatorio", { tipo: "advertencia" });
    if ([...lista, ...vendidos].some((x) => x.imei1 === s.imei1)) return mensaje("Ese Imei ya está registrado", { tipo: "advertencia" });
    setLista([...lista, { ...s, estado: "DISPONIBLE" }]);
    setCambios(true);
    setNuevo({
      serial: mantener.serial ? nuevo.serial : "", imei1: mantener.imei1 ? nuevo.imei1 : "", imei2: mantener.imei2 ? nuevo.imei2 : "",
      color: mantener.color ? nuevo.color : "", condicion: mantener.condicion ? nuevo.condicion : "NUEVO",
    });
  }

  async function quitar() {
    const s = filas[sel];
    if (!s || s.estado !== "DISPONIBLE") return;
    if (!(await confirmar(`¿Quitar el Imei ${s.imei1} del inventario?`, "Seriales"))) return;
    setLista(lista.filter((x) => x !== s));
    setSel(-1);
    setCambios(true);
  }

  async function guardar() {
    try {
      await api(`/api/productos/${producto.id}/seriales`, { method: "PUT", json: { seriales: lista } });
      await onGuardado();
      await mensaje(`Seriales guardados. Stock actual: ${lista.length}`, { titulo: "Seriales" });
      onCerrar();
    } catch (e) {
      mensaje(e instanceof Error ? e.message : String(e), { tipo: "error", titulo: "Error" });
    }
  }

  const campo = (titulo: string, k: keyof Campos, ancho: number) => (
    <div className="flex flex-col">
      <span>{titulo}</span>
      <input className="sw-campo mt-[2px]" style={{ width: ancho }} value={nuevo[k]}
        onChange={(e) => setNuevo({ ...nuevo, [k]: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ingresar(); } }} />
      <label className="sw-check mt-[3px] text-[11px]" title="Mantener el valor actual entre filas">
        <input type="checkbox" checked={mantener[k]} onChange={(e) => setMantener({ ...mantener, [k]: e.target.checked })} />Mantener
      </label>
    </div>
  );

  return (
    <Ventana ancho={760} alto={560} onCerrar={onCerrar}>
      <div className="flex h-full flex-col px-[12px] pb-[10px]">
        <div className="flex h-[44px] flex-none items-center justify-between">
          <span className="text-[24px] font-light">Seriales</span>
          <span className="truncate px-4 text-[#555]">[{producto.codigo}] {producto.descripcion}</span>
          <button className="sw-boton primario w-[80px]" disabled={!cambios} onClick={guardar}
            title="Al guardar los cambios, se actualizarán con los seriales que dejes">Guardar</button>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <div className="font-bold">Inventario disponible para este producto</div>
            <div className="text-[#555]">Para alterar el inventario, elimina los seriales necesarios o agrega nuevos</div>
          </div>
          <label className="sw-check" title="Incluir los seriales que ya han sido vendidos">
            <input type="checkbox" checked={todos} onChange={(e) => { setTodos(e.target.checked); setSel(-1); }} />Mostrar todos
          </label>
        </div>
        <Tabla
          className="mt-[6px] min-h-0 flex-1"
          filas={filas}
          seleccion={sel}
          onSeleccion={setSel}
          onTecla={(e) => { if (e.key === "Delete") { e.preventDefault(); quitar(); } }}
          estiloFila={(s) => (s.estado !== "DISPONIBLE" ? { color: "#9a9a9a" } : undefined)}
          columnas={[
            { titulo: "#", ancho: 36, valor: (_s, i) => dos(i + 1) },
            { titulo: "Serial", valor: (s) => s.serial },
            { titulo: "Imei 1", valor: (s) => s.imei1 },
            { titulo: "Imei 2", valor: (s) => s.imei2 },
            { titulo: "Color", ancho: 90, valor: (s) => s.color },
            { titulo: "Condición", ancho: 90, valor: (s) => s.condicion },
            { titulo: "Estado", ancho: 96, valor: (s) => s.estado },
          ]}
        />
        <div className="mt-[8px] flex items-start gap-[10px] border-t border-[#d6d6d6] pt-[8px]">
          {campo("Serial", "serial", 120)}
          {campo("* Imei 1", "imei1", 140)}
          {campo("Imei 2", "imei2", 140)}
          {campo("Color", "color", 90)}
          {campo("Condición", "condicion", 90)}
          <div className="ml-auto flex flex-col gap-[6px] pt-[16px]">
            <button className="sw-boton w-[84px]" onClick={ingresar}><img src={icono("_16/add.png")} alt="" />Ingresar</button>
            <button className="sw-boton w-[84px]" disabled={sel < 0 || filas[sel]?.estado !== "DISPONIBLE"} onClick={quitar}>
              <img src={icono("_16/x.png")} alt="" />Quitar
            </button>
          </div>
        </div>
      </div>
    </Ventana>
  );
}
