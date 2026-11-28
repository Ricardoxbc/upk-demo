"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cx } from "./util";

export interface Columna<T> {
  titulo: string;
  /** ancho en px o % (las columnas sin ancho reparten el resto) */
  ancho?: number | string;
  valor: (fila: T, i: number) => ReactNode;
  alinear?: "left" | "center" | "right";
  titulo_alinear?: "left" | "center" | "right";
}

interface Props<T> {
  columnas: Columna<T>[];
  filas: T[];
  seleccion?: number;
  onSeleccion?: (i: number) => void;
  onDoble?: (i: number) => void;
  onContexto?: (i: number, e: React.MouseEvent) => void;
  estiloFila?: (fila: T, i: number) => CSSProperties | undefined;
  className?: string;
  style?: CSSProperties;
  centrada?: boolean;
  altoFila?: number;
  /** Mostrar encabezado centrado como en algunas tablas de la app */
  claveFila?: (fila: T, i: number) => string | number;
  onTecla?: (e: React.KeyboardEvent) => void;
}

/** JTable con líneas de rejilla, filas alternas y selección azul. */
export default function Tabla<T>({
  columnas, filas, seleccion = -1, onSeleccion, onDoble, onContexto, estiloFila, className, style, centrada,
  altoFila, claveFila, onTecla,
}: Props<T>) {
  const marco = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (seleccion < 0 || !marco.current) return;
    const fila = marco.current.querySelectorAll("tbody tr")[seleccion] as HTMLElement | undefined;
    fila?.scrollIntoView({ block: "nearest" });
  }, [seleccion]);

  function tecla(e: React.KeyboardEvent) {
    onTecla?.(e);
    if (e.defaultPrevented || !onSeleccion || !filas.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); onSeleccion(Math.min(filas.length - 1, seleccion + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); onSeleccion(Math.max(0, seleccion - 1)); }
    if (e.key === "Enter" && seleccion >= 0 && onDoble) { e.preventDefault(); onDoble(seleccion); }
  }

  return (
    <div ref={marco} className={cx("sw-tabla-marco outline-none", className)} style={style} tabIndex={0} onKeyDown={tecla}>
      <table className={cx("sw-tabla", centrada && "centrada")}>
        <colgroup>
          {columnas.map((c, i) => <col key={i} style={{ width: c.ancho }} />)}
        </colgroup>
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th key={i} style={{ textAlign: c.titulo_alinear ?? (centrada ? "center" : "left") }}>{c.titulo}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr
              key={claveFila ? claveFila(f, i) : i}
              className={i === seleccion ? "sel" : undefined}
              onMouseDown={() => onSeleccion?.(i)}
              onDoubleClick={() => onDoble?.(i)}
              onContextMenu={onContexto ? (e) => { e.preventDefault(); onSeleccion?.(i); onContexto(i, e); } : undefined}
            >
              {columnas.map((c, j) => (
                <td
                  key={j}
                  style={{ textAlign: c.alinear, height: altoFila, ...(i === seleccion ? {} : estiloFila?.(f, i)) }}
                >
                  {c.valor(f, i)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
