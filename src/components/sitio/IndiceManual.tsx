"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { irASeccion } from "./BuscadorManual";

export interface ItemIndice {
  id: string;
  icono: string;
  titulo: string;
  grupo: string;
}

/** Índice lateral del manual: marca el tema visible y, en móviles, se abre como desplegable. */
export default function IndiceManual({ items }: { items: ItemIndice[] }) {
  const [actual, setActual] = useState("");
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => { if (e.isIntersecting) setActual(e.target.id); }),
      { rootMargin: "-20% 0px -70% 0px" },
    );
    document.querySelectorAll(".topic").forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <button type="button" className="indice-btn" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        ☰ Índice del manual
      </button>
      <nav className={`toc${abierto ? " open" : ""}`} aria-label="Índice del manual">
        <button type="button" className="toc-cerrar" onClick={() => setAbierto(false)}>✕ Cerrar índice</button>
        <Link className="toc-volver" href="/">← Volver a UPK</Link>
        {items.map((it, i) => {
          const cabecera = i === 0 || items[i - 1].grupo !== it.grupo ? <div className="g">{it.grupo}</div> : null;
          return (
            <div key={it.id}>
              {cabecera}
              <a
                href={`#${it.id}`}
                className={actual === it.id ? "on" : undefined}
                onClick={(e) => { e.preventDefault(); setAbierto(false); irASeccion(it.id); }}
              >
                <img src={it.icono} alt="" />{it.titulo}
              </a>
            </div>
          );
        })}
      </nav>
    </>
  );
}
