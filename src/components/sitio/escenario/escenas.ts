import type { Guion } from "./Escenario";
import {
  capitulosCxc, capitulosFacturacion, capitulosInventario, capitulosVentas,
  guionCxc, guionFacturacion, guionInventario, guionPortada, guionVentas,
} from "./guiones";

/** Escenas disponibles: el componente de servidor solo pasa el nombre. */
export const ESCENAS: Record<string, { guion: Guion; capitulos: string[] }> = {
  portada: { guion: guionPortada, capitulos: ["Venta completa"] },
  facturacion: { guion: guionFacturacion, capitulos: capitulosFacturacion },
  ventas: { guion: guionVentas, capitulos: capitulosVentas },
  inventario: { guion: guionInventario, capitulos: capitulosInventario },
  cxc: { guion: guionCxc, capitulos: capitulosCxc },
};

export type NombreEscena = "portada" | "facturacion" | "ventas" | "inventario" | "cxc";
