"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Ctx, NO_DISPONIBLE, type DatosApp } from "./ContextoApp";
import Articulos from "./modulos/Articulos";
import Configuracion from "./modulos/Configuracion";
import Facturacion, { type ControlFacturacion } from "./modulos/Facturacion";
import Ventas from "./modulos/Ventas";
import CuentasPorCobrar from "./modulos/CuentasPorCobrar";
import MarcoInterno from "./swing/MarcoInterno";
import { ProveedorMensajes, useMensajes } from "./swing/Mensajes";
import { cx, icono } from "./swing/util";
import { useApi } from "./swing/ApiContexto";

type Modulo = "facturacion" | "ventas" | "articulos" | "cxc";

/** Opciones para ejecutar la ventana dentro de un escenario de la presentación. */
export interface OpcionesIncrustada {
  /** Ocupa el contenedor en vez de toda la pantalla y no navega fuera al "salir". */
  incrustada?: boolean;
  /** Habilita Cuentas por cobrar (pantalla recreada solo para la presentación). */
  conCxc?: boolean;
}

interface ItemMenu {
  texto: string;
  icono?: string;
  atajo?: string;
  separadorAntes?: boolean;
  accion?: () => void;
  habilitado?: boolean;
}

export default function Principal(props: OpcionesIncrustada = {}) {
  return (
    <ProveedorMensajes>
      <VentanaPrincipal {...props} />
    </ProveedorMensajes>
  );
}

const TITULOS: Record<Modulo, string> = { facturacion: "Facturacion", ventas: "Ventas", articulos: "Articulos", cxc: "Cuentas por cobrar" };

function VentanaPrincipal({ incrustada = false, conCxc = false }: OpcionesIncrustada) {
  const api = useApi();
  const { mensaje, confirmar } = useMensajes();
  const [datos, setDatos] = useState<DatosApp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [menuAbierto, setMenuAbierto] = useState<number | null>(null);
  const [abiertos, setAbiertos] = useState<{ id: Modulo; minimizado: boolean }[]>([]);
  const [orden, setOrden] = useState<Modulo[]>([]);
  const [configAbierta, setConfigAbierta] = useState(false);
  const factura = useRef<ControlFacturacion | null>(null);

  const recargar = useCallback(async () => {
    try {
      setDatos(await api<DatosApp>("/api/config"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de conexion con el servidor");
    }
  }, []);

  useEffect(() => { recargar(); }, [recargar]);

  useEffect(() => {
    if (menuAbierto === null) return;
    const cerrar = () => setMenuAbierto(null);
    window.addEventListener("mousedown", cerrar);
    return () => window.removeEventListener("mousedown", cerrar);
  }, [menuAbierto]);

  function abrir(id: Modulo) {
    setAbiertos((a) => (a.some((x) => x.id === id) ? a.map((x) => (x.id === id ? { ...x, minimizado: false } : x)) : [...a, { id, minimizado: false }]));
    setOrden((o) => [...o.filter((x) => x !== id), id]);
  }
  function cerrarModulo(id: Modulo) {
    setAbiertos((a) => a.filter((x) => x.id !== id));
    setOrden((o) => o.filter((x) => x !== id));
  }
  function minimizar(id: Modulo) {
    setAbiertos((a) => a.map((x) => (x.id === id ? { ...x, minimizado: true } : x)));
    setOrden((o) => [id, ...o.filter((x) => x !== id)]);
  }
  const activo = [...orden].reverse().find((id) => abiertos.some((x) => x.id === id && !x.minimizado));
  const facturacionAbierta = abiertos.some((x) => x.id === "facturacion");

  async function salir(preguntar: boolean) {
    if (incrustada) return;
    if (preguntar && !(await confirmar("¿Desea salir del sistema?", "Salir"))) return;
    await api("/api/sesion", { method: "DELETE" }).catch(() => undefined);
    // Navegación completa: descarta el estado de cliente conservado (login en "cargando", módulos del usuario anterior)
    window.location.replace("/demo");
  }

  const menus: { icono: string; titulo: string; items: ItemMenu[] }[] = [
    {
      icono: "_48/registradora color.png", titulo: "facturacion", items: [
        { texto: "Nueva factura", icono: "_24/add.png", atajo: "Ctrl+N", accion: () => { abrir("facturacion"); factura.current?.nueva(); } },
        { texto: "Alternar precio alternativo", atajo: "F1", separadorAntes: true, habilitado: false },
        { texto: "Facturar", atajo: "F12", habilitado: facturacionAbierta, accion: () => { abrir("facturacion"); factura.current?.facturar(); } },
        { texto: "Cierre", icono: "_24/abaco.png", separadorAntes: true, habilitado: false },
        { texto: "Visor de precios", icono: "_24/search file.png", habilitado: false },
        { texto: "Remover cliente", icono: "_24/person remove.png", separadorAntes: true, habilitado: facturacionAbierta, accion: () => factura.current?.removerCliente() },
        { texto: "Cancelar factura", icono: "_24/trash.png", atajo: "Ctrl+W", habilitado: facturacionAbierta, accion: () => factura.current?.cancelar() },
      ],
    },
    { icono: "_48/persona color.png", titulo: "clientes", items: [{ texto: "Clientes", icono: "_24/people.png", habilitado: false }] },
    { icono: "_48/persona 2 color.png", titulo: "usuarios", items: [{ texto: "Usuarios", icono: "_24/user cog.png", habilitado: false }] },
    {
      icono: "_48/sales color.png", titulo: "ventas", items: [
        { texto: "Ventas", icono: "_24/search sale.png", accion: () => abrir("ventas") },
        { texto: "Bancos", icono: "_24/bank.png", habilitado: false },
      ],
    },
    {
      icono: "_48/caja color.png", titulo: "inventario", items: [
        { texto: "Inventario", icono: "_24/products.png", accion: () => abrir("articulos") },
        { texto: "Reporte de inventario", icono: "_24/report products.png", habilitado: false },
      ],
    },
    { icono: "_48/provider color.png", titulo: "proveedores", items: [{ texto: "Proveedores", icono: "_24/search provider.png", habilitado: false }] },
    {
      icono: "_48/config color.png", titulo: "configuracion", items: [
        { texto: "Reconectar con la base de datos", icono: "_24/enlace.png", habilitado: false },
        { texto: "Configuración del sistema", icono: "_24/system config.png", accion: () => setConfigAbierta(true), habilitado: datos?.sesion.rol === "administrador" },
        { texto: "Registro de eventos", icono: "_24/events.png", habilitado: false },
        { texto: "Informacion del propietario", icono: "_24/enlace.png", habilitado: false },
        { texto: "Respaldo de datos", icono: "_24/save.png", habilitado: false },
        { texto: "Modificar datos de usuario", icono: "_24/user shield.png", habilitado: false },
      ],
    },
    {
      icono: "_48/cajas color.png", titulo: "Despacho y Sucursales", items: [
        { texto: "Sucursales", icono: "_24/branch.png", habilitado: false },
        { texto: "Cuentas por cobrar", icono: "_24/debt.png", habilitado: conCxc, accion: () => abrir("cxc") },
      ],
    },
    { icono: "_48/factura color.png", titulo: "Cuentas por pagar", items: [{ texto: " Cuentas por pagar", icono: "_24/bill.png", habilitado: false }] },
    {
      icono: "_48/salida derecha color.png", titulo: "salir", items: [
        { texto: "Cambiar de usuario", icono: "_24/user change.png", accion: () => salir(false) },
        { texto: "Salir del sistema", icono: "_24/salida azul derecha (Custom).png", accion: () => salir(true) },
      ],
    },
  ];

  function infoDemo() {
    if (!datos) return;
    mensaje(
      <div className="leading-[18px]">
        <b>Demo de UPK</b> — espacio <b>{datos.espacio.nombre}</b>.<br />
        Límites: {datos.espacio.maxProductos} productos, {datos.espacio.maxVentas} ventas y {datos.espacio.maxClientes} clientes.<br />
        Módulos activos: Facturación, Ventas, Inventario y Configuración.
      </div>,
      { titulo: "Notificaciones" },
    );
  }

  if (!datos) {
    return (
      <div className={cx("flex items-center justify-center bg-[#f5f5f5] text-[14px]", incrustada ? "h-full w-full" : "h-screen")}>
        {error ? (
          <div className="flex flex-col items-center gap-3">
            <span>{error}</span>
            <button className="sw-boton" onClick={recargar}>Reintentar</button>
          </div>
        ) : "Iniciando. Por favor espere..."}
      </div>
    );
  }

  return (
    <Ctx.Provider value={{ ...datos, recargar, version, notificarCambio: () => setVersion((v) => v + 1) }}>
      <div className={cx("flex flex-col overflow-hidden bg-white", incrustada ? "h-full w-full" : "h-screen min-h-[600px] min-w-[1000px]")}>
        {/* Barra de menús con iconos (JMenuBar) */}
        <nav className="relative flex h-[55px] flex-none items-stretch bg-white pl-2">
          {menus.map((m, i) => (
            <div key={m.titulo} className="relative">
              <button
                type="button"
                title={m.titulo}
                className={cx("grid h-[55px] w-[78px] place-items-center", menuAbierto === i ? "bg-[#cbcbcb]" : "hover:bg-[#e6e6e6]")}
                onMouseDown={(e) => { e.stopPropagation(); setMenuAbierto(menuAbierto === i ? null : i); }}
                onMouseEnter={() => menuAbierto !== null && setMenuAbierto(i)}
              >
                <img src={icono(m.icono)} alt={m.titulo} className="h-[48px] w-[48px]" draggable={false} />
              </button>
              {menuAbierto === i && (
                <div className="sw-menu top-[55px] left-0" onMouseDown={(e) => e.stopPropagation()}>
                  {m.items.map((it) => {
                    const hab = it.habilitado ?? true;
                    return (
                      <div key={it.texto}>
                        {it.separadorAntes && <hr className="sw-separador my-[3px]" />}
                        <div
                          className={cx("sw-menu-item", !hab && "deshabilitado")}
                          title={hab ? undefined : NO_DISPONIBLE}
                          onClick={() => { if (!hab) return; setMenuAbierto(null); it.accion?.(); }}
                        >
                          <span className="icono">{it.icono && <img src={icono(it.icono)} alt="" />}</span>
                          <span>{it.texto}</span>
                          {it.atajo && <span className="atajo">{it.atajo}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="h-px flex-none bg-[#e3e3e3]" />

        {/* Escritorio (JDesktopPane) */}
        <main
          className="relative min-h-0 flex-1 bg-[#f5f5f5] bg-cover bg-center"
          style={{ backgroundImage: `url(${icono("fondo1.jpg")})` }}
        >
          {abiertos.map((m) => (
            <MarcoInterno
              key={m.id}
              titulo={TITULOS[m.id]}
              iconoJava={m.id !== "facturacion"}
              minimizable={m.id !== "articulos"}
              maximizable={m.id !== "articulos"}
              activo={activo === m.id}
              zIndex={10 + orden.indexOf(m.id)}
              minimizado={m.minimizado}
              onActivar={() => setOrden((o) => (o[o.length - 1] === m.id ? o : [...o.filter((x) => x !== m.id), m.id]))}
              onMinimizar={() => minimizar(m.id)}
              onCerrar={() => cerrarModulo(m.id)}
            >
              {m.id === "facturacion" && <Facturacion control={factura} />}
              {m.id === "ventas" && <Ventas />}
              {m.id === "articulos" && <Articulos />}
              {m.id === "cxc" && <CuentasPorCobrar />}
            </MarcoInterno>
          ))}
          {/* Marcos minimizados (iconificados) */}
          <div className="absolute bottom-1 left-1 z-[5] flex gap-1">
            {abiertos.filter((m) => m.minimizado).map((m) => (
              <button
                key={m.id}
                className="flex h-[26px] w-[160px] items-center gap-1 border border-[#9c9c9c] bg-white px-2 text-left shadow-sm hover:bg-[#f0f0f0]"
                onClick={() => abrir(m.id)}
              >
                <img src={icono("icon.png")} alt="" className="h-4 w-4" />
                <span className="truncate">{TITULOS[m.id]}</span>
              </button>
            ))}
          </div>
        </main>

        {/* Barra inferior */}
        <footer className="flex h-[20px] flex-none items-center bg-[#f2f2f2] pl-[2px] text-[13px]">
          <span>Cuenta:</span>
          <span className="ml-1">{datos.sesion.cedula} {datos.sesion.nombre}  -  {datos.sesion.rol}</span>
          <span className="ml-auto mr-2 text-[11px] text-[#777]">{datos.espacio.nombre}</span>
          <button type="button" title="Notificaciones" className="mr-1" onClick={infoDemo}>
            <img src={icono("_20/no-notification.png")} alt="" className="h-[18px] w-[18px]" />
          </button>
        </footer>
      </div>

      {configAbierta && <Configuracion onCerrar={() => setConfigAbierta(false)} />}
    </Ctx.Provider>
  );
}
