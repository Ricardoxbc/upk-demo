import { conEspacio, ErrorUsuario } from "@/lib/api";
import { generarFacturaPdf, type FormatoFactura } from "@/lib/factura-pdf";
import type { Config, ItemFactura } from "@/lib/tipos";

type Ctx = { params: Promise<{ id: string }> };

/** Factura en PDF (?formato=bs|dolar|a4). */
export async function GET(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  const f = new URL(req.url).searchParams.get("formato");
  const formato: FormatoFactura = f === "dolar" || f === "a4" ? f : "bs";
  return conEspacio(async ({ q }) => {
    const [cfg] = await q<Config>(`SELECT * FROM config WHERE id=1`);
    const [v] = await q<Record<string, unknown> & { items: ItemFactura[] }>(
      `SELECT v.*, c.tipo, c.identificacion, (c.nombre||' '||c.apellido) AS cliente, c.direccion,
              (e.nombre||' '||e.apellido) AS vendedor
       FROM venta v JOIN cliente c ON c.id=v.cliente_id JOIN empleado e ON e.id=v.empleado_id WHERE v.id=$1`, [id]);
    if (!v) throw new ErrorUsuario("La venta no existe", 404);
    const bytes = await generarFacturaPdf(cfg, {
      numero: Number(v.numero), fecha: String(new Date(v.fecha as string).toISOString()),
      cliente: { nombre: String(v.cliente), tipo: String(v.tipo), identificacion: String(v.identificacion), direccion: String(v.direccion) },
      vendedor: String(v.vendedor), items: v.items,
      subtotal: Number(v.subtotal), iva: Number(v.iva), descuento: Number(v.descuento), total: Number(v.total),
      subtotalDolar: Number(v.subtotal_dolar), ivaDolar: Number(v.iva_dolar), descuentoDolar: Number(v.descuento_dolar),
      totalDolar: Number(v.total_dolar),
    }, formato);
    return new Response(Buffer.from(bytes), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="factura-${v.numero}.pdf"` },
    });
  });
}
