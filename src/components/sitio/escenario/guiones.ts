import type { Director } from "./director";
import type { Guion } from "./Escenario";

/**
 * Guiones de las escenas de la presentación. Cada guion maneja la demo real (con datos simulados)
 * y mueve la cámara. d.capitulo(n) marca el inicio de cada capítulo del reproductor.
 */

const entrada = (el: HTMLElement) => el as HTMLInputElement;

async function abrirModulo(d: Director, menu: string, item: string) {
  await d.clic(await d.buscar(`nav button[title="${menu}"]`));
  await d.clic(await d.buscar(".sw-menu-item", item));
  await d.esperar(450);
}

async function agregarPorCodigo(d: Director, codigos: string[]) {
  const cod = entrada(await d.buscar('input[title="Código del producto a vender"]'));
  for (const c of codigos) {
    await d.escribir(cod, c, { velocidad: 70 });
    await d.tecla(cod, "Enter");
    await d.esperar(350);
  }
}

async function cobrarConDolaresYPunto(d: Director, dolares: string, zoom = 1.3) {
  const pago = await d.dialogo();
  await d.camaraA({ el: pago.firstElementChild as HTMLElement, zoom, rx: 0, ry: 0 });
  await d.escribir(entrada(await d.buscar("input[data-foco]", undefined, pago)), dolares);
  await d.clic(await d.buscar('button[title="Completar el monto faltante por punto de venta"]', undefined, pago));
  await d.esperar(500);
  await d.clic(await d.buscar('button[title="Confirmar pago"]', undefined, pago));
  await d.esperar(500);
}

/* ---------- Portada: una venta completa, con la cámara inclinada al inicio ---------- */
export const guionPortada: Guion = async (d) => {
  d.encuadre(240, 0); // el foco queda a la derecha: el texto ocupa la izquierda
  await d.vistaGeneral({ zoom: 0.94, rx: 9, ry: -18 }, 0);
  d.capitulo(0);
  await d.vistaGeneral({ zoom: 1, rx: 4, ry: -9 }, 1800);
  await abrirModulo(d, "facturacion", "Nueva factura");

  const cli = entrada(await d.buscar('input[title="Cédula del cliente para la factura"]'));
  await d.camaraA({ el: cli, zoom: 1.55, rx: 2, ry: -4 });
  await d.escribir(cli, "12345678");
  await d.tecla(cli, "Enter");

  const cod = await d.buscar('input[title="Código del producto a vender"]');
  await d.camaraA({ el: cod, zoom: 1.45, rx: 0, ry: 0 });
  await agregarPorCodigo(d, ["PWB02", "CAB01", "AUD01"]);

  await d.camaraA({ el: await d.buscar(".sw-tabla-marco"), zoom: 1.2, rx: 3, ry: 5 }, 1300);
  await d.esperar(500);
  const total = (await d.buscar(".monoespaciado")).parentElement as HTMLElement;
  await d.camaraA({ el: total, zoom: 1.9, rx: 0, ry: 0 }, 1300);
  await d.esperar(700);

  await d.clic(await d.buscar("button", "Facturar"));
  await cobrarConDolaresYPunto(d, "20", 1.25);

  const msg = await d.dialogo();
  await d.clic(await d.buscar("button", "Yes", msg));
  await d.esperar(500);
  const visor = await d.dialogo();
  await d.camaraA({ el: visor.firstElementChild as HTMLElement, zoom: 1.05, rx: 0, ry: 0 }, 1200);
  await d.esperar(3200);
  await d.clic(await d.buscar('button[aria-label="Cerrar"]', undefined, visor));
  d.ocultarCursor();
  await d.vistaGeneral({ zoom: 0.94, rx: 9, ry: -18 }, 1800);
};

/* ---------- Facturación: búsqueda, cliente nuevo y cobro ---------- */
export const capitulosFacturacion = ["Buscar producto", "Cliente nuevo", "Cobrar"];
export const guionFacturacion: Guion = async (d) => {
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: 10 }, 0);
  await abrirModulo(d, "facturacion", "Nueva factura");

  d.capitulo(0);
  await d.camaraA({ el: await d.buscar('button[title="Agregar un articulo a la factura"]'), zoom: 1.4, rx: 0, ry: 0 });
  await d.clic(await d.buscar('button[title="Agregar un articulo a la factura"]'));
  const busqueda = await d.dialogo();
  await d.camaraA({ el: busqueda.firstElementChild as HTMLElement, zoom: 1.35 });
  await d.escribir(entrada(await d.buscar("input[data-foco]", undefined, busqueda)), "power");
  await d.esperar(400);
  const filas = busqueda.querySelectorAll<HTMLElement>("tbody tr");
  await d.clic(filas[1] ?? filas[0], { dx: 0.3 });
  await d.clic(await d.buscar("button", "Aceptar", busqueda));
  await agregarPorCodigo(d, ["CAB01"]);

  d.capitulo(1);
  const cli = entrada(await d.buscar('input[title="Cédula del cliente para la factura"]'));
  await d.camaraA({ el: cli, zoom: 1.5 });
  await d.escribir(cli, "27111222");
  await d.tecla(cli, "Enter");
  const registro = await d.dialogo();
  await d.camaraA({ el: registro.firstElementChild as HTMLElement, zoom: 1.45 });
  const campos = registro.querySelectorAll<HTMLInputElement>("input.sw-campo");
  await d.escribir(campos[0], "CARLOS");
  await d.escribir(campos[1], "MENDOZA");
  await d.escribir(campos[4], "0414-5550000");
  await d.clic(await d.buscar("button", "Aceptar", registro));
  await d.camaraA({ el: cli, zoom: 1.45 });
  await d.esperar(900);

  d.capitulo(2);
  await d.vistaGeneral({ zoom: 1, rx: 0, ry: 0 }, 900);
  await d.clic(await d.buscar("button", "Facturar"));
  await cobrarConDolaresYPunto(d, "15");
  const msg = await d.dialogo();
  await d.clic(await d.buscar("button", "No", msg));
  d.ocultarCursor();
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: 10 }, 1500);
};

/* ---------- Ventas: búsqueda del día, detalle y pagos ---------- */
export const capitulosVentas = ["Ventas del día", "Detalle", "Pagos recibidos"];
export const guionVentas: Guion = async (d) => {
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: -10 }, 0);
  await abrirModulo(d, "ventas", "Ventas");

  d.capitulo(0);
  const buscar = await d.buscar("button[type=submit]", "Buscar");
  await d.camaraA({ el: buscar, zoom: 1.5, rx: 0, ry: 0 });
  await d.clic(buscar);
  await d.esperar(500);
  await d.camaraA({ el: await d.buscar("span", "Total en ventas:"), zoom: 1.6, ox: -60 }, 1200);
  await d.esperar(800);

  d.capitulo(1);
  await d.vistaGeneral({ zoom: 1.05, rx: 2, ry: 0 }, 900);
  const filas = d.lienzo.querySelectorAll<HTMLElement>(".sw-tabla tbody tr");
  await d.clic(filas[2] ?? filas[0], { dx: 0.3 });
  await d.camaraA({ el: await d.buscar("div", "Detalle de la venta"), zoom: 1.55, ox: -260, oy: -40 }, 1200);
  await d.esperar(1200);

  d.capitulo(2);
  await d.clic(await d.buscar('button[title="Pagos realizados"]'));
  const pagos = await d.dialogo();
  await d.camaraA({ el: pagos.firstElementChild as HTMLElement, zoom: 1.15 });
  await d.clic(await d.buscar("button", "Ver todos", pagos));
  await d.esperar(600);
  await d.camaraA({ el: await d.buscar("div", /^Total recibido/, pagos), zoom: 1.7, ox: -120 }, 1200);
  await d.esperar(1500);
  await d.clic(await d.buscar("button", "Cerrar", pagos));
  d.ocultarCursor();
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: -10 }, 1500);
};

/* ---------- Inventario: búsqueda, cambio de precio y lista actualizada ---------- */
export const capitulosInventario = ["Buscar", "Cambiar precio", "Lista al día"];
export const guionInventario: Guion = async (d) => {
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: 10 }, 0);
  await abrirModulo(d, "inventario", "Inventario");

  d.capitulo(0);
  const busq = entrada(await d.buscar('input[data-k="art-busqueda"]'));
  await d.camaraA({ el: busq, zoom: 1.5, rx: 0, ry: 0 });
  await d.escribir(busq, "cargador");
  await d.camaraA({ el: await d.buscar(".sw-tabla-marco"), zoom: 1.25, oy: 120 }, 1200);
  await d.esperar(900);

  d.capitulo(1);
  const fila = await d.buscar(".sw-tabla tbody tr", /CAR03/);
  await d.clic(fila, { dx: 0.3, doble: true });
  const precio = entrada(await d.buscar('input[data-k="p1d"]'));
  await d.camaraA({ el: precio, zoom: 1.6, ox: -80 });
  await d.escribir(precio, "13.5");
  await d.esperar(500);
  await d.camaraA({ el: await d.buscar("span", /^Ganancia p-1/), zoom: 1.7, ox: 80 }, 1000);
  await d.clic(await d.buscar("button", "Guardar"));
  const msg = await d.dialogo();
  await d.esperar(600);
  await d.clic(await d.buscar("button", "OK", msg));

  d.capitulo(2);
  await d.clic(await d.buscar("button.sw-tab", "Lista"));
  await d.esperar(500);
  await d.camaraA({ el: await d.buscar(".sw-tabla tbody tr", /CAR03/), zoom: 1.5, ox: -40 }, 1200);
  await d.esperar(1400);
  d.ocultarCursor();
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: 10 }, 1500);
};

/* ---------- Cuentas por cobrar: deudores, abono y cuenta saldada ---------- */
export const capitulosCxc = ["Deudores", "Registrar abono", "Cuenta saldada"];
export const guionCxc: Guion = async (d) => {
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: -10 }, 0);
  await abrirModulo(d, "Despacho y Sucursales", "Cuentas por cobrar");

  d.capitulo(0);
  await d.camaraA({ el: await d.buscar(".sw-tabla-marco"), zoom: 1.2, rx: 0, ry: 0 }, 1200);
  await d.clic(await d.buscar("label.sw-check", "Pendientes"));
  await d.esperar(900);

  d.capitulo(1);
  await d.clic(await d.buscar(".sw-tabla tbody tr", /INVERSIONES DEMO/), { dx: 0.4 });
  const monto = entrada(await d.buscar('input[data-k="cxc-dolar"]'));
  await d.camaraA({ el: monto, zoom: 1.6, ox: -120 });
  await d.escribir(monto, "60");
  await d.escribir(entrada(await d.buscar('input[data-k="cxc-ref"]')), "0154872");
  await d.clic(await d.buscar('button[data-k="cxc-agregar"]'));

  d.capitulo(2);
  const msg = await d.dialogo();
  await d.esperar(900);
  await d.clic(await d.buscar("button", "OK", msg));
  await d.camaraA({ el: await d.buscar("span", "Total para cobrar"), zoom: 1.6, ox: -60, oy: -20 }, 1200);
  await d.esperar(1500);
  d.ocultarCursor();
  await d.vistaGeneral({ zoom: 0.96, rx: 6, ry: -10 }, 1500);
};
