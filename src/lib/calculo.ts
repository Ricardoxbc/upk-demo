import { redondear, redondearArriba } from "./formato";
import type { ItemFactura, Pago, Producto } from "./tipos";

/** Precio de venta (Bs. y $) de un producto a la tasa del día. */
export function precioProducto(p: Pick<Producto, "precio" | "precio_dolar" | "precio_por_dolar">, tasa: number) {
  if (p.precio_por_dolar) return { bs: redondear(p.precio_dolar * tasa), dolar: p.precio_dolar };
  return { bs: p.precio, dolar: tasa > 0 ? redondear(p.precio / tasa, 4) : 0 };
}

export function itemDesdeProducto(p: Producto, tasa: number, cantidad: number): ItemFactura {
  const precio = precioProducto(p, tasa);
  return {
    productoId: p.id,
    codigo: p.codigo,
    descripcion: p.descripcion,
    precio: precio.bs,
    precioDolar: precio.dolar,
    costoDolar: p.precio_compra_dolar,
    cantidad,
    tieneIva: p.tiene_iva,
    esDecimal: p.es_decimal,
  };
}

export function totalesFactura(items: ItemFactura[], iva: number) {
  let subtotal = 0, ivaBs = 0, subtotalDolar = 0, ivaDolar = 0, ganancia = 0;
  for (const it of items) {
    const bs = it.precio * it.cantidad;
    const usd = it.precioDolar * it.cantidad;
    subtotal += bs;
    subtotalDolar += usd;
    if (it.tieneIva) {
      ivaBs += bs * iva;
      ivaDolar += usd * iva;
    }
    ganancia += (it.precioDolar - it.costoDolar) * it.cantidad;
  }
  return {
    subtotal: redondear(subtotal),
    iva: redondear(ivaBs),
    descuento: 0,
    total: redondear(subtotal + ivaBs),
    subtotalDolar: redondear(subtotalDolar),
    ivaDolar: redondear(ivaDolar),
    descuentoDolar: 0,
    totalDolar: redondear(subtotalDolar + ivaDolar),
    gananciaDolar: redondear(ganancia),
  };
}

/** Dinero acumulado en Bs. según DialogoPago.comprobarPagoAcumulado (sin pesos, crédito ni saldo). */
export function pagoAcumulado(p: Pago, tasa: number) {
  let bs = 0;
  bs += p.efectivo;
  bs += p.biopago;
  bs -= p.cambio_bs;
  bs += redondearArriba(p.usdt * tasa);
  bs += redondearArriba(p.dolar * tasa);
  bs += p.zelle * tasa;
  bs += p.transferencias.reduce((a, t) => a + t.monto, 0);
  bs += p.punto;
  return redondearArriba(bs);
}

/** Etiqueta del filtro de pago en la tabla de ventas ("--" para ventas normales). */
export function filtroPago(p: Pick<Pago, "excepcion">) {
  return p.excepcion ? "Excepción" : "--";
}
