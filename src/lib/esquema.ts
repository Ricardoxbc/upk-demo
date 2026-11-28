import type { Consulta } from "./db";

/** Tabla global de espacios (esquema public). */
export const DDL_GLOBAL = `
CREATE TABLE IF NOT EXISTS public.espacio (
  codigo          text PRIMARY KEY,
  nombre          text NOT NULL,
  esquema         text NOT NULL UNIQUE,
  activo          boolean NOT NULL DEFAULT true,
  max_productos   integer NOT NULL DEFAULT 300,
  max_ventas      integer NOT NULL DEFAULT 500,
  max_clientes    integer NOT NULL DEFAULT 300,
  max_categorias  integer NOT NULL DEFAULT 60,
  creado          timestamptz NOT NULL DEFAULT now()
);
`;

/** Tablas de un espacio. Se ejecuta con search_path apuntando al esquema del espacio. */
export const DDL_ESPACIO = `
CREATE TABLE IF NOT EXISTS config (
  id               integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nombre_empresa   text NOT NULL DEFAULT '',
  rif              text NOT NULL DEFAULT '',
  iva              double precision NOT NULL DEFAULT 0.16,
  direccion        text NOT NULL DEFAULT '',
  telefono         text NOT NULL DEFAULT '',
  incentivo        double precision NOT NULL DEFAULT 0,
  acceso_especial  text NOT NULL DEFAULT '',
  info             text NOT NULL DEFAULT '',
  info_factura1    text NOT NULL DEFAULT '',
  dolar            double precision NOT NULL DEFAULT 1,
  dolar_recepcion  double precision NOT NULL DEFAULT -1,
  actualizado      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS empleado (
  id        serial PRIMARY KEY,
  cedula    text NOT NULL UNIQUE,
  nombre    text NOT NULL,
  apellido  text NOT NULL DEFAULT '',
  clave     text NOT NULL,
  rol       text NOT NULL DEFAULT 'administrador' CHECK (rol IN ('normal','administrador')),
  habilitado boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS categoria (
  id      serial PRIMARY KEY,
  nombre  text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS proveedor (
  id        serial PRIMARY KEY,
  nombre    text NOT NULL,
  contacto  text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS producto (
  id                   serial PRIMARY KEY,
  codigo               text NOT NULL UNIQUE,
  descripcion          text NOT NULL,
  categoria_id         integer NOT NULL REFERENCES categoria(id) ON UPDATE CASCADE,
  proveedor_id         integer NOT NULL REFERENCES proveedor(id) ON UPDATE CASCADE,
  es_decimal           boolean NOT NULL DEFAULT false,
  stock                double precision NOT NULL DEFAULT 0,
  stock_minimo         double precision NOT NULL DEFAULT 0,
  precio_compra        double precision NOT NULL DEFAULT 0,
  precio_compra_dolar  double precision NOT NULL DEFAULT 0,
  precio               double precision NOT NULL DEFAULT 0,
  precio_dolar         double precision NOT NULL DEFAULT 0,
  precio2              double precision NOT NULL DEFAULT 0,
  precio_dolar2        double precision NOT NULL DEFAULT 0,
  precio3              double precision NOT NULL DEFAULT 0,
  precio_dolar3        double precision NOT NULL DEFAULT 0,
  precio_por_dolar     boolean NOT NULL DEFAULT true,
  tiene_iva            boolean NOT NULL DEFAULT false,
  comision             double precision NOT NULL DEFAULT 0,
  ubicacion            text NOT NULL DEFAULT '',
  es_serializado       boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS producto_serial (
  id           serial PRIMARY KEY,
  producto_id  integer NOT NULL REFERENCES producto(id) ON DELETE CASCADE,
  serial       text NOT NULL DEFAULT '',
  imei1        text NOT NULL,
  imei2        text NOT NULL DEFAULT '',
  color        text NOT NULL DEFAULT '',
  condicion    text NOT NULL DEFAULT 'NUEVO',
  estado       text NOT NULL DEFAULT 'DISPONIBLE',
  venta_id     integer,
  fecha        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (imei1)
);

CREATE TABLE IF NOT EXISTS cliente (
  id              serial PRIMARY KEY,
  tipo            text NOT NULL DEFAULT 'V' CHECK (tipo IN ('V','E','J')),
  identificacion  text NOT NULL UNIQUE,
  nombre          text NOT NULL,
  apellido        text NOT NULL DEFAULT '',
  direccion       text NOT NULL DEFAULT '',
  telefono        text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS banco (
  id      serial PRIMARY KEY,
  nombre  text NOT NULL
);

CREATE TABLE IF NOT EXISTS punto_venta (
  id      serial PRIMARY KEY,
  nombre  text NOT NULL,
  serial  text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pago (
  id                serial PRIMARY KEY,
  efectivo          double precision NOT NULL DEFAULT 0,
  biopago           double precision NOT NULL DEFAULT 0,
  dolar             double precision NOT NULL DEFAULT 0,
  zelle             double precision NOT NULL DEFAULT 0,
  referencia_zelle  text NOT NULL DEFAULT '',
  info_zelle        text NOT NULL DEFAULT '',
  usdt              double precision NOT NULL DEFAULT 0,
  cambio_bs         double precision NOT NULL DEFAULT 0,
  punto             double precision NOT NULL DEFAULT 0,
  punto_id          integer,
  punto_nombre      text NOT NULL DEFAULT '',
  punto_lote        text NOT NULL DEFAULT '',
  punto_referencia  text NOT NULL DEFAULT '',
  transferencia     double precision NOT NULL DEFAULT 0,
  transferencias    jsonb NOT NULL DEFAULT '[]',
  excepcion         boolean NOT NULL DEFAULT false,
  fecha             timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE IF NOT EXISTS venta_numero START 1;

CREATE TABLE IF NOT EXISTS venta (
  id               serial PRIMARY KEY,
  numero           integer NOT NULL DEFAULT nextval('venta_numero'),
  cliente_id       integer NOT NULL REFERENCES cliente(id),
  empleado_id      integer NOT NULL REFERENCES empleado(id),
  items            jsonb NOT NULL,
  subtotal         double precision NOT NULL,
  iva              double precision NOT NULL,
  descuento        double precision NOT NULL DEFAULT 0,
  total            double precision NOT NULL,
  subtotal_dolar   double precision NOT NULL,
  iva_dolar        double precision NOT NULL,
  descuento_dolar  double precision NOT NULL DEFAULT 0,
  total_dolar      double precision NOT NULL,
  tasa             double precision NOT NULL,
  ganancia         double precision NOT NULL DEFAULT 0,
  ganancia_dolar   double precision NOT NULL DEFAULT 0,
  pago_id          integer NOT NULL REFERENCES pago(id) ON DELETE CASCADE,
  fecha            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS factura_guardada (
  id           serial PRIMARY KEY,
  empleado_id  integer NOT NULL REFERENCES empleado(id) ON DELETE CASCADE,
  cliente_id   integer REFERENCES cliente(id) ON DELETE SET NULL,
  items        jsonb NOT NULL,
  total        double precision NOT NULL,
  total_dolar  double precision NOT NULL,
  fecha        timestamptz NOT NULL DEFAULT now()
);

INSERT INTO config (id) VALUES (1) ON CONFLICT DO NOTHING;
`;

/** Datos ficticios para un espacio nuevo. */
export async function sembrarDatos(q: Consulta, opciones: { empresa: string; productos: boolean }) {
  await q(
    `UPDATE config SET nombre_empresa=$1, rif='J-00000000-0', iva=0.16, direccion='Av. Principal, Local 1',
       telefono='0212-0000000', dolar=40, info='Gracias por su compra', info_factura1='' WHERE id=1`,
    [opciones.empresa],
  );
  await q(`INSERT INTO banco (nombre) VALUES ('BANCO DEMO'), ('BANCO PRUEBA')`);
  await q(`INSERT INTO punto_venta (nombre, serial) VALUES ('BANCO DEMO', '0001')`);
  await q(`INSERT INTO proveedor (nombre, contacto) VALUES ('PRIVADO','PRIVADO'), ('DISTRIBUIDORA NORTE','0414-0000000'),
           ('IMPORTADORA SUR','0424-0000000'), ('MAYORISTA CENTRO','0412-0000000')`);
  await q(`INSERT INTO cliente (tipo, identificacion, nombre, apellido, direccion, telefono)
           VALUES ('V','1','CLIENTE','GENERICO','',''), ('V','12345678','MARIA','PEREZ','Caracas','0414-1111111'),
                  ('J','300000001','COMERCIAL','EJEMPLO C.A.','Valencia','0241-2222222')`);
  if (!opciones.productos) {
    await q(`INSERT INTO categoria (nombre) VALUES ('GENERAL')`);
    return;
  }
  const categorias = ["AUDIFONOS", "CARGADORES", "CABLES", "FORROS", "PROTECTORES", "BATERIAS", "MEMORIAS",
    "POWER BANK", "CORNETAS", "RELOJES", "TELEFONOS", "ACCESORIOS"];
  for (const c of categorias) await q(`INSERT INTO categoria (nombre) VALUES ($1)`, [c]);

  // [codigo, descripcion, categoria, proveedor, stock, costo$, precio$]
  const productos: [string, string, string, number, number, number, number][] = [
    ["AUD01", "AUDIFONOS INALAMBRICOS BT 5.3 NEGRO", "AUDIFONOS", 2, 12, 6.5, 12],
    ["AUD02", "AUDIFONOS CON CABLE 3.5MM BLANCO", "AUDIFONOS", 2, 25, 1.2, 3],
    ["AUD03", "AUDIFONOS DIADEMA GAMER LED", "AUDIFONOS", 3, 4, 9, 18],
    ["CAR01", "CARGADOR PARED 20W USB-C", "CARGADORES", 2, 18, 3.5, 8],
    ["CAR02", "CARGADOR CARRO DOBLE USB 3.1A", "CARGADORES", 3, 9, 2.1, 5],
    ["CAR03", "CARGADOR RAPIDO 33W CON CABLE", "CARGADORES", 4, 2, 5.8, 12],
    ["CAB01", "CABLE USB-C A USB-C 1M", "CABLES", 2, 40, 0.9, 2.5],
    ["CAB02", "CABLE LIGHTNING 1M BLANCO", "CABLES", 2, 30, 1.1, 3],
    ["CAB03", "CABLE MICRO USB REFORZADO 2M", "CABLES", 3, 0, 0.8, 2],
    ["FOR01", "FORRO SILICONA TRANSPARENTE", "FORROS", 1, 50, 0.6, 2],
    ["FOR02", "FORRO ANTIGOLPE ESQUINAS REFORZADAS", "FORROS", 1, 22, 1.4, 4],
    ["PRO01", "VIDRIO TEMPLADO 9H UNIVERSAL 6.5", "PROTECTORES", 4, 60, 0.3, 1.5],
    ["PRO02", "PROTECTOR CERAMICO MATE", "PROTECTORES", 4, 35, 0.5, 2],
    ["BAT01", "BATERIA INTERNA 4000MAH GENERICA", "BATERIAS", 3, 6, 4.5, 10],
    ["BAT02", "BATERIA INTERNA 5000MAH GENERICA", "BATERIAS", 3, 1, 5.2, 12],
    ["MEM01", "MEMORIA MICRO SD 32GB CLASE 10", "MEMORIAS", 2, 15, 3, 6],
    ["MEM02", "MEMORIA MICRO SD 64GB CLASE 10", "MEMORIAS", 2, 10, 4.8, 9],
    ["MEM03", "PENDRIVE USB 3.0 128GB", "MEMORIAS", 3, 7, 7.5, 14],
    ["PWB01", "POWER BANK 10000MAH SLIM", "POWER BANK", 2, 8, 8, 15],
    ["PWB02", "POWER BANK 20000MAH 22.5W", "POWER BANK", 2, 5, 13, 25],
    ["COR01", "CORNETA BLUETOOTH MINI", "CORNETAS", 3, 9, 5, 11],
    ["COR02", "CORNETA PORTATIL RGB 10W", "CORNETAS", 3, 3, 11, 22],
    ["REL01", "RELOJ INTELIGENTE DEPORTIVO", "RELOJES", 4, 6, 12, 25],
    ["REL02", "CORREA SILICONA PARA RELOJ", "RELOJES", 4, 20, 0.7, 2.5],
    ["ACC01", "SOPORTE DE CARRO MAGNETICO", "ACCESORIOS", 1, 14, 1.5, 4],
    ["ACC02", "ANILLO SOPORTE PARA TELEFONO", "ACCESORIOS", 1, 30, 0.3, 1],
    ["ACC03", "TRIPODE FLEXIBLE CON CONTROL", "ACCESORIOS", 3, 4, 3.8, 8],
    ["ACC04", "ADAPTADOR OTG USB-C", "ACCESORIOS", 2, 25, 0.5, 1.5],
  ];
  for (const [codigo, desc, cat, prov, stock, costo, precio] of productos) {
    await q(
      `INSERT INTO producto (codigo, descripcion, categoria_id, proveedor_id, stock, stock_minimo,
         precio_compra_dolar, precio_compra, precio_dolar, precio, precio_dolar2, precio2, precio_dolar3, precio3,
         precio_por_dolar, comision)
       SELECT $1, $2, c.id, $4::int, $5::float8, 2, $6::float8, $6::float8*40, $7::float8, $7::float8*40, round(($7::float8*1.4)::numeric,2), round(($7::float8*1.4*40)::numeric,2),
              round(($7::float8*1.7)::numeric,2), round(($7::float8*1.7*40)::numeric,2), true, 0.25
       FROM categoria c WHERE c.nombre = $3`,
      [codigo, desc, cat, prov, stock, costo, precio],
    );
  }
  // Un teléfono serializado de ejemplo
  await q(`INSERT INTO producto (codigo, descripcion, categoria_id, proveedor_id, stock, stock_minimo, precio_compra_dolar,
             precio_compra, precio_dolar, precio, precio_dolar2, precio2, precio_dolar3, precio3, precio_por_dolar, es_serializado)
           SELECT 'TEL01', 'TELEFONO DEMO X1 128GB 6GB RAM', id, 3, 2, 1, 95, 3800, 140, 5600, 150, 6000, 160, 6400, true, true
           FROM categoria WHERE nombre='TELEFONOS'`);
  await q(`INSERT INTO producto_serial (producto_id, serial, imei1, imei2, color, condicion)
           SELECT id, 'SN0001', '350000000000001', '350000000000002', 'NEGRO', 'NUEVO' FROM producto WHERE codigo='TEL01'
           UNION ALL
           SELECT id, 'SN0002', '350000000000003', '350000000000004', 'AZUL', 'NUEVO' FROM producto WHERE codigo='TEL01'`);
}
