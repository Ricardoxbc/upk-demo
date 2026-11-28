"use client";

import { useRef, useState } from "react";
import { ProveedorMensajes, useMensajes } from "./swing/Mensajes";
import { api, icono } from "./swing/util";

interface Props {
  codigo: string;
  nombreEspacio: string | null;
  disponible: boolean;
  errorConexion: boolean;
  ayuda: { cedula: string; clave: string } | null;
}

export default function Inicio(props: Props) {
  return (
    <ProveedorMensajes>
      <PantallaInicio {...props} />
    </ProveedorMensajes>
  );
}

/** Réplica de sesion/Inicio.java (ventana sin decoración de 750x420). */
function PantallaInicio({ codigo, nombreEspacio, disponible, errorConexion, ayuda }: Props) {
  const { mensaje } = useMensajes();
  const [cedula, setCedula] = useState("");
  const [clave, setClave] = useState("");
  const [info, setInfo] = useState(
    errorConexion ? "Sin conexión con el servidor" : disponible ? "Ingresar al sistema" : "Sistema (desconectado)",
  );
  const [cargando, setCargando] = useState(false);
  const [olvido, setOlvido] = useState(false);
  const [mayus, setMayus] = useState(false);
  const refClave = useRef<HTMLInputElement>(null);

  async function ingresar() {
    if (cargando) return;
    if (!cedula.trim()) return;
    if (!clave) { refClave.current?.focus(); return; }
    setCargando(true);
    setInfo("Ingresando. Espere unos momentos...");
    try {
      await api("/api/sesion", { method: "POST", json: { cedula, clave, espacio: codigo } });
      // Navegación completa: la sesión cambia, así que no se reutiliza estado de cliente previo
      window.location.replace("/app");
    } catch (e) {
      setInfo(e instanceof Error ? e.message : "Error de conexion con el servidor");
      setOlvido(true);
      setClave("");
      refClave.current?.focus();
      setCargando(false);
    }
  }

  function teclaMayus(e: React.KeyboardEvent) {
    setMayus(e.getModifierState?.("CapsLock") ?? false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div
        className="relative h-[420px] w-[750px] flex-none overflow-hidden rounded-[14px] bg-white bg-center shadow-[0_10px_40px_rgba(0,0,0,.35)]"
        // Se amplía el fondo para recortar el sombreado oscuro que trae la imagen en los bordes
        style={{ backgroundImage: `url(${icono("fondoLogin.jpg")})`, backgroundSize: "110% auto" }}
      >
        <h1 className="absolute top-[20px] left-0 w-full text-center text-[40px] leading-[52px] font-bold tracking-[0.5px] text-[#2a8ae0]">
          ADMINISTRATIVO
        </h1>
        {nombreEspacio && (
          <div className="absolute top-[74px] left-0 w-full text-center text-[13px] text-[#555]">Espacio: {nombreEspacio}</div>
        )}

        <form
          onSubmit={(e) => { e.preventDefault(); ingresar(); }}
          autoComplete="off"
        >
          <label htmlFor="cedula" className="absolute top-[176px] right-[460px] text-[14px]">Cedula</label>
          <input
            id="cedula"
            className="sw-campo absolute top-[172px] left-[332px] h-[28px] w-[166px] text-[15px] font-bold"
            value={cedula}
            autoFocus
            inputMode="numeric"
            disabled={cargando || !disponible}
            onChange={(e) => setCedula(e.target.value.replace(/[^0-9]/g, "").slice(0, 12))}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); refClave.current?.focus(); } }}
          />
          {ayuda && (
            <div className="absolute top-[202px] left-[332px] w-[166px] text-[11px] text-[#5b6b7c]">
              Cédula de prueba: <b>{ayuda.cedula}</b>
            </div>
          )}

          <label htmlFor="clave" className="absolute top-[236px] right-[460px] text-[14px]">Contraseña</label>
          <input
            id="clave"
            ref={refClave}
            type="password"
            className="sw-campo absolute top-[232px] left-[332px] h-[28px] w-[166px] text-[15px] font-bold"
            value={clave}
            disabled={cargando || !disponible}
            onChange={(e) => setClave(e.target.value.slice(0, 60))}
            onKeyDown={teclaMayus}
            onKeyUp={teclaMayus}
          />
          {mayus && (
            <img src={icono("_24/warning.png")} alt="Mayúsculas activadas" title="Mayúsculas activadas"
              className="absolute top-[234px] left-[504px]" />
          )}
          {ayuda && (
            <div className="absolute top-[262px] left-[332px] w-[166px] text-[11px] text-[#5b6b7c]">
              Contraseña de prueba: <b>{ayuda.clave}</b>
            </div>
          )}

          <div className="absolute top-[292px] left-0 w-full text-center text-[14px]">{info}</div>

          {olvido && (
            <button
              type="button"
              className="absolute top-[332px] left-0 w-full text-center text-[14px] font-bold hover:underline"
              onClick={() =>
                mensaje("No has asignado preguntas de seguridad. Comunicate con el administrador del sistema",
                  { titulo: "Recuperar contraseña", tipo: "advertencia" })}
            >
              ¿ Olvidaste tu contraseña ?
            </button>
          )}

          <button
            type="button"
            title="Salir"
            className="absolute bottom-[20px] left-[32px] disabled:opacity-60"
            onClick={() => { setCedula(""); setClave(""); setOlvido(false); setInfo("Ingresar al sistema"); }}
          >
            <img src={icono("_48/salida azul.png")} alt="Salir" draggable={false} />
          </button>
          <button
            type="submit"
            title="Ingresar"
            disabled={cargando || !disponible}
            className="absolute right-[20px] bottom-[20px] disabled:opacity-40 disabled:grayscale"
          >
            <img src={icono("_48/ingresar azul.png")} alt="Ingresar" draggable={false} />
          </button>
        </form>

        {cargando && (
          <div className="absolute bottom-0 left-0 h-[6px] w-full overflow-hidden bg-black/25">
            <div className="h-full w-1/3 animate-[progreso_1.2s_ease-in-out_infinite] rounded-full bg-[#11aaff]" />
          </div>
        )}
      </div>
    </main>
  );
}
