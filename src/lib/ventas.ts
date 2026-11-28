import { ZONA } from "./formato";

/** Rango [desde, hasta] en fechas locales de la tienda → condición SQL sobre v.fecha */
export function condicionFechas(desde: string | null, hasta: string | null, params: unknown[], col = "v.fecha") {
  const conds: string[] = [];
  const valida = (f: string | null) => (f && /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : null);
  const d = valida(desde), h = valida(hasta);
  if (d) {
    params.push(d);
    conds.push(`(${col} AT TIME ZONE '${ZONA}')::date >= $${params.length}::date`);
  }
  if (h) {
    params.push(h);
    conds.push(`(${col} AT TIME ZONE '${ZONA}')::date <= $${params.length}::date`);
  }
  return conds;
}

/** Filtros del combo "Pagos" de la pantalla de ventas. */
export const FILTROS_PAGO: Record<string, string> = {
  Efectivo: "p.efectivo <> 0",
  Biopago: "p.biopago <> 0",
  "Dólares": "p.dolar <> 0",
  Zelle: "p.zelle <> 0",
  USDT: "p.usdt <> 0",
  "Punto de venta": "p.punto <> 0",
  Transferencia: "p.transferencia <> 0",
  "Excepción de pago": "p.excepcion",
};
