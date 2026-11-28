/** Iconos originales de UPK (public/img) usados en la presentación y el manual. */
const RUTAS = {
  registerIcon: "_48/registradora color.png",
  clientsIcon: "_48/persona color.png",
  usersIcon: "_48/persona 2 color.png",
  salesIcon: "_48/sales color.png",
  inventoryIcon: "_48/caja color.png",
  providersIcon: "_48/provider color.png",
  settingsIcon: "_48/config color.png",
  dispatchIcon: "_48/cajas color.png",
  payablesIcon: "_48/factura color.png",
  exitIcon: "_48/salida derecha color.png",
  checkIcon: "_48/check.png",
  addIcon: "_24/add.png",
  searchSaleIcon: "_24/search sale.png",
  productsIcon: "_24/products.png",
  categoryIcon: "_24/category.png",
  paymentsIcon: "_24/money green.png",
  debtIcon: "_24/debt.png",
  closingIcon: "_24/abaco.png",
  billIcon: "_24/bill.png",
  systemIcon: "_24/system config.png",
  stockEntryIcon: "_24/report products.png",
  trashIcon: "_24/trash red.png",
  linkIcon: "_24/enlace.png",
  userIcon: "_24/user cog.png",
} as const;

export type NombreIcono = keyof typeof RUTAS;

export function iconUrl(nombre: NombreIcono): string {
  return "/img/" + RUTAS[nombre].split("/").map(encodeURIComponent).join("/");
}

/** Para el motor de escenas (JS): resuelve un nombre sin tipado estricto. */
export function iconUrlLibre(nombre: string): string {
  return nombre in RUTAS ? iconUrl(nombre as NombreIcono) : "";
}
