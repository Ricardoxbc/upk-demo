import { conEspacio, cuerpo, verificarLimite } from "@/lib/api";
import { validarNombreCategoria as validarNombre } from "@/lib/validacion";


export async function GET() {
  return conEspacio(async ({ q }) => ({
    categorias: await q(`SELECT id, nombre FROM categoria ORDER BY nombre`),
    proveedores: await q(`SELECT id, nombre, contacto FROM proveedor ORDER BY nombre`),
  }));
}

export async function POST(req: Request) {
  return conEspacio(async ({ q, espacio }) => {
    await verificarLimite(q, "categoria", espacio.max_categorias, "categorías");
    const nombre = validarNombre((await cuerpo(req)).nombre);
    const [c] = await q(`INSERT INTO categoria (nombre) VALUES ($1) RETURNING id, nombre`, [nombre]);
    return { categoria: c };
  });
}
