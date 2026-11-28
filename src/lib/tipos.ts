/** Tipos compartidos entre cliente y servidor. */

export interface Config {
  nombre_empresa: string;
  rif: string;
  iva: number;
  direccion: string;
  telefono: string;
  incentivo: number;
  acceso_especial: string;
  info: string;
  info_factura1: string;
  dolar: number;
  dolar_recepcion: number;
}

export interface Producto {
  id: number;
  codigo: string;
  descripcion: string;
  categoria_id: number;
  categoria: string;
  proveedor_id: number;
  proveedor: string;
  es_decimal: boolean;
  stock: number;
  stock_minimo: number;
  precio_compra: number;
  precio_compra_dolar: number;
  precio: number;
  precio_dolar: number;
  precio2: number;
  precio_dolar2: number;
  precio3: number;
  precio_dolar3: number;
  precio_por_dolar: boolean;
  tiene_iva: boolean;
  comision: number;
  ubicacion: string;
  es_serializado: boolean;
}

export interface Categoria {
  id: number;
  nombre: string;
}

export interface Proveedor {
  id: number;
  nombre: string;
  contacto: string;
}

export interface Cliente {
  id: number;
  tipo: "V" | "E" | "J";
  identificacion: string;
  nombre: string;
  apellido: string;
  direccion: string;
  telefono: string;
}

export interface ItemFactura {
  productoId: number;
  codigo: string;
  descripcion: string;
  precio: number; // Bs. unitario
  precioDolar: number;
  costoDolar: number;
  cantidad: number;
  tieneIva: boolean;
  esDecimal: boolean;
  seriales?: string[];
  comisionDolar?: number;
}

export interface Transferencia {
  bancoId: number;
  banco: string;
  monto: number;
  referencia: string;
}

export interface Pago {
  efectivo: number;
  biopago: number;
  dolar: number;
  zelle: number;
  referencia_zelle: string;
  info_zelle: string;
  usdt: number;
  cambio_bs: number;
  punto: number;
  punto_id: number | null;
  punto_nombre: string;
  punto_lote: string;
  punto_referencia: string;
  transferencia: number;
  transferencias: Transferencia[];
  excepcion: boolean;
}

export interface VentaResumen {
  id: number;
  numero: number;
  vendedor: string;
  empleado_id: number;
  cliente: string;
  cliente_nombre: string;
  total: number;
  total_dolar: number;
  subtotal: number;
  subtotal_dolar: number;
  iva: number;
  iva_dolar: number;
  descuento: number;
  descuento_dolar: number;
  ganancia: number;
  ganancia_dolar: number;
  tasa: number;
  filtro_pago: string;
  fecha: string;
  items: ItemFactura[];
  comision: number;
}

export interface PagoRealizado extends Pago {
  id: number;
  venta: number;
  total: number;
  total_dolar: number;
  tasa: number;
  fecha: string;
}

export interface Serial {
  id?: number;
  serial: string;
  imei1: string;
  imei2: string;
  color: string;
  condicion: string;
  estado?: string;
}

export const PAGO_VACIO: Pago = {
  efectivo: 0, biopago: 0, dolar: 0, zelle: 0, referencia_zelle: "", info_zelle: "", usdt: 0, cambio_bs: 0,
  punto: 0, punto_id: null, punto_nombre: "", punto_lote: "", punto_referencia: "", transferencia: 0,
  transferencias: [], excepcion: false,
};
