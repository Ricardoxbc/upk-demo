/** Utilidades de formato equivalentes a utils.M de la app (trimMonto, fechas). */

export const ZONA = "America/Caracas";

const fmt2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 24450 → "24,450.00" */
export function monto(v: number) {
  return fmt2.format(redondear(v));
}

/** Monto sin separador de miles (campos editables): 24450 → "24450.00" */
export function montoPlano(v: number) {
  return redondear(v).toFixed(2);
}

export function redondear(v: number, dec = 2) {
  const f = 10 ** dec;
  return Math.round((v + Number.EPSILON) * f) / f;
}

/** Redondeo hacia arriba como M.trimMontoUpNumero */
export function redondearArriba(v: number, dec = 2) {
  const f = 10 ** dec;
  return Math.ceil(Math.round(v * f * 1000) / 1000) / f;
}

function partes(fecha: Date | string) {
  const d = typeof fecha === "string" ? new Date(fecha) : fecha;
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { dd: g("day"), mm: g("month"), yyyy: g("year"), HH: g("hour") === "24" ? "00" : g("hour"), MI: g("minute"), SS: g("second") };
}

/** "27-11-2026  17:20:05" (tabla de ventas) */
export function fechaTabla(f: Date | string) {
  const p = partes(f);
  return `${p.dd}-${p.mm}-${p.yyyy}  ${p.HH}:${p.MI}:${p.SS}`;
}

/** "27/11/2026  20:11:47" (facturas guardadas) */
export function fechaBarra(f: Date | string) {
  const p = partes(f);
  return `${p.dd}/${p.mm}/${p.yyyy}  ${p.HH}:${p.MI}:${p.SS}`;
}

/** "27/11/2026 08:11 p. m." (reloj de facturación) */
export function fechaReloj(f: Date) {
  const p = partes(f);
  const h = Number(p.HH);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${p.dd}/${p.mm}/${p.yyyy} ${String(h12).padStart(2, "0")}:${p.MI} ${h < 12 ? "a. m." : "p. m."}`;
}

/** "2026-11-27 20:12:13.0" (factura) */
export function fechaFactura(f: Date | string) {
  const p = partes(f);
  return `${p.yyyy}-${p.mm}-${p.dd} ${p.HH}:${p.MI}:${p.SS}.0`;
}

/** Fecha YYYY-MM-DD en la zona de la tienda */
export function hoyISO(d = new Date()) {
  const p = partes(d);
  return `${p.yyyy}-${p.mm}-${p.dd}`;
}

const MESES = ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sept.", "oct.", "nov.", "dic."];
/** "2026-11-27" → "27 nov. 2026" (JDateChooser) */
export function fechaCorta(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
}

export function dos(n: number) {
  return String(n).padStart(2, "0");
}
