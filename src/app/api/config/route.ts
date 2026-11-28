import { conEspacio, cuerpo, ErrorUsuario, n, s } from "@/lib/api";

/** Configuración del espacio + datos auxiliares que usa toda la app. */
export async function GET() {
  return conEspacio(async ({ q, sesion, espacio }) => {
    const [config] = await q(`SELECT * FROM config WHERE id = 1`);
    const puntos = await q(`SELECT id, nombre, serial FROM punto_venta ORDER BY id`);
    const bancos = await q(`SELECT id, nombre FROM banco ORDER BY id`);
    const empleados = await q(`SELECT id, cedula, nombre, apellido FROM empleado ORDER BY id`);
    return {
      config, puntos, bancos, empleados,
      sesion: { empleadoId: sesion.empleadoId, cedula: sesion.cedula, nombre: sesion.nombre, rol: sesion.rol },
      espacio: {
        codigo: espacio.codigo, nombre: espacio.nombre, maxProductos: espacio.max_productos,
        maxVentas: espacio.max_ventas, maxClientes: espacio.max_clientes,
      },
    };
  });
}

/** Guardar la pestaña "Generales" de la configuración del sistema. */
export async function PUT(req: Request) {
  return conEspacio(async ({ q, sesion }) => {
    if (sesion.rol !== "administrador") throw new ErrorUsuario("No permitido", 403);
    const b = await cuerpo(req);
    const dolar = n(b.dolar);
    const iva = n(b.iva);
    if (!(dolar > 0)) throw new ErrorUsuario("El valor del dólar debe ser mayor a cero");
    if (iva < 0 || iva >= 1) throw new ErrorUsuario("El iva debe estar en decimales. Ej: 0.16");
    const [c] = await q(
      `UPDATE config SET dolar=$1, iva=$2, nombre_empresa=$3, direccion=$4, telefono=$5, rif=$6, incentivo=$7,
         acceso_especial=$8, info=$9, info_factura1=$10, actualizado=now() WHERE id=1 RETURNING *`,
      [dolar, iva, s(b.nombre_empresa, 80), s(b.direccion, 150), s(b.telefono, 40), s(b.rif, 30), n(b.incentivo),
        s(b.acceso_especial, 60), s(b.info, 300), s(b.info_factura1, 300)],
    );
    return { config: c };
  });
}
