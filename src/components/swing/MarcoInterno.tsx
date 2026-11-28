"use client";

import { useRef, useState, type ReactNode } from "react";
import { cx, icono } from "./util";

interface Props {
  titulo: string;
  iconoJava?: boolean;
  activo: boolean;
  zIndex: number;
  minimizado: boolean;
  /** Botones disponibles (JInternalFrame iconifiable/maximizable/closable) */
  minimizable?: boolean;
  maximizable?: boolean;
  onActivar: () => void;
  onMinimizar: () => void;
  onCerrar: () => void;
  children: ReactNode;
}

/** JInternalFrame dentro del JDesktopPane. Inicia maximizado, como en la app. */
export default function MarcoInterno({
  titulo, iconoJava = true, activo, zIndex, minimizado, minimizable = true, maximizable = true,
  onActivar, onMinimizar, onCerrar, children,
}: Props) {
  const [maximizado, setMaximizado] = useState(true);
  const [pos, setPos] = useState({ x: 24, y: 16 });
  const arrastre = useRef<{ dx: number; dy: number } | null>(null);

  const btn = "grid h-[22px] w-[24px] place-items-center hover:bg-[#e0e0e0]";

  return (
    <div
      className={cx("absolute flex flex-col overflow-hidden bg-[#f2f2f2]", !maximizado && "border border-[#9c9c9c] shadow-[0_4px_14px_rgba(0,0,0,.25)]")}
      style={{
        zIndex,
        display: minimizado ? "none" : undefined,
        ...(maximizado ? { inset: 0 } : { left: pos.x, top: pos.y, width: "min(1100px, calc(100% - 48px))", height: "min(720px, calc(100% - 32px))" }),
      }}
      onMouseDownCapture={onActivar}
    >
      <div
        className={cx("flex h-[24px] flex-none items-center border-b border-[#d9d9d9] select-none", activo ? "bg-white" : "bg-[#f7f7f7] text-[#555]")}
        onPointerDown={(e) => {
          if (maximizado) return;
          arrastre.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => arrastre.current && setPos({ x: e.clientX - arrastre.current.dx, y: Math.max(0, e.clientY - arrastre.current.dy) })}
        onPointerUp={() => (arrastre.current = null)}
        onDoubleClick={() => maximizable && setMaximizado((m) => !m)}
      >
        {iconoJava ? <img src={icono("icon.png")} alt="" className="mr-1 ml-[6px] h-4 w-4" /> : <span className="w-[8px]" />}
        <span className="flex-1 truncate">{titulo}</span>
        <div className="flex" onPointerDown={(e) => e.stopPropagation()}>
          {minimizable && (
            <button type="button" className={btn} title="Minimizar" onClick={onMinimizar}>
              <svg width="10" height="10" viewBox="0 0 10 10" stroke="#333"><path d="M1 5.5H9" /></svg>
            </button>
          )}
          {maximizable && (
            <button type="button" className={btn} title={maximizado ? "Restaurar" : "Maximizar"} onClick={() => setMaximizado((m) => !m)}>
              {maximizado ? (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#333"><rect x="0.5" y="2.5" width="7" height="7" /><path d="M2.5 2.5V0.5H9.5V7.5H7.5" /></svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#333"><rect x="0.5" y="0.5" width="9" height="9" /></svg>
              )}
            </button>
          )}
          <button type="button" className={cx(btn, "mr-[2px] hover:bg-[#e81123] hover:[&_path]:stroke-white")} title="Cerrar" onClick={onCerrar}>
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="#333"><path d="M1 1L9 9M9 1L1 9" /></svg>
          </button>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  );
}
