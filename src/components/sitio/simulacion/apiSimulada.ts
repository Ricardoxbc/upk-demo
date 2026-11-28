import type { DatosApp } from "@/components/ContextoApp";
import type { ClienteApi } from "@/components/swing/ApiContexto";
import { ErrorApi } from "@/components/swing/util";
import { pagoAcumulado, precioProducto, totalesFactura } from "@/lib/calculo";
import { hoyISO, redondear } from "@/lib/formato";
import type { Categoria, Cliente, Config, ItemFactura, Pago, Producto, Proveedor, Serial } from "@/lib/tipos";

/**
 * API de la demo simulada en memoria, para las escenas de la presentación:
 * mismas rutas y respuestas que /api, sin servidor ni base de datos. Cada escena crea la suya.
 */

const TASA = 40;

// [codigo, descripcion, categoria, proveedor, stock, costo$, precio$]
const PRODUCTOS: [string, string, string, number, number, number, number][] = [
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

const PROVEEDORES: Proveedor[] = [
  { id: 1, nombre: "PRIVADO", contacto: "PRIVADO" },
  { id: 2, nombre: "DISTRIBUIDORA NORTE", contacto: "0414-0000000" },
  { id: 3, nombre: "IMPORTADORA SUR", contacto: "0424-0000000" },
  { id: 4, nombre: "MAYORISTA CENTRO", contacto: "0412-0000000" },
];

const CLIENTES: Cliente[] = [
  { id: 1, tipo: "V", identificacion: "1", nombre: "CLIENTE", apellido: "GENERICO", direccion: "", telefono: "" },
  { id: 2, tipo: "V", identificacion: "12345678", nombre: "MARIA", apellido: "PEREZ", direccion: "Caracas", telefono: "0414-1111111" },
  { id: 3, tipo: "J", identificacion: "300000001", nombre: "COMERCIAL", apellido: "EJEMPLO C.A.", direccion: "Valencia", telefono: "0241-2222222" },
  { id: 4, tipo: "V", identificacion: "20456789", nombre: "JOSE", apellido: "RAMIREZ", direccion: "Maracay", telefono: "0424-3333333" },
  { id: 5, tipo: "V", identificacion: "18222333", nombre: "ANA", apellido: "GOMEZ", direccion: "Caracas", telefono: "0412-4444444" },
];

const EMPLEADOS = [
  { id: 1, cedula: "1234", nombre: "USUARIO", apellido: "DEMO" },
  { id: 2, cedula: "5678", nombre: "LUIS", apellido: "CAJERO" },
];

const PUNTOS = [{ id: 1, nombre: "BANCO DEMO", serial: "0001" }];
const BANCOS = [{ id: 1, nombre: "BANCO DEMO" }, { id: 2, nombre: "BANCO PRUEBA" }];

const CONFIG: Config = {
  nombre_empresa: "TIENDA DEMO", rif: "J-00000000-0", iva: 0.16, direccion: "Av. Principal, Local 1",
  telefono: "0212-0000000", incentivo: 0, acceso_especial: "", info: "Gracias por su compra", info_factura1: "",
  dolar: TASA, dolar_recepcion: -1,
};

interface VentaGuardada {
  id: number; numero: number; cliente_id: number; empleado_id: number; items: ItemFactura[];
  subtotal: number; iva: number; total: number; subtotal_dolar: number; iva_dolar: number; total_dolar: number;
  tasa: number; ganancia: number; ganancia_dolar: number; pago: Pago & { id: number }; fecha: string;
}

const PAGO_BASE: Pago = {
  efectivo: 0, biopago: 0, dolar: 0, zelle: 0, referencia_zelle: "", info_zelle: "", usdt: 0, cambio_bs: 0, punto: 0,
  punto_id: null, punto_nombre: "", punto_lote: "", punto_referencia: "", transferencia: 0, transferencias: [], excepcion: false,
};

type Opciones = RequestInit & { json?: unknown };

export function crearApiSimulada(): ClienteApi & { datosApp: DatosApp } {
  // ---------- Estado inicial ----------
  const categorias: Categoria[] = [...new Set(PRODUCTOS.map((p) => p[2]).concat("TELEFONOS"))].sort().map((nombre, i) => ({ id: i + 1, nombre }));
  const catId = (n: string) => categorias.find((c) => c.nombre === n)!.id;
  let sigProducto = 1;
  const productos: Producto[] = PRODUCTOS.map(([codigo, descripcion, cat, prov, stock, costo, precio]) => ({
    id: sigProducto++, codigo, descripcion, categoria_id: catId(cat), categoria: cat, proveedor_id: prov,
    proveedor: PROVEEDORES.find((p) => p.id === prov)!.nombre, es_decimal: false, stock, stock_minimo: 2,
    precio_compra: costo * TASA, precio_compra_dolar: costo, precio: precio * TASA, precio_dolar: precio,
    precio2: redondear(precio * 1.4 * TASA), precio_dolar2: redondear(precio * 1.4), precio3: redondear(precio * 1.7 * TASA),
    precio_dolar3: redondear(precio * 1.7), precio_por_dolar: true, tiene_iva: false, comision: 0.25, ubicacion: "", es_serializado: false,
  }));
  productos.push({
    ...productos[0], id: sigProducto++, codigo: "TEL01", descripcion: "TELEFONO DEMO X1 128GB 6GB RAM", categoria_id: catId("TELEFONOS"),
    categoria: "TELEFONOS", proveedor_id: 3, proveedor: "IMPORTADORA SUR", stock: 2, stock_minimo: 1, precio_compra: 95 * TASA,
    precio_compra_dolar: 95, precio: 140 * TASA, precio_dolar: 140, precio2: 150 * TASA, precio_dolar2: 150, precio3: 160 * TASA,
    precio_dolar3: 160, es_serializado: true,
  });
  const seriales: (Serial & { producto_id: number })[] = [
    { id: 1, producto_id: sigProducto - 1, serial: "SN0001", imei1: "350000000000001", imei2: "350000000000002", color: "NEGRO", condicion: "NUEVO", estado: "DISPONIBLE" },
    { id: 2, producto_id: sigProducto - 1, serial: "SN0002", imei1: "350000000000003", imei2: "350000000000004", color: "AZUL", condicion: "NUEVO", estado: "DISPONIBLE" },
  ];
  const clientes = CLIENTES.map((c) => ({ ...c }));
  const guardadas: { id: number; empleado_id: number; cliente_id: number | null; items: ItemFactura[]; total: number; total_dolar: number; fecha: string }[] = [];
  const ventas: VentaGuardada[] = [];
  let sigVenta = 1, sigPago = 1, sigCliente = clientes.length + 1, sigGuardada = 1, sigCategoria = categorias.length + 1;
  const config: Config = { ...CONFIG };

  function registrarVenta(clienteId: number, empleadoId: number, entrada: { productoId: number; cantidad: number }[], pago: Pago, fecha: Date) {
    const items: ItemFactura[] = entrada.map(({ productoId, cantidad }) => {
      const p = productos.find((x) => x.id === productoId)!;
      const precio = precioProducto(p, config.dolar);
      p.stock -= cantidad;
      return {
        productoId: p.id, codigo: p.codigo, descripcion: p.descripcion, precio: precio.bs, precioDolar: precio.dolar,
        costoDolar: p.precio_compra_dolar, cantidad, tieneIva: p.tiene_iva, esDecimal: p.es_decimal, comisionDolar: redondear(p.comision * cantidad),
      };
    });
    const t = totalesFactura(items, config.iva);
    const v: VentaGuardada = {
      id: sigVenta, numero: 120 + sigVenta, cliente_id: clienteId, empleado_id: empleadoId, items,
      subtotal: t.subtotal, iva: t.iva, total: t.total, subtotal_dolar: t.subtotalDolar, iva_dolar: t.ivaDolar, total_dolar: t.totalDolar,
      tasa: config.dolar, ganancia: redondear(t.gananciaDolar * config.dolar), ganancia_dolar: t.gananciaDolar,
      pago: { ...pago, id: sigPago++ }, fecha: fecha.toISOString(),
    };
    sigVenta++;
    ventas.push(v);
    return v;
  }

  // Ventas de ejemplo del día (para que Ventas tenga datos)
  const ahora = Date.now();
  const ejemplos: [number, number, [string, number][], Partial<Pago>][] = [
    [2, 1, [["PWB02", 1], ["CAB01", 2]], { punto: 1200 }],
    [3, 2, [["AUD01", 2]], { dolar: 24 }],
    [4, 1, [["CAR01", 1], ["PRO01", 2]], { efectivo: 200, punto: 240 }],
    [1, 2, [["MEM02", 1]], { usdt: 9 }],
    [5, 1, [["COR01", 1], ["FOR02", 1]], { zelle: 15 }],
    [2, 2, [["REL01", 1]], { dolar: 10, punto: 600 }],
  ];
  ejemplos.forEach(([cli, emp, its, pago], i) => {
    const entrada = its.map(([codigo, cantidad]) => ({ productoId: productos.find((p) => p.codigo === codigo)!.id, cantidad }));
    const fecha = new Date(ahora - (ejemplos.length - i) * 37 * 60_000);
    if (hoyISO(fecha) !== hoyISO()) fecha.setTime(ahora - (ejemplos.length - i) * 60_000);
    registrarVenta(cli, emp, entrada, { ...PAGO_BASE, ...pago, punto_id: pago.punto ? 1 : null, punto_nombre: pago.punto ? "BANCO DEMO" : "" }, fecha);
  });

  const datosApp: DatosApp = {
    config, puntos: PUNTOS, bancos: BANCOS, empleados: EMPLEADOS,
    sesion: { empleadoId: 1, cedula: "1234", nombre: "USUARIO DEMO", rol: "administrador" },
    espacio: { codigo: "presentacion", nombre: "Presentación", maxProductos: 300, maxVentas: 500, maxClientes: 300 },
  };

  // ---------- Respuestas ----------
  const conNombres = (p: Producto): Producto => ({
    ...p, categoria: categorias.find((c) => c.id === p.categoria_id)?.nombre ?? "", proveedor: PROVEEDORES.find((x) => x.id === p.proveedor_id)?.nombre ?? "",
  });
  const ventaLista = (v: VentaGuardada) => {
    const c = clientes.find((x) => x.id === v.cliente_id)!;
    const e = EMPLEADOS.find((x) => x.id === v.empleado_id)!;
    return {
      ...v, descuento: 0, descuento_dolar: 0, vendedor: `${e.nombre} ${e.apellido}`, cliente: `${c.tipo}-${c.identificacion}`,
      cliente_nombre: `${c.nombre} ${c.apellido}`, cliente_direccion: c.direccion, excepcion: v.pago.excepcion,
    };
  };
  const enRango = (fecha: string, u: URLSearchParams) => {
    const d = hoyISO(new Date(fecha)), desde = u.get("desde"), hasta = u.get("hasta");
    return (!desde || d >= desde) && (!hasta || d <= hasta);
  };
  const no = (msg: string, estado = 400): never => { throw new ErrorApi(msg, estado); };

  async function manejar(metodo: string, ruta: string, u: URLSearchParams, cuerpo: Record<string, unknown>): Promise<unknown> {
    const partes = ruta.split("/").filter(Boolean).slice(1); // sin "api"
    const [rec, id, sub] = partes;
    const nId = Number(id);

    if (rec === "sesion") return { ok: true };
    if (rec === "config") {
      if (metodo === "PUT") { Object.assign(config, { ...cuerpo, dolar: Number(cuerpo.dolar), iva: Number(cuerpo.iva) }); return { config }; }
      return datosApp;
    }
    if (rec === "categorias") {
      if (metodo === "GET") return { categorias: [...categorias].sort((a, b) => a.nombre.localeCompare(b.nombre)), proveedores: PROVEEDORES };
      const nombre = String(cuerpo.nombre ?? "").trim().toUpperCase();
      if (metodo === "POST") { if (!nombre) no("Ingresa el nombre de la categoria"); const c = { id: sigCategoria++, nombre }; categorias.push(c); return { categoria: c }; }
      const c = categorias.find((x) => x.id === nId) ?? no("La categoria ya no existe", 404);
      if (metodo === "PUT") { c.nombre = nombre; return { categoria: c }; }
      if (productos.some((p) => p.categoria_id === nId)) no("No se puede eliminar: hay artículos en esta categoria");
      categorias.splice(categorias.indexOf(c), 1);
      return { ok: true };
    }
    if (rec === "productos") {
      if (!id) {
        if (metodo === "POST") {
          const p = { ...productos[0], ...cuerpo, id: sigProducto++, stock: Number(cuerpo.stock) || 0 } as Producto;
          productos.push(p);
          return { producto: conNombres(p) };
        }
        const codigo = u.get("codigo");
        if (codigo !== null) {
          const p = productos.find((x) => x.codigo.toLowerCase() === codigo.trim().toLowerCase());
          return p ? { producto: conNombres(p) } : no("Producto no encontrado", 404);
        }
        return { productos: productos.map(conNombres).sort((a, b) => a.descripcion.localeCompare(b.descripcion)), categorias: categorias.length };
      }
      if (id === "importar") return { creados: 0, actualizados: 0, omitidos: 0 };
      const p = productos.find((x) => x.id === nId) ?? no("El producto ya no existe", 404);
      if (sub === "seriales") {
        if (metodo === "GET") return { seriales: seriales.filter((s) => s.producto_id === nId && (u.get("todos") === "1" || s.estado === "DISPONIBLE")) };
        const lista = (cuerpo.seriales as Serial[]) ?? [];
        for (let i = seriales.length - 1; i >= 0; i--) if (seriales[i].producto_id === nId && seriales[i].estado === "DISPONIBLE") seriales.splice(i, 1);
        lista.forEach((s, i) => seriales.push({ ...s, id: 1000 + i, producto_id: nId, estado: "DISPONIBLE" }));
        p.stock = lista.length;
        return { ok: true };
      }
      if (metodo === "DELETE") { productos.splice(productos.indexOf(p), 1); return { ok: true }; }
      const stock = cuerpo.desbloquear_stock ? Number(cuerpo.stock) : p.stock;
      Object.assign(p, cuerpo, { id: p.id, stock });
      return { producto: conNombres(p) };
    }
    if (rec === "clientes") {
      if (metodo === "POST") {
        const c: Cliente = {
          id: sigCliente++, tipo: (cuerpo.tipo as Cliente["tipo"]) ?? "V", identificacion: String(cuerpo.identificacion ?? ""),
          nombre: String(cuerpo.nombre ?? "").toUpperCase(), apellido: String(cuerpo.apellido ?? "").toUpperCase(),
          direccion: String(cuerpo.direccion ?? ""), telefono: String(cuerpo.telefono ?? ""),
        };
        if (!c.nombre || !c.apellido || !c.identificacion) no("Los campos con (*) son obligatorios");
        clientes.push(c);
        return { cliente: c };
      }
      const ident = u.get("id");
      if (ident !== null) return { cliente: clientes.find((c) => c.identificacion === ident.trim()) ?? null };
      return { clientes };
    }
    if (rec === "facturas-guardadas") {
      if (metodo === "DELETE") { const i = guardadas.findIndex((g) => g.id === nId); if (i >= 0) guardadas.splice(i, 1); return { ok: true }; }
      if (metodo === "POST") {
        guardadas.push({ id: sigGuardada++, empleado_id: 1, cliente_id: (cuerpo.clienteId as number) || null, items: cuerpo.items as ItemFactura[],
          total: Number(cuerpo.total), total_dolar: Number(cuerpo.totalDolar), fecha: new Date().toISOString() });
        return { ok: true };
      }
      return {
        facturas: guardadas.map((g) => {
          const c = clientes.find((x) => x.id === g.cliente_id);
          return { ...g, identificacion: c?.identificacion ?? null, tipo: c?.tipo ?? null, nombre: c?.nombre ?? null, apellido: c?.apellido ?? null,
            direccion: c?.direccion ?? null, telefono: c?.telefono ?? null };
        }),
      };
    }
    if (rec === "ventas") {
      if (id && metodo === "DELETE") {
        const v = ventas.find((x) => x.id === nId) ?? no("La venta ya no existe", 404);
        v.items.forEach((it) => { const p = productos.find((x) => x.id === it.productoId); if (p) p.stock += it.cantidad; });
        ventas.splice(ventas.indexOf(v), 1);
        return { ok: true };
      }
      if (metodo === "POST") {
        const entrada = (cuerpo.items as { productoId: number; cantidad: number }[]) ?? [];
        if (!entrada.length) no("La factura no tiene productos");
        for (const it of entrada) {
          const p = productos.find((x) => x.id === it.productoId) ?? no("Un producto de la factura ya no existe");
          if (p.stock < it.cantidad) no(`Stock insuficiente para [${p.codigo}] ${p.descripcion}. Disponible: ${p.stock}`);
        }
        const pago = { ...PAGO_BASE, ...(cuerpo.pago as Partial<Pago>) } as Pago;
        pago.transferencia = redondear(pago.transferencias.reduce((a, t) => a + Number(t.monto), 0));
        const t = totalesFactura(entrada.map(({ productoId, cantidad }) => {
          const p = productos.find((x) => x.id === productoId)!;
          const pr = precioProducto(p, config.dolar);
          return { productoId, codigo: p.codigo, descripcion: p.descripcion, precio: pr.bs, precioDolar: pr.dolar, costoDolar: 0, cantidad, tieneIva: p.tiene_iva, esDecimal: false };
        }), config.iva);
        if (!pago.excepcion && pagoAcumulado(pago, config.dolar) < t.total) no("El pago no cubre el total de la factura");
        const v = registrarVenta(Number(cuerpo.clienteId) || 1, 1, entrada, pago, new Date());
        return { venta: { id: v.id, numero: v.numero } };
      }
      if (u.get("ultima") === "1") { const v = ventas[ventas.length - 1]; return { venta: v ? { id: v.id, numero: v.numero } : null }; }
      const numero = Number(u.get("numero") || 0), cli = (u.get("cliente") ?? "").toLowerCase(), vend = Number(u.get("vendedor") || 0);
      return {
        ventas: ventas.filter((v) => enRango(v.fecha, u) && (!numero || v.numero === numero) && (!vend || v.empleado_id === vend))
          .map(ventaLista).filter((v) => !cli || v.cliente.toLowerCase().includes(cli) || v.cliente_nombre.toLowerCase().includes(cli)),
      };
    }
    if (rec === "pagos") {
      const venta = Number(u.get("venta") || 0);
      return {
        pagos: ventas.filter((v) => (venta ? v.numero === venta : enRango(v.fecha, u)))
          .map((v) => ({ ...v.pago, venta: v.numero, total: v.total, total_dolar: v.total_dolar, tasa: v.tasa, fecha: v.fecha })),
      };
    }
    return no("Ruta no disponible en la presentación", 404);
  }

  const pedir = (async (url: string, opciones: Opciones = {}) => {
    const u = new URL(url, "http://presentacion.local");
    const cuerpo = (opciones.json ?? {}) as Record<string, unknown>;
    await new Promise((r) => setTimeout(r, 120)); // latencia breve, como una petición real
    return structuredClone(await manejar((opciones.method ?? "GET").toUpperCase(), u.pathname, u.searchParams, cuerpo));
  }) as ClienteApi["pedir"];

  async function urlPdf(ventaId: number, formato: "bs" | "dolar" | "a4") {
    const v = ventas.find((x) => x.id === ventaId);
    if (!v) return "about:blank";
    const { generarFacturaPdf } = await import("@/lib/factura-pdf");
    const l = ventaLista(v);
    const bytes = await generarFacturaPdf(config, {
      numero: v.numero, fecha: v.fecha, cliente: { nombre: l.cliente_nombre, tipo: l.cliente.split("-")[0], identificacion: l.cliente.split("-")[1], direccion: l.cliente_direccion },
      vendedor: l.vendedor, items: v.items, subtotal: v.subtotal, iva: v.iva, descuento: 0, total: v.total,
      subtotalDolar: v.subtotal_dolar, ivaDolar: v.iva_dolar, descuentoDolar: 0, totalDolar: v.total_dolar,
    }, formato);
    return URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
  }

  return { pedir, urlPdf, datosApp };
}
