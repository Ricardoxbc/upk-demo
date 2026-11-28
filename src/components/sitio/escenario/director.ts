/**
 * Director de las escenas: mueve un cursor y dispara eventos reales (clics, escritura, teclas) sobre los
 * componentes de la demo que se están ejecutando dentro del escenario, y controla la cámara.
 * Las coordenadas se calculan en el sistema del lienzo (1280×800 sin transformar), así no les afectan
 * la escala ni la perspectiva aplicadas encima.
 */

export const ANCHO_LIENZO = 1280;
export const ALTO_LIENZO = 800;

export interface Camara {
  /** Punto del lienzo que queda en el centro (por defecto el centro del lienzo). */
  x: number;
  y: number;
  zoom: number;
  /** Inclinación en grados. */
  rx: number;
  ry: number;
}

export const CAMARA_PLANA: Camara = { x: ANCHO_LIENZO / 2, y: ALTO_LIENZO / 2, zoom: 1, rx: 0, ry: 0 };

export class Detenido extends Error {
  constructor() {
    super("detenido");
  }
}

export interface Controles {
  /** Se lee en cada paso: si se detuvo la escena, el guion termina. */
  activo: () => boolean;
  pausado: () => boolean;
  /** Mientras es true, todo ocurre sin esperas (para saltar a un capítulo). */
  rapido: () => boolean;
  ponerCamara: (c: Camara, rapido: boolean) => void;
  ponerCursor: (x: number, y: number, visible: boolean, rapido: boolean) => void;
  clicVisual: (x: number, y: number) => void;
  capitulo: (n: number) => void;
}

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Posición de un elemento dentro del lienzo, sumando offsets y restando el scroll de sus contenedores. */
export function posicionEnLienzo(el: HTMLElement, lienzo: HTMLElement) {
  let x = 0, y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== lienzo) {
    x += n.offsetLeft;
    y += n.offsetTop;
    const padre = n.offsetParent as HTMLElement | null;
    for (let a: HTMLElement | null = n.parentElement; a && a !== padre && a !== lienzo; a = a.parentElement) {
      x -= a.scrollLeft;
      y -= a.scrollTop;
    }
    if (padre && padre !== lienzo) {
      x -= padre.scrollLeft;
      y -= padre.scrollTop;
    }
    n = padre;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export function crearDirector(lienzo: HTMLElement, c: Controles) {
  let camara: Camara = { ...CAMARA_PLANA };
  let cursor = { x: ANCHO_LIENZO * 0.62, y: ALTO_LIENZO * 0.7 };
  /** Desfase por defecto del encuadre (la portada lo usa para que el foco quede a la derecha del texto). */
  const desfase = { x: 0, y: 0 };

  function vivo() {
    if (!c.activo()) throw new Detenido();
  }

  async function esperar(ms: number) {
    vivo();
    if (c.rapido()) return;
    const fin = Date.now() + ms;
    while (Date.now() < fin || c.pausado()) {
      vivo();
      if (c.pausado()) {
        await dormir(120);
        continue;
      }
      await dormir(Math.min(80, Math.max(0, fin - Date.now())));
    }
    vivo();
  }

  /** Busca un elemento (selector y texto opcional), esperando a que aparezca. */
  async function buscar(selector: string, texto?: string | RegExp, raiz: ParentNode = lienzo): Promise<HTMLElement> {
    const limite = Date.now() + 6000;
    for (;;) {
      vivo();
      const lista = Array.from(raiz.querySelectorAll<HTMLElement>(selector));
      const el = texto === undefined ? lista[0] : lista.find((e) => {
        const t = (e.textContent ?? "").replace(/\s+/g, " ").trim();
        return typeof texto === "string" ? t === texto || t.startsWith(texto) : texto.test(t);
      });
      if (el) return el;
      if (Date.now() > limite) throw new Error(`Escena: no se encontró ${selector} ${texto ?? ""}`);
      await dormir(c.rapido() ? 30 : 80);
    }
  }

  /** Diálogo abierto más reciente (Ventana dentro del escenario). */
  async function dialogo(): Promise<HTMLElement> {
    const limite = Date.now() + 6000;
    for (;;) {
      vivo();
      const capas = Array.from(lienzo.querySelectorAll<HTMLElement>("[data-capa-ventana]"));
      if (capas.length) return capas[capas.length - 1];
      if (Date.now() > limite) throw new Error("Escena: no apareció el diálogo");
      await dormir(60);
    }
  }

  function centro(el: HTMLElement, dx = 0.5, dy = 0.55) {
    const p = posicionEnLienzo(el, lienzo);
    return { x: p.x + p.w * dx, y: p.y + p.h * dy };
  }

  async function mover(el: HTMLElement, dx?: number, dy?: number) {
    vivo();
    cursor = centro(el, dx, dy);
    c.ponerCursor(cursor.x, cursor.y, true, c.rapido());
    await esperar(620);
  }

  function disparar(el: HTMLElement, tipo: string, extra: MouseEventInit = {}) {
    const Ctor = tipo.startsWith("pointer") && typeof PointerEvent !== "undefined" ? PointerEvent : MouseEvent;
    el.dispatchEvent(new Ctor(tipo, { bubbles: true, cancelable: true, view: window, button: 0, ...extra }));
  }

  async function clic(el: HTMLElement, opciones: { dx?: number; dy?: number; doble?: boolean } = {}) {
    await mover(el, opciones.dx, opciones.dy);
    if (!c.rapido()) c.clicVisual(cursor.x, cursor.y);
    disparar(el, "pointerdown");
    disparar(el, "mousedown");
    disparar(el, "pointerup");
    disparar(el, "mouseup");
    disparar(el, "click", { detail: 1 });
    if (opciones.doble) {
      disparar(el, "mousedown");
      disparar(el, "mouseup");
      disparar(el, "click", { detail: 2 });
      disparar(el, "dblclick", { detail: 2 });
    }
    await esperar(260);
  }

  /** Escribe en un input letra a letra, usando el setter nativo para que React reciba onChange. */
  async function escribir(el: HTMLInputElement, texto: string, opciones: { reemplazar?: boolean; velocidad?: number } = {}) {
    await mover(el, 0.25);
    if (!c.rapido()) c.clicVisual(cursor.x, cursor.y);
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    let base = opciones.reemplazar === false ? el.value : "";
    if (opciones.reemplazar !== false) {
      setter.call(el, "");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    for (const ch of texto) {
      base += ch;
      setter.call(el, base);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await esperar(opciones.velocidad ?? 85);
    }
    await esperar(200);
  }

  async function tecla(el: HTMLElement, key: string) {
    vivo();
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true, cancelable: true }));
    await esperar(300);
  }

  /**
   * Mueve la cámara: hacia un elemento (con zoom) o a una vista general.
   * ox/oy: desplaza el encuadre en px de pantalla (p. ej. para dejar sitio al texto de la portada).
   */
  async function camaraA(destino: Partial<Camara> & { el?: HTMLElement; ox?: number; oy?: number }, duracion = 1100) {
    vivo();
    const { el, ox = desfase.x, oy = desfase.y, ...resto } = destino;
    const siguiente = { ...camara, ...resto };
    if (el) {
      const p = centro(el, 0.5, 0.5);
      siguiente.x = p.x - ox / siguiente.zoom;
      siguiente.y = p.y - oy / siguiente.zoom;
    }
    camara = siguiente;
    c.ponerCamara(camara, c.rapido());
    await esperar(duracion);
  }

  async function vistaGeneral(extra: Partial<Camara> = {}, duracion = 1100) {
    await camaraA({ ...CAMARA_PLANA, ...extra }, duracion);
  }

  function ocultarCursor() {
    c.ponerCursor(cursor.x, cursor.y, false, true);
  }

  return {
    esperar, buscar, dialogo, mover, clic, escribir, tecla, camaraA, vistaGeneral, ocultarCursor,
    encuadre: (x: number, y = 0) => { desfase.x = x; desfase.y = y; },
    capitulo: (n: number) => c.capitulo(n),
    lienzo,
  };
}

export type Director = ReturnType<typeof crearDirector>;
