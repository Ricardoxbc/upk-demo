"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useContenedorVentanas } from "./ContenedorVentanas";
import { cx, icono } from "./util";

interface Props {
  titulo?: string;
  ancho: number;
  alto?: number;
  onCerrar?: () => void;
  children: ReactNode;
  /** Muestra el icono de Java en la barra de título (JDialog normal). */
  iconoJava?: boolean;
  /** Fondo del contenido (por defecto el gris de los paneles). */
  fondo?: string;
  className?: string;
  /** Cerrar con Escape */
  escape?: boolean;
}

let capaZ = 1000;

/**
 * JDialog modal con el marco de ventana de Windows 10 (barra blanca, botón X).
 * Se puede arrastrar desde la barra de título. Bloquea la interacción con lo de atrás.
 */
export default function Ventana({ titulo = "", ancho, alto, onCerrar, children, iconoJava = true, fondo = "#f2f2f2", className, escape = true }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [z] = useState(() => ++capaZ);
  const arrastre = useRef<{ dx: number; dy: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const contenedor = useContenedorVentanas();

  useEffect(() => {
    const el = caja.current;
    const h = el?.offsetHeight ?? alto ?? 300;
    const anchoZona = contenedor?.clientWidth ?? window.innerWidth;
    const altoZona = contenedor?.clientHeight ?? window.innerHeight;
    setPos({ x: Math.max(0, (anchoZona - ancho) / 2), y: Math.max(0, (altoZona - h) / 2) });
    // Foco al primer campo, como al abrir un JDialog
    const primero = el?.querySelector<HTMLElement>("[data-foco], input:not([disabled]):not([type=checkbox]):not([type=radio]), button.primario");
    primero?.focus({ preventScroll: true });
  }, [ancho, alto, contenedor]);

  useEffect(() => {
    if (!escape || !onCerrar) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && z === capaZ) onCerrar(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [escape, onCerrar, z]);

  function inicioArrastre(e: React.PointerEvent) {
    if (!pos) return;
    arrastre.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function mover(e: React.PointerEvent) {
    if (!arrastre.current) return;
    setPos({ x: e.clientX - arrastre.current.dx, y: Math.max(0, e.clientY - arrastre.current.dy) });
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div data-capa-ventana className={contenedor ? "absolute inset-0" : "fixed inset-0"} style={{ zIndex: z }} onMouseDown={(e) => e.stopPropagation()}>
      <div
        ref={caja}
        className={cx("absolute flex flex-col border border-[#8a8a8a] shadow-[0_8px_24px_rgba(0,0,0,.28)]", className)}
        style={{ width: ancho, height: alto, left: pos?.x ?? -9999, top: pos?.y ?? -9999, background: fondo }}
      >
        <div
          className="flex h-[31px] flex-none items-center bg-white select-none"
          onPointerDown={inicioArrastre}
          onPointerMove={mover}
          onPointerUp={() => (arrastre.current = null)}
        >
          {iconoJava && <img src={icono("icon.png")} alt="" className="ml-2 h-4 w-4" draggable={false} />}
          <span className="ml-2 flex-1 truncate">{titulo}</span>
          {onCerrar && (
            <button
              type="button"
              aria-label="Cerrar"
              className="grid h-[31px] w-[46px] place-items-center hover:bg-[#e81123] hover:text-white"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onCerrar}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1"><path d="M0 0L10 10M10 0L0 10" /></svg>
            </button>
          )}
        </div>
        <div className="relative min-h-0 flex-1">{children}</div>
      </div>
    </div>,
    contenedor ?? document.body,
  );
}
