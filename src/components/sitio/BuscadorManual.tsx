"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Entrada del índice de búsqueda: un tema, un subtema (h3) o una pregunta frecuente. */
interface Entrada {
  id: string;
  titulo: string;
  ruta: string; // "Facturación › Guardar una factura"
  icono: string;
  claves: string; // sinónimos (data-claves)
  texto: string;
  tipo: "tema" | "subtema" | "pregunta";
}

interface Resultado {
  e: Entrada;
  puntos: number;
  fragmento: string;
}

const SUGERENCIAS = ["Anular una venta", "Actualizar el dólar", "Vender a crédito", "Registrar un IMEI", "Olvidé mi contraseña"];
const VACIAS = new Set(["de", "la", "el", "los", "las", "un", "una", "y", "o", "en", "a", "al", "del", "como", "que", "con", "por", "para", "mi", "se", "lo", "es"]);

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** Lee las secciones del manual ya renderizadas y arma el índice. */
function construirIndice(): Entrada[] {
  const entradas: Entrada[] = [];
  document.querySelectorAll<HTMLElement>(".topic").forEach((tema) => {
    const h2 = tema.querySelector("h2");
    const tituloTema = h2?.textContent?.trim() ?? "";
    const icono = h2?.querySelector("img")?.getAttribute("src") ?? "";
    const intro = tema.querySelector(".intro")?.textContent ?? "";
    entradas.push({
      id: tema.id, titulo: tituloTema, ruta: tituloTema, icono, claves: tema.dataset.claves ?? "",
      texto: intro, tipo: "tema",
    });
    tema.querySelectorAll<HTMLElement>("h3[id]").forEach((h3) => {
      // Texto del subtema: todo lo que sigue al h3 hasta el próximo h3
      let texto = "";
      for (let n = h3.nextElementSibling; n && n.tagName !== "H3"; n = n.nextElementSibling) {
        if (!n.classList.contains("faq")) texto += " " + (n.textContent ?? "");
      }
      entradas.push({
        id: h3.id, titulo: h3.textContent?.trim() ?? "", ruta: `${tituloTema} › ${h3.textContent?.trim()}`, icono,
        claves: h3.dataset.claves ?? "", texto, tipo: "subtema",
      });
    });
    tema.querySelectorAll<HTMLDetailsElement>("details.faq[id]").forEach((d) => {
      const pregunta = d.querySelector("summary")?.textContent?.trim() ?? "";
      entradas.push({
        id: d.id, titulo: pregunta, ruta: `Preguntas frecuentes`, icono, claves: d.dataset.claves ?? "",
        texto: d.querySelector("p")?.textContent ?? "", tipo: "pregunta",
      });
    });
  });
  return entradas;
}

function fragmentoDe(texto: string, palabras: string[]) {
  const limpio = texto.replace(/\s+/g, " ").trim();
  const n = normalizar(limpio);
  let i = -1;
  for (const p of palabras) {
    i = n.indexOf(p);
    if (i >= 0) break;
  }
  if (i < 0) return limpio.slice(0, 120) + (limpio.length > 120 ? "…" : "");
  const ini = Math.max(0, i - 50);
  return (ini > 0 ? "…" : "") + limpio.slice(ini, ini + 140) + (ini + 140 < limpio.length ? "…" : "");
}

const palabrasDe = (s: string) => s.split(/[^a-z0-9ñ]+/).filter(Boolean);

/** 2 = palabra exacta o plural; 1 = la palabra empieza igual ("venta" en "ventana"); 0 = nada. */
function coincidencia(palabras: string[], p: string) {
  let mejor = 0;
  for (const w of palabras) {
    if (w === p || w === p + "s" || w === p + "es" || p === w + "s") return 2;
    if (w.startsWith(p)) mejor = 1;
  }
  return mejor;
}

function buscar(indice: Entrada[], consulta: string): Resultado[] {
  const palabras = normalizar(consulta).split(" ").filter((p) => p.length > 1 && !VACIAS.has(p));
  if (!palabras.length) return [];
  const res: Resultado[] = [];
  for (const e of indice) {
    const titulo = palabrasDe(normalizar(e.titulo)), claves = palabrasDe(normalizar(e.claves)), texto = palabrasDe(normalizar(e.texto));
    let puntos = 0, todas = true;
    for (const p of palabras) {
      let pp = 0;
      const ct = coincidencia(titulo, p), cc = coincidencia(claves, p);
      pp += ct === 2 ? 14 : ct === 1 ? 4 : 0;
      pp += cc === 2 ? 10 : cc === 1 ? 4 : 0;
      const exactas = texto.filter((w) => w === p || w === p + "s" || w === p + "es").length;
      const parciales = texto.filter((w) => w.startsWith(p)).length - exactas;
      pp += Math.min(6, exactas * 2) + Math.min(1, parciales);
      if (ct < 2 && cc < 2 && !exactas) todas = false; // solo coincidencias parciales no cuentan como "presente"
      puntos += pp;
    }
    if (puntos < 4) continue;
    if (todas) puntos *= 2; // todas las palabras presentes: arriba
    if (e.tipo === "subtema") puntos *= 1.1;
    if (e.tipo === "pregunta" && /\?|¿/.test(consulta)) puntos *= 1.2;
    res.push({ e, puntos, fragmento: fragmentoDe(e.texto || e.titulo, palabras) });
  }
  return res.sort((a, b) => b.puntos - a.puntos).slice(0, 8);
}

/** Resalta las palabras buscadas dentro de un texto (sin tildes ni mayúsculas). */
function Resaltar({ texto, consulta }: { texto: string; consulta: string }) {
  const palabras = normalizar(consulta).split(" ").filter((p) => p.length > 1 && !VACIAS.has(p));
  if (!palabras.length) return <>{texto}</>;
  const n = normalizar(texto);
  const marcas = new Array(texto.length).fill(false);
  for (const p of palabras) {
    let i = n.indexOf(p);
    while (i >= 0) {
      const inicio = i === 0 || !/[a-z0-9ñ]/.test(n[i - 1]);
      if (inicio) for (let k = i; k < i + p.length; k++) marcas[k] = true;
      i = n.indexOf(p, i + p.length);
    }
  }
  const partes: { t: string; m: boolean }[] = [];
  for (let i = 0; i < texto.length; i++) {
    const ult = partes[partes.length - 1];
    if (ult && ult.m === marcas[i]) ult.t += texto[i];
    else partes.push({ t: texto[i], m: marcas[i] });
  }
  return <>{partes.map((p, i) => (p.m ? <mark key={i}>{p.t}</mark> : <span key={i}>{p.t}</span>))}</>;
}

/** Lleva a una sección del manual y la destaca (abre la pregunta si es una FAQ). */
export function irASeccion(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  // Abre el tema plegado que contiene la sección (y la pregunta, si es una FAQ)
  const tema = el.closest<HTMLDetailsElement>("details.topic");
  if (tema) tema.open = true;
  if (el instanceof HTMLDetailsElement) el.open = true;
  history.replaceState(null, "", `#${id}`);
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.remove("destello");
  void el.offsetWidth;
  el.classList.add("destello");
}

/** Buscador del manual: encuentra temas, subtemas y preguntas, y lleva directo a la sección. */
export default function BuscadorManual() {
  const [indice, setIndice] = useState<Entrada[]>([]);
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIndice(construirIndice());
    // Enlace directo a una sección (/manual#cxc-abono): abrir su tema plegado
    const destino = decodeURIComponent(location.hash.slice(1));
    if (destino) setTimeout(() => irASeccion(destino), 250); // tras la hidratación
    const tecla = (e: KeyboardEvent) => {
      const escribiendo = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
      if (e.key === "/" && !escribiendo) {
        e.preventDefault();
        campo.current?.focus();
        campo.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    window.addEventListener("keydown", tecla);
    window.addEventListener("mousedown", fuera);
    return () => { window.removeEventListener("keydown", tecla); window.removeEventListener("mousedown", fuera); };
  }, []);

  const resultados = useMemo(() => buscar(indice, consulta), [indice, consulta]);

  const elegir = useCallback((r: Resultado | undefined) => {
    if (!r) return;
    setAbierto(false);
    campo.current?.blur();
    irASeccion(r.e.id);
  }, []);

  function teclado(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setAbierto(true); setActivo((a) => Math.min(resultados.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActivo((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); elegir(resultados[activo]); }
    else if (e.key === "Escape") { setAbierto(false); campo.current?.blur(); }
  }

  const tipoTexto = { tema: "Tema", subtema: "Sección", pregunta: "Pregunta" } as const;

  return (
    <div className="buscador" ref={caja}>
      <div className="buscador-campo">
        <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="7" cy="7" r="5" /><path d="M11 11l3.5 3.5" />
        </svg>
        <input
          ref={campo}
          type="search"
          role="combobox"
          value={consulta}
          placeholder="¿Qué necesitas hacer? Ej.: anular una venta, cambiar el dólar, IMEI…"
          aria-label="Buscar en el manual"
          aria-expanded={abierto && !!consulta}
          aria-controls="buscador-resultados"
          autoComplete="off"
          onChange={(e) => { setConsulta(e.target.value); setActivo(0); setAbierto(true); }}
          onFocus={() => setAbierto(true)}
          onKeyDown={teclado}
        />
        <kbd>/</kbd>
      </div>

      {abierto && consulta.trim() && (
        <div className="buscador-resultados" id="buscador-resultados" role="listbox">
          {resultados.length ? (
            resultados.map((r, i) => (
              <button
                key={r.e.id}
                type="button"
                role="option"
                aria-selected={i === activo}
                className={i === activo ? "activo" : undefined}
                onMouseEnter={() => setActivo(i)}
                onClick={() => elegir(r)}
              >
                {r.e.icono && <img src={r.e.icono} alt="" />}
                <span className="r-cuerpo">
                  <span className="r-ruta">{tipoTexto[r.e.tipo]} · {r.e.ruta}</span>
                  <span className="r-titulo"><Resaltar texto={r.e.titulo} consulta={consulta} /></span>
                  {r.e.tipo !== "tema" && <span className="r-frag"><Resaltar texto={r.fragmento} consulta={consulta} /></span>}
                </span>
                <span className="r-ir">↵</span>
              </button>
            ))
          ) : (
            <div className="r-vacio">
              No encontramos «{consulta}». Prueba con otra palabra, por ejemplo «pago», «stock» o «crédito».
            </div>
          )}
          <div className="r-pie"><kbd>↑</kbd><kbd>↓</kbd> para moverte · <kbd>Enter</kbd> para abrir · <kbd>Esc</kbd> para cerrar</div>
        </div>
      )}

      <div className="sugerencias">
        <span>Búsquedas frecuentes:</span>
        {SUGERENCIAS.map((s) => (
          <button key={s} type="button" onClick={() => { setConsulta(s); setActivo(0); setAbierto(true); campo.current?.focus(); }}>{s}</button>
        ))}
      </div>
    </div>
  );
}
