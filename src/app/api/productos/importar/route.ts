import { conEspacio, ErrorUsuario, n } from "@/lib/api";

/**
 * Importar desde archivo: CSV con formato CODIGO ; NOMBRE ; STOCK ; COSTO ; PRECIO ; NOMBRE CATEGORIA
 * (costo y precio en dólares). Crea las categorías que falten y actualiza los códigos existentes.
 */
export async function POST(req: Request) {
  return conEspacio(async ({ q, espacio }) => {
    const texto = (await req.text()).slice(0, 300_000);
    const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) throw new ErrorUsuario("El archivo está vacío");
    const [cfg] = await q<{ dolar: number }>(`SELECT dolar FROM config WHERE id=1`);
    const [prov] = await q<{ id: number }>(`SELECT id FROM proveedor ORDER BY id LIMIT 1`);
    if (!prov) throw new ErrorUsuario("No hay proveedores registrados");
    let [{ c: total }] = await q<{ c: number }>(`SELECT count(*)::int c FROM producto`);
    let [{ c: totalCat }] = await q<{ c: number }>(`SELECT count(*)::int c FROM categoria`);
    let creados = 0, actualizados = 0, omitidos = 0;

    for (const linea of lineas) {
      const col = linea.split(";").map((x) => x.trim().replace(/^"|"$/g, ""));
      if (col.length < 6 || /^codigo$/i.test(col[0])) { omitidos++; continue; }
      const [codigo, nombre, stock, costo, precio, categoria] = col;
      if (!codigo || !nombre || /['"!{%#$/?]/.test(codigo + nombre)) { omitidos++; continue; }
      const catNombre = (categoria || "GENERAL").toUpperCase().slice(0, 30);
      let [cat] = await q<{ id: number }>(`SELECT id FROM categoria WHERE nombre=$1`, [catNombre]);
      if (!cat) {
        if (totalCat >= espacio.max_categorias) { omitidos++; continue; }
        [cat] = await q<{ id: number }>(`INSERT INTO categoria (nombre) VALUES ($1) RETURNING id`, [catNombre]);
        totalCat++;
      }
      const [existe] = await q<{ id: number }>(`SELECT id FROM producto WHERE lower(codigo)=lower($1)`, [codigo]);
      const vals = [codigo.toUpperCase().slice(0, 60), nombre.toUpperCase().slice(0, 150), Math.max(0, Math.trunc(n(stock))),
        n(costo), n(costo) * cfg.dolar, n(precio), n(precio) * cfg.dolar, cat.id];
      if (existe) {
        await q(`UPDATE producto SET codigo=$1, descripcion=$2, stock=$3, precio_compra_dolar=$4, precio_compra=$5,
                   precio_dolar=$6, precio=$7, categoria_id=$8 WHERE id=$9 AND NOT es_serializado`, [...vals, existe.id]);
        actualizados++;
      } else {
        if (total >= espacio.max_productos) { omitidos++; continue; }
        await q(`INSERT INTO producto (codigo, descripcion, stock, precio_compra_dolar, precio_compra, precio_dolar, precio,
                   categoria_id, proveedor_id, precio_por_dolar) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true)`, [...vals, prov.id]);
        total++;
        creados++;
      }
    }
    return { creados, actualizados, omitidos };
  });
}
