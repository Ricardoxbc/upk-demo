import { conEspacio } from "@/lib/api";
import { condicionFechas } from "@/lib/ventas";

/** Pagos realizados: por número de venta (?venta=) o todos los del rango de fechas. */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  return conEspacio(async ({ q }) => {
    const params: unknown[] = [];
    const conds: string[] = [];
    const venta = Number(u.get("venta") || 0);
    if (venta) {
      params.push(venta);
      conds.push(`v.numero = $1`);
    } else {
      conds.push(...condicionFechas(u.get("desde"), u.get("hasta"), params));
    }
    const pagos = await q(
      `SELECT p.*, v.numero AS venta, v.total, v.total_dolar, v.tasa
       FROM pago p JOIN venta v ON v.pago_id = p.id
       ${conds.length ? "WHERE " + conds.join(" AND ") : ""}
       ORDER BY v.numero LIMIT 1000`, params);
    return { pagos };
  });
}
