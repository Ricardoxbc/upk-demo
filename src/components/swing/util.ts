/** Ruta pública de un icono de la app original: icono("_24/add.png") */
export function icono(ruta: string) {
  return "/img/" + ruta.split("/").map(encodeURIComponent).join("/");
}

export class ErrorApi extends Error {
  constructor(mensaje: string, public estado: number) {
    super(mensaje);
  }
}

/** fetch JSON contra las rutas /api. Lanza ErrorApi con el mensaje del servidor. */
export async function api<T = Record<string, unknown>>(url: string, opciones: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...resto } = opciones;
  const res = await fetch(url, {
    ...resto,
    headers: json !== undefined ? { "Content-Type": "application/json", ...(resto.headers ?? {}) } : resto.headers,
    body: json !== undefined ? JSON.stringify(json) : resto.body,
    cache: "no-store",
  });
  let datos: unknown = null;
  try {
    datos = await res.json();
  } catch {
    /* respuesta sin JSON */
  }
  if (!res.ok) {
    const msg = (datos as { error?: string } | null)?.error ?? "Error de conexion con el servidor";
    if (res.status === 401 && typeof window !== "undefined") {
      window.location.href = "/demo";
    }
    throw new ErrorApi(msg, res.status);
  }
  return datos as T;
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Convierte texto de un campo a número (acepta coma decimal). NaN si no es válido. */
export function aNumero(v: string) {
  if (v.trim() === "") return 0;
  const x = Number(v.replace(",", "."));
  return Number.isFinite(x) ? x : NaN;
}
