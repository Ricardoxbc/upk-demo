import { PDFDocument, PDFFont, rgb, StandardFonts } from "pdf-lib";
import { fechaFactura, monto } from "./formato";
import type { Config, ItemFactura } from "./tipos";

export interface DatosFactura {
  numero: number;
  fecha: string;
  cliente: { nombre: string; tipo: string; identificacion: string; direccion: string };
  vendedor: string;
  items: ItemFactura[];
  subtotal: number; iva: number; descuento: number; total: number;
  subtotalDolar: number; ivaDolar: number; descuentoDolar: number; totalDolar: number;
}

export type FormatoFactura = "bs" | "dolar" | "a4";

/** Texto seguro para las fuentes estándar (WinAnsi). */
function t(v: string) {
  return v.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

/**
 * Factura equivalente a FacturaSimple.jasper (Bs. / $.) y a la factura A4 (tabla).
 * Página de 595 pt de ancho como el reporte original; el alto se ajusta al contenido.
 */
export async function generarFacturaPdf(cfg: Config, d: DatosFactura, formato: FormatoFactura) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Factura ${d.numero}`);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const enDolares = formato === "dolar";
  const mon = (bs: number, usd: number) => (enDolares ? `${monto(usd)} $.` : `${monto(bs)} Bs.`);

  if (formato === "a4") return facturaA4(pdf, cfg, d, normal, negrita);

  const lineas: { texto: string; fuente: PDFFont; tam: number; antes?: number }[] = [];
  const add = (texto: string, fuente = normal, tam = 8, antes = 0) => lineas.push({ texto: t(texto), fuente, tam, antes });
  add(cfg.nombre_empresa.toUpperCase(), negrita, 12);
  add(`Rif: ${cfg.rif}`, normal, 10, 2);
  add(`No Factura: ${d.numero}`, normal, 8, 12);
  add(`Cliente: ${d.cliente.nombre}`);
  add(`C.I: ${d.cliente.tipo}-${d.cliente.identificacion}`);
  add(`Dir: ${d.cliente.direccion}`);
  add(`Fecha: ${fechaFactura(d.fecha)}`);
  add(`Vendedor: ${d.vendedor}`);
  add("Detalles de la factura:", negrita, 8, 12);
  for (const it of d.items) {
    add(`-- ${it.descripcion} --`);
    const pu = enDolares ? it.precioDolar : it.precio;
    add(`${it.cantidad} x ${monto(pu)} = ${monto(pu * it.cantidad)} ${enDolares ? "$." : "Bs."}`);
    if (it.seriales?.length) add(`IMEI: ${it.seriales.join(", ")}`);
  }
  add(`Items: ${d.items.reduce((a, i) => a + i.cantidad, 0)}`, negrita, 8, 24);
  add(`Subtotal: ${mon(d.subtotal, d.subtotalDolar)}`, normal, 8, 12);
  add(`Iva: ${mon(d.iva, d.ivaDolar)}`);
  add(`Descuento: ${mon(d.descuento, d.descuentoDolar)}`);
  add(`Total: ${mon(d.total, d.totalDolar)}`);
  if (cfg.info) add(cfg.info, normal, 8, 12);
  add("NOTA DE ENTREGA", normal, 8, 12);

  const alto = Math.max(842, 30 + lineas.reduce((a, l) => a + l.tam * 1.35 + (l.antes ?? 0), 0) + 30);
  const pag = pdf.addPage([595, alto]);
  let y = alto - 18;
  for (const l of lineas) {
    y -= (l.antes ?? 0) + l.tam * 1.35;
    pag.drawText(l.texto, { x: 8, y, size: l.tam, font: l.fuente, color: rgb(0, 0, 0) });
  }
  return pdf.save();
}

async function facturaA4(pdf: PDFDocument, cfg: Config, d: DatosFactura, normal: PDFFont, negrita: PDFFont) {
  const pag = pdf.addPage([595, 842]);
  const negro = rgb(0, 0, 0);
  const gris = rgb(0.85, 0.85, 0.85);
  const txt = (s: string, x: number, y: number, tam = 9, f = normal) => pag.drawText(t(s), { x, y, size: tam, font: f, color: negro });
  const der = (s: string, xDer: number, y: number, tam = 9, f = normal) => txt(s, xDer - f.widthOfTextAtSize(t(s), tam), y, tam, f);

  txt(cfg.nombre_empresa.toUpperCase(), 40, 790, 16, negrita);
  txt(`RIF: ${cfg.rif}`, 40, 772);
  txt(cfg.direccion, 40, 760);
  txt(`Telf: ${cfg.telefono}`, 40, 748);
  if (cfg.info_factura1) txt(cfg.info_factura1, 40, 736);
  der(`FACTURA Nº ${String(d.numero).padStart(6, "0")}`, 555, 790, 12, negrita);
  der(`Fecha: ${fechaFactura(d.fecha)}`, 555, 772);
  der(`Vendedor: ${d.vendedor}`, 555, 760);

  pag.drawRectangle({ x: 40, y: 680, width: 515, height: 44, borderColor: negro, borderWidth: 0.6 });
  txt(`Cliente: ${d.cliente.nombre}`, 48, 708);
  txt(`C.I./RIF: ${d.cliente.tipo}-${d.cliente.identificacion}`, 360, 708);
  txt(`Dirección: ${d.cliente.direccion}`, 48, 690);

  const cols = [40, 110, 360, 410, 485, 555];
  let y = 660;
  pag.drawRectangle({ x: 40, y: y - 4, width: 515, height: 16, color: gris });
  ["Código", "Descripción", "Cant.", "Precio", "Total"].forEach((h, i) =>
    i >= 2 ? der(h, cols[i + 1] - 4, y, 9, negrita) : txt(h, cols[i] + 4, y, 9, negrita));
  y -= 18;
  for (const it of d.items) {
    txt(it.codigo.slice(0, 14), cols[0] + 4, y, 8);
    txt(it.descripcion.slice(0, 48), cols[1] + 4, y, 8);
    der(String(it.cantidad), cols[3] - 4, y, 8);
    der(monto(it.precio), cols[4] - 4, y, 8);
    der(monto(it.precio * it.cantidad), cols[5] - 4, y, 8);
    y -= 14;
    if (y < 140) break;
  }
  pag.drawLine({ start: { x: 40, y: y + 6 }, end: { x: 555, y: y + 6 }, thickness: 0.6, color: negro });
  const fila = (k: string, v: string, f = normal) => { y -= 14; der(k, 470, y, 9, f); der(v, 555, y, 9, f); };
  fila("Subtotal:", `${monto(d.subtotal)} Bs.`);
  fila("Iva:", `${monto(d.iva)} Bs.`);
  fila("Descuento:", `${monto(d.descuento)} Bs.`);
  fila("Total:", `${monto(d.total)} Bs.`, negrita);
  fila("Total $:", `${monto(d.totalDolar)} $.`);
  if (cfg.info) txt(cfg.info, 40, 60, 8);
  return pdf.save();
}
