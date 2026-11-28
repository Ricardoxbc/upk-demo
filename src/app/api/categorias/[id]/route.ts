import { conEspacio, cuerpo, ErrorUsuario } from "@/lib/api";
import { validarNombreCategoria as validarNombre } from "@/lib/validacion";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q }) => {
    const nombre = validarNombre((await cuerpo(req)).nombre);
    const r = await q(`UPDATE categoria SET nombre=$2 WHERE id=$1 RETURNING id, nombre`, [id, nombre]);
    if (!r.length) throw new ErrorUsuario("La categoria ya no existe", 404);
    return { categoria: r[0] };
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q }) => {
    const [{ c }] = await q<{ c: number }>(`SELECT count(*)::int c FROM producto WHERE categoria_id=$1`, [id]);
    if (c > 0) throw new ErrorUsuario(`No se puede eliminar: ${c} artículo(s) usan esta categoria`);
    await q(`DELETE FROM categoria WHERE id=$1`, [id]);
    return { ok: true };
  });
}
