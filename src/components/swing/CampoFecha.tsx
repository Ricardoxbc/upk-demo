"use client";

import { useRef } from "react";
import { fechaCorta } from "@/lib/formato";

/** JDateChooser: muestra "27 nov. 2026" con botón de calendario. Valor en formato YYYY-MM-DD. */
export default function CampoFecha({ valor, onCambio, className }: { valor: string; onCambio: (v: string) => void; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={`relative flex items-center gap-[3px] ${className ?? ""}`}>
      <div className="sw-campo flex flex-1 items-center !px-[6px]" onClick={() => ref.current?.showPicker?.()}>
        {valor ? fechaCorta(valor) : ""}
      </div>
      <button
        type="button"
        className="sw-boton !h-[22px] !w-[20px] !px-0"
        title="Seleccionar fecha"
        onClick={() => ref.current?.showPicker?.()}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#c0392b"><rect x="1" y="2" width="10" height="9" rx="1" /><path d="M1 5h10M4 1v2M8 1v2" /></svg>
      </button>
      <input
        ref={ref}
        type="date"
        tabIndex={-1}
        className="pointer-events-none absolute bottom-0 left-0 h-0 w-0 opacity-0"
        value={valor}
        onChange={(e) => e.target.value && onCambio(e.target.value)}
      />
    </div>
  );
}
