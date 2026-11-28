"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Principal from "@/components/Principal";
import { ProveedorApi } from "@/components/swing/ApiContexto";
import { ContenedorVentanas } from "@/components/swing/ContenedorVentanas";
import { crearApiSimulada } from "../simulacion/apiSimulada";
import { ESCENAS, type NombreEscena } from "./escenas";
import { ALTO_LIENZO, ANCHO_LIENZO, CAMARA_PLANA, crearDirector, Detenido, type Camara, type Director } from "./director";

export type Guion = (d: Director) => Promise<void>;

interface Props {
  escena: NombreEscena;
  /** portada: ocupa todo el fondo (cover) y sin controles de capítulos; seccion: reproductor 16:10. */
  variante: "portada" | "seccion";
  etiqueta: string;
}

const EASE = "cubic-bezier(.65,0,.35,1)";

/**
 * Escenario de la presentación: ejecuta la demo real (con datos simulados en el navegador)
 * y un guion que la maneja con un cursor, mientras una cámara 3D se mueve y hace zoom.
 */
export default function Escenario({ escena, variante, etiqueta }: Props) {
  const { guion, capitulos } = ESCENAS[escena];
  const marco = useRef<HTMLDivElement>(null);
  const escalaRef = useRef<HTMLDivElement>(null);
  const giroRef = useRef<HTMLDivElement>(null);
  const camaraRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const [lienzo, setLienzo] = useState<HTMLDivElement | null>(null);

  const [ronda, setRonda] = useState(0);
  const [libre, setLibre] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [capitulo, setCapitulo] = useState(0);
  const [visible, setVisible] = useState(false);
  const [movimientoReducido, setMovimientoReducido] = useState(false);
  const [iniciadoManual, setIniciadoManual] = useState(false);

  const estado = useRef({ token: { activo: false }, pausado: false, objetivo: 0, rapido: false });

  // API simulada nueva en cada ronda: la escena siempre parte de los mismos datos.
  // Se crea en un efecto (usa la fecha actual) para que no corra durante el prerenderizado.
  const [sim, setSim] = useState<{ cliente: ReturnType<typeof crearApiSimulada>; ronda: number } | null>(null);
  useEffect(() => { setSim({ cliente: crearApiSimulada(), ronda }); }, [ronda]);

  /* ---------- Escala del lienzo (1280×800) al tamaño disponible ---------- */
  useEffect(() => {
    const el = marco.current;
    if (!el) return;
    const ajustar = () => {
      const w = el.clientWidth, h = el.clientHeight;
      const s = variante === "portada" ? Math.max(w / ANCHO_LIENZO, h / ALTO_LIENZO) : w / ANCHO_LIENZO;
      if (escalaRef.current) {
        escalaRef.current.style.transform = `translate(${(w - ANCHO_LIENZO * s) / 2}px, ${(h - ALTO_LIENZO * s) / 2}px) scale(${s})`;
      }
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(el);
    return () => ro.disconnect();
  }, [variante]);

  /* ---------- Cámara y cursor (estilos directos, sin re-render de la app) ---------- */
  const ponerCamara = useCallback((c: Camara, rapido: boolean) => {
    const z = c.zoom;
    // Con zoom > 1 no dejar ver fuera del lienzo
    const x = z > 1 ? Math.min(ANCHO_LIENZO - ANCHO_LIENZO / 2 / z, Math.max(ANCHO_LIENZO / 2 / z, c.x)) : c.x;
    const y = z > 1 ? Math.min(ALTO_LIENZO - ALTO_LIENZO / 2 / z, Math.max(ALTO_LIENZO / 2 / z, c.y)) : c.y;
    const t = rapido ? "none" : `transform 1.1s ${EASE}`;
    if (camaraRef.current) {
      camaraRef.current.style.transition = t;
      camaraRef.current.style.transform = `translate(${ANCHO_LIENZO / 2 - x * z}px, ${ALTO_LIENZO / 2 - y * z}px) scale(${z})`;
    }
    if (giroRef.current) {
      giroRef.current.style.transition = t;
      giroRef.current.style.transform = `perspective(1800px) rotateX(${c.rx}deg) rotateY(${c.ry}deg)`;
    }
  }, []);

  const ponerCursor = useCallback((x: number, y: number, mostrar: boolean, rapido: boolean) => {
    const el = cursorRef.current;
    if (!el) return;
    el.style.transition = rapido ? "none" : `transform .6s ${EASE}, opacity .3s`;
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.style.opacity = mostrar ? "1" : "0";
  }, []);

  const clicVisual = useCallback((x: number, y: number) => {
    const capa = camaraRef.current;
    if (!capa) return;
    const r = document.createElement("span");
    r.className = "esc-onda";
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    capa.appendChild(r);
    setTimeout(() => r.remove(), 650);
  }, []);

  /* ---------- Bucle del guion ---------- */
  const detener = useCallback(() => {
    estado.current.token.activo = false;
  }, []);

  const correr = useCallback(async (desde: number) => {
    if (!lienzo) return;
    detener();
    const token = { activo: true };
    const e = estado.current;
    e.token = token;
    e.objetivo = desde;
    e.rapido = desde > 0;
    setCapitulo(desde);
    while (token.activo) {
      setRonda((r) => r + 1); // datos y pantalla nuevos
      ponerCamara({ ...CAMARA_PLANA }, true);
      const d = crearDirector(lienzo, {
        activo: () => token.activo,
        pausado: () => e.pausado,
        rapido: () => e.rapido,
        ponerCamara, ponerCursor, clicVisual,
        capitulo: (n) => {
          if (n >= e.objetivo) e.rapido = false;
          setCapitulo(n);
        },
      });
      try {
        await new Promise((r) => setTimeout(r, 60));
        await d.buscar("nav button"); // la ventana principal ya cargó
        await guion(d);
        await d.esperar(1600);
      } catch (err) {
        if (err instanceof Detenido) return;
        console.warn(err);
        await new Promise((r) => setTimeout(r, 1500));
      }
      e.objetivo = 0;
      e.rapido = false;
    }
  }, [lienzo, guion, detener, ponerCamara, ponerCursor, clicVisual]);

  // Movimiento reducido: no se reproduce solo
  useEffect(() => {
    setMovimientoReducido(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Solo corre mientras está a la vista
  useEffect(() => {
    const el = marco.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => setVisible(en.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!lienzo || libre) return;
    if (visible && (!movimientoReducido || iniciadoManual)) {
      correr(estado.current.objetivo);
      return () => detener();
    }
  }, [visible, lienzo, libre, movimientoReducido, iniciadoManual, correr, detener]);

  useEffect(() => () => detener(), [detener]);

  function alternarPausa() {
    estado.current.pausado = !estado.current.pausado;
    setPausado(estado.current.pausado);
  }

  function irACapitulo(n: number) {
    estado.current.pausado = false;
    setPausado(false);
    setLibre(false);
    estado.current.objetivo = n;
    if (visible) correr(n);
  }

  function probar() {
    detener();
    setLibre(true);
    setPausado(false);
    estado.current.pausado = false;
    ponerCamara({ ...CAMARA_PLANA }, false);
    if (cursorRef.current) cursorRef.current.style.opacity = "0";
  }

  function volverAlRecorrido() {
    setLibre(false);
    estado.current.objetivo = 0;
  }

  // La app no se re-renderiza por los cambios de capítulo/pausa: solo cambia con la ronda
  const app = useMemo(() => sim && sim.ronda === ronda && (
    <ProveedorApi cliente={sim.cliente}>
      <ContenedorVentanas.Provider value={lienzo}>
        {lienzo && <Principal key={ronda} incrustada conCxc />}
      </ContenedorVentanas.Provider>
    </ProveedorApi>
  ), [sim, lienzo, ronda]);

  return (
    <div className={`esc esc-${variante}${libre ? " esc-libre" : ""}`} aria-label={etiqueta}>
      <div className="esc-marco" ref={marco}>
        <div className="esc-escala" ref={escalaRef}>
          <div className="esc-giro" ref={giroRef}>
            <div className="esc-camara" ref={camaraRef}>
              <div className="esc-lienzo" ref={setLienzo} inert={!libre}>
                {app}
              </div>
              <div className="esc-cursor" ref={cursorRef} aria-hidden="true">
                <svg viewBox="0 0 20 20" width="26" height="26"><path d="M3 2 L3 16 L7 12.5 L9.6 18 L12 17 L9.5 11.6 L15 11.4 Z" fill="#fff" stroke="#111" strokeWidth="1.3" strokeLinejoin="round" /></svg>
              </div>
            </div>
          </div>
        </div>
        {movimientoReducido && !iniciadoManual && !libre && (
          <button type="button" className="esc-reproducir" onClick={() => setIniciadoManual(true)}>▶ Ver recorrido</button>
        )}
      </div>

      <div className="esc-controles">
        {!libre ? (
          <>
            <button type="button" className="esc-btn" onClick={alternarPausa} aria-label={pausado ? "Reanudar" : "Pausar"}>
              {pausado ? "▶" : "❚❚"}
            </button>
            {variante === "seccion" && (
              <div className="esc-capitulos">
                {capitulos.map((t, i) => (
                  // Deshabilitados por ahora (saltar de capítulo no funciona bien): solo marcan el paso actual
                  <button key={t} type="button" disabled className={i === capitulo ? "on" : undefined} onClick={() => irACapitulo(i)}>
                    <b>{i + 1}</b>{t}
                  </button>
                ))}
              </div>
            )}
            <button type="button" className="esc-btn esc-probar" onClick={probar}>Pruébalo tú</button>
          </>
        ) : (
          <>
            <span className="esc-aviso">Modo libre: usa la pantalla con el ratón. Los datos son de ejemplo.</span>
            <button type="button" className="esc-btn esc-probar" onClick={volverAlRecorrido}>Ver recorrido</button>
          </>
        )}
      </div>
    </div>
  );
}
