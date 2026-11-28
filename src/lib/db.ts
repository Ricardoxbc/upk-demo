/**
 * Acceso a la base de datos.
 * - Producción (Vercel): Neon Postgres vía WebSocket (Pool de @neondatabase/serverless).
 * - Desarrollo sin Neon: DATABASE_URL=pglite:./.pglite usa Postgres embebido (PGlite).
 *
 * Cada espacio vive en su propio esquema Postgres; las consultas de un espacio se
 * ejecutan dentro de una transacción con `SET LOCAL search_path`.
 */

export type Fila = Record<string, unknown>;
export type Consulta = <T = Fila>(texto: string, params?: unknown[]) => Promise<T[]>;

interface Motor {
  transaccion<R>(fn: (q: Consulta) => Promise<R>): Promise<R>;
  consulta: Consulta;
}

let motor: Promise<Motor> | null = null;

async function crearMotor(): Promise<Motor> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable de entorno DATABASE_URL");

  if (url.startsWith("pglite:")) {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = url.slice("pglite:".length) || undefined;
    const g = globalThis as unknown as { __pglite?: InstanceType<typeof PGlite> };
    const db = g.__pglite ?? (g.__pglite = new PGlite(dir));
    // PGlite es de una sola conexión: serializamos las transacciones.
    let cola: Promise<unknown> = Promise.resolve();
    return {
      consulta: async (texto, params) => (await db.query(texto, params as unknown[])).rows as never,
      transaccion: (fn) => {
        const r = cola.then(() =>
          db.transaction(async (tx) =>
            fn(async (texto, params) => (await tx.query(texto, params as unknown[])).rows as never),
          ),
        );
        cola = r.catch(() => undefined);
        return r;
      },
    };
  }

  const { Pool } = await import("@neondatabase/serverless");
  const pool = new Pool({ connectionString: url, max: 3 });
  return {
    consulta: async (texto, params) => (await pool.query(texto, params as unknown[])).rows as never,
    transaccion: async (fn) => {
      const cliente = await pool.connect();
      try {
        await cliente.query("BEGIN");
        const r = await fn(async (texto, params) => (await cliente.query(texto, params as unknown[])).rows as never);
        await cliente.query("COMMIT");
        return r;
      } catch (e) {
        await cliente.query("ROLLBACK").catch(() => undefined);
        throw e;
      } finally {
        cliente.release();
      }
    },
  };
}

function obtenerMotor() {
  if (!motor) motor = crearMotor().catch((e) => { motor = null; throw e; });
  return motor;
}

/** Consulta sobre el esquema `public` (tabla de espacios). */
export async function consultaGlobal<T = Fila>(texto: string, params?: unknown[]) {
  return (await obtenerMotor()).consulta<T>(texto, params);
}

const ESQUEMA_VALIDO = /^esp_[a-z0-9_]{1,40}$/;

export function nombreEsquema(codigo: string) {
  const esquema = `esp_${codigo.toLowerCase()}`;
  if (!ESQUEMA_VALIDO.test(esquema)) throw new Error(`Código de espacio inválido: ${codigo}`);
  return esquema;
}

/** Ejecuta `fn` dentro de una transacción con el search_path apuntando al esquema del espacio. */
export async function enEspacio<R>(esquema: string, fn: (q: Consulta) => Promise<R>): Promise<R> {
  if (!ESQUEMA_VALIDO.test(esquema)) throw new Error("Esquema inválido");
  const m = await obtenerMotor();
  return m.transaccion(async (q) => {
    await q(`SET LOCAL search_path TO "${esquema}", public`);
    return fn(q);
  });
}

/** Transacción sin esquema fijo (scripts de administración). */
export async function transaccion<R>(fn: (q: Consulta) => Promise<R>): Promise<R> {
  return (await obtenerMotor()).transaccion(fn);
}
