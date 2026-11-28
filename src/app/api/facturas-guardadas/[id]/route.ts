import { conEspacio } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q, sesion }) => {
    await q(`DELETE FROM factura_guardada WHERE id=$1 AND empleado_id=$2`, [id, sesion.empleadoId]);
    return { ok: true };
  });
}
