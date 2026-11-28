import { conEspacio, cuerpo, ErrorUsuario, n, s, verificarLimite } from "@/lib/api";
import { pagoAcumulado, precioProducto, totalesFactura } from "@/lib/calculo";
import { redondear } from "@/lib/formato";
import { SELECT_PRODUCTO } from "@/lib/productos";
import type { ItemFactura, Pago, Producto, Transferencia } from "@/lib/tipos";
import { condicionFechas, FILTROS_PAGO } from "@/lib/ventas";

/** Ventas realizadas con los filtros de la pantalla de Ventas. */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  return conEspacio(async ({ q, sesion }) => {
    if (u.get("ultima") === "1") {
      const [v] = await q(`SELECT id, numero FROM venta WHERE empleado_id=$1 ORDER BY id DESC LIMIT 1`, [sesion.empleadoId]);
      return { venta: v ?? null };
    }
    const params: unknown[] = [];
    const conds = condicionFechas(u.get("desde"), u.get("hasta"), params);
    const numero = Number(u.get("numero") || 0);
    if (numero) { params.push(numero); conds.push(`v.numero = $${params.length}`); }
    const cliente = s(u.get("cliente"), 30);
    if (cliente) { params.push(`%${cliente}%`); conds.push(`(c.identificacion ILIKE $${params.length} OR (c.nombre||' '||c.apellido) ILIKE $${params.length})`); }
    const vendedor = Number(u.get("vendedor") || 0);
    if (vendedor) { params.push(vendedor); conds.push(`v.empleado_id = $${params.length}`); }
    const filtro = FILTROS_PAGO[u.get("pago") ?? ""];
    if (filtro) conds.push(filtro);

    const ventas = await q(
      `SELECT v.id, v.numero, v.empleado_id, (e.nombre || ' ' || e.apellido) AS vendedor,
              (c.tipo || '-' || c.identificacion) AS cliente, (c.nombre || ' ' || c.apellido) AS cliente_nombre,
              c.direccion AS cliente_direccion, v.items, v.subtotal, v.iva, v.descuento, v.total, v.subtotal_dolar,
              v.iva_dolar, v.descuento_dolar, v.total_dolar, v.tasa, v.ganancia, v.ganancia_dolar, v.fecha,
              p.excepcion
       FROM venta v JOIN cliente c ON c.id = v.cliente_id JOIN empleado e ON e.id = v.empleado_id
       JOIN pago p ON p.id = v.pago_id
       ${conds.length ? "WHERE " + conds.join(" AND ") : ""}
       ORDER BY v.id LIMIT 1000`, params);
    return { ventas };
  });
}

interface CuerpoFacturar {
  clienteId?: number | null;
  items?: { productoId: number; cantidad: number }[];
  pago?: Partial<Pago>;
}

/** Facturar: valida stock y pago, registra pago + venta y descuenta inventario. */
export async function POST(req: Request) {
  return conEspacio(async ({ q, sesion, espacio }) => {
    await verificarLimite(q, "venta", espacio.max_ventas, "ventas");
    const b = await cuerpo<CuerpoFacturar>(req);
    const entrada = Array.isArray(b.items) ? b.items.slice(0, 100) : [];
    if (!entrada.length) throw new ErrorUsuario("La factura no tiene productos");

    const [cfg] = await q<{ dolar: number; iva: number }>(`SELECT dolar, iva FROM config WHERE id=1`);
    const tasa = cfg.dolar;

    // Cliente: el indicado o el genérico
    let clienteId = Number(b.clienteId || 0);
    if (!clienteId) {
      const [gen] = await q<{ id: number }>(`SELECT id FROM cliente ORDER BY id LIMIT 1`);
      if (!gen) throw new ErrorUsuario("Debes registrar un cliente");
      clienteId = gen.id;
    } else {
      const [c] = await q(`SELECT id FROM cliente WHERE id=$1`, [clienteId]);
      if (!c) throw new ErrorUsuario("El cliente no existe");
    }

    // Agrupar cantidades por producto y recalcular precios desde la BD
    const cantidades = new Map<number, number>();
    for (const it of entrada) {
      const cant = n(it.cantidad);
      if (!(cant > 0)) throw new ErrorUsuario("Cantidad inválida");
      cantidades.set(Number(it.productoId), (cantidades.get(Number(it.productoId)) ?? 0) + cant);
    }
    const items: ItemFactura[] = [];
    for (const [productoId, cantidad] of cantidades) {
      const [p] = await q<Producto>(`${SELECT_PRODUCTO} WHERE p.id = $1 FOR UPDATE OF p`, [productoId]);
      if (!p) throw new ErrorUsuario("Un producto de la factura ya no existe");
      if (!p.es_decimal && !Number.isInteger(cantidad)) throw new ErrorUsuario(`[${p.codigo}] solo admite cantidades enteras`);
      if (p.stock < cantidad) throw new ErrorUsuario(`Stock insuficiente para [${p.codigo}] ${p.descripcion}. Disponible: ${p.stock}`);
      const precio = precioProducto(p, tasa);
      const item: ItemFactura = {
        productoId: p.id, codigo: p.codigo, descripcion: p.descripcion, precio: precio.bs, precioDolar: precio.dolar,
        costoDolar: p.precio_compra_dolar, cantidad, tieneIva: p.tiene_iva, esDecimal: p.es_decimal,
        comisionDolar: redondear(p.comision * cantidad),
      };
      if (p.es_serializado) {
        const seriales = await q<{ id: number; imei1: string }>(
          `SELECT id, imei1 FROM producto_serial WHERE producto_id=$1 AND estado='DISPONIBLE' ORDER BY id LIMIT $2 FOR UPDATE`,
          [p.id, cantidad]);
        if (seriales.length < cantidad) throw new ErrorUsuario(`No hay seriales disponibles suficientes para [${p.codigo}]`);
        item.seriales = seriales.map((x) => x.imei1);
      }
      items.push(item);
    }
    const t = totalesFactura(items, cfg.iva);

    // Pago
    const pe = b.pago ?? {};
    const transferencias: Transferencia[] = (Array.isArray(pe.transferencias) ? pe.transferencias : []).slice(0, 10)
      .map((x) => ({ bancoId: Number(x.bancoId), banco: s(x.banco, 60), monto: n(x.monto), referencia: s(x.referencia, 60) }))
      .filter((x) => x.monto !== 0);
    const pago: Pago = {
      efectivo: n(pe.efectivo), biopago: n(pe.biopago), dolar: n(pe.dolar), zelle: n(pe.zelle),
      referencia_zelle: s(pe.referencia_zelle, 50), info_zelle: s(pe.info_zelle, 120), usdt: n(pe.usdt),
      cambio_bs: n(pe.cambio_bs), punto: n(pe.punto), punto_id: pe.punto_id ? Number(pe.punto_id) : null,
      punto_nombre: s(pe.punto_nombre, 60), punto_lote: s(pe.punto_lote, 60), punto_referencia: s(pe.punto_referencia, 60),
      transferencia: redondear(transferencias.reduce((a, x) => a + x.monto, 0)), transferencias,
      excepcion: Boolean(pe.excepcion),
    };
    const montos = [pago.efectivo, pago.biopago, pago.dolar, pago.zelle, pago.usdt, pago.cambio_bs, pago.punto, ...transferencias.map((x) => x.monto)];
    if (montos.some((m) => m < 0 || m > 1e12)) throw new ErrorUsuario("Monto de pago inválido");
    if (!pago.excepcion && pagoAcumulado(pago, tasa) < t.total) throw new ErrorUsuario("El pago no cubre el total de la factura");

    const [{ id: pagoId }] = await q<{ id: number }>(
      `INSERT INTO pago (efectivo, biopago, dolar, zelle, referencia_zelle, info_zelle, usdt, cambio_bs, punto, punto_id,
         punto_nombre, punto_lote, punto_referencia, transferencia, transferencias, excepcion)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [pago.efectivo, pago.biopago, pago.dolar, pago.zelle, pago.referencia_zelle, pago.info_zelle, pago.usdt,
        pago.cambio_bs, pago.punto, pago.punto_id, pago.punto_nombre, pago.punto_lote, pago.punto_referencia,
        pago.transferencia, JSON.stringify(pago.transferencias), pago.excepcion]);

    const [venta] = await q<{ id: number; numero: number }>(
      `INSERT INTO venta (cliente_id, empleado_id, items, subtotal, iva, descuento, total, subtotal_dolar, iva_dolar,
         descuento_dolar, total_dolar, tasa, ganancia, ganancia_dolar, pago_id)
       VALUES ($1,$2,$3,$4,$5,0,$6,$7,$8,0,$9,$10,$11,$12,$13) RETURNING id, numero`,
      [clienteId, sesion.empleadoId, JSON.stringify(items), t.subtotal, t.iva, t.total,
        t.subtotalDolar, t.ivaDolar, t.totalDolar, tasa, redondear(t.gananciaDolar * tasa), t.gananciaDolar, pagoId]);

    for (const it of items) {
      await q(`UPDATE producto SET stock = stock - $2 WHERE id = $1`, [it.productoId, it.cantidad]);
      if (it.seriales?.length) {
        await q(`UPDATE producto_serial SET estado='VENDIDO', venta_id=$2 WHERE producto_id=$1 AND imei1 = ANY($3)`,
          [it.productoId, venta.id, it.seriales]);
      }
    }
    return { venta };
  });
}
