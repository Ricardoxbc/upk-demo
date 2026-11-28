import Link from "next/link";
import type { ReactNode } from "react";
import BuscadorManual from "./BuscadorManual";
import IndiceManual, { type ItemIndice } from "./IndiceManual";
import { iconUrl, type NombreIcono } from "./iconos";

/* ---------- Piezas de contenido ---------- */

/** Botón o menú de la app citado en el texto, con su icono real si lo tiene. */
const Ui = ({ icon, children }: { icon?: NombreIcono; children: ReactNode }) => (
  <span className="ui">{icon && <img src={iconUrl(icon)} alt="" />}{children}</span>
);
const K = ({ children }: { children: ReactNode }) => <kbd>{children}</kbd>;

function Callout({ kind, title, children }: { kind?: "warn" | "ok"; title: string; children: ReactNode }) {
  const icon = kind === "warn" ? "⚠️" : kind === "ok" ? "✅" : "💡";
  return (
    <div className={`callout${kind ? ` ${kind}` : ""}`}>
      <span className="ic">{icon}</span>
      <div><b className="t">{title}</b>{children}</div>
    </div>
  );
}

/** Tema del manual. `claves`: sinónimos que el buscador también reconoce. */
function Topic({ id, icon, title, intro, claves, children }: {
  id: string; icon: NombreIcono; title: string; intro: string; claves?: string; children: ReactNode;
}) {
  return (
    <section className="topic" id={id} data-claves={claves}>
      <h2><img src={iconUrl(icon)} alt="" />{title}</h2>
      <p className="intro">{intro}</p>
      {children}
    </section>
  );
}

const H3 = ({ id, claves, children }: { id: string; claves?: string; children: ReactNode }) => (
  <h3 id={id} data-claves={claves}>{children}</h3>
);

function Faq({ id, q, claves, children }: { id: string; q: string; claves?: string; children: ReactNode }) {
  return (
    <details className="faq" id={id} data-claves={claves}>
      <summary>{q}</summary>
      <p>{children}</p>
    </details>
  );
}

const TOPICS: [string, NombreIcono, string, string][] = [
  ["inicio", "exitIcon", "Primeros pasos", "Empezar"],
  ["dolar", "settingsIcon", "Dólar del día y configuración", "Empezar"],
  ["facturacion", "registerIcon", "Facturación", "Día a día"],
  ["cobro", "checkIcon", "Cobrar una factura", "Día a día"],
  ["ventas", "salesIcon", "Ventas", "Día a día"],
  ["cierre", "closingIcon", "Cierre de caja", "Día a día"],
  ["inventario", "inventoryIcon", "Inventario", "Productos"],
  ["ingresos", "stockEntryIcon", "Ingreso de mercancía", "Productos"],
  ["cxc", "debtIcon", "Cuentas por cobrar", "Clientes y créditos"],
  ["clientes", "clientsIcon", "Clientes", "Clientes y créditos"],
  ["usuarios", "usersIcon", "Usuarios y permisos", "Administración"],
  ["atajos", "systemIcon", "Atajos de teclado", "Ayuda"],
  ["preguntas", "billIcon", "Preguntas frecuentes", "Ayuda"],
];

const INDICE: ItemIndice[] = TOPICS.map(([id, icono, titulo, grupo]) => ({ id, icono: iconUrl(icono), titulo, grupo }));
const DESTACADOS = ["facturacion", "ventas", "inventario", "ingresos", "cxc", "preguntas"];

/** Manual de usuario de UPK (la aplicación completa, no la demo). */
export default function Manual() {
  return (
    <div className="sitio">
      <div className="mlayout">
        <IndiceManual items={INDICE} />
        <main className="mcontent">
          <header className="mhead">
            <Link className="mvolver" href="/"><i>UPK</i> Sistema administrativo</Link>
            <h1>Manual de usuario</h1>
            <p>Lo esencial para trabajar con UPK todos los días. Escribe lo que necesitas hacer o elige un tema.</p>
            <BuscadorManual />
            <div className="cards">
              {TOPICS.filter(([id]) => DESTACADOS.includes(id)).map(([id, icon, title]) => (
                <a key={id} href={`#${id}`}><img src={iconUrl(icon)} alt="" />{title}</a>
              ))}
            </div>
            <p className="mdemo">¿Quieres practicar sin miedo a equivocarte? Usa la <a href="/demo">demo con datos de ejemplo</a>.</p>
          </header>

          <Topic id="inicio" icon="exitIcon" title="Primeros pasos" intro="Cómo entrar al sistema y orientarte en la ventana principal."
            claves="entrar ingresar login sesion acceso abrir inicio menu ventana principal">
            <H3 id="inicio-sesion" claves="entrar ingresar login cedula clave contraseña">Iniciar sesión</H3>
            <ol className="steps">
              <li>Abre UPK desde su acceso directo. El lanzador comprueba si hay una versión nueva y la instala sola antes de abrir.</li>
              <li>Escribe tu <b>Cédula</b> y tu <b>Contraseña</b> y pulsa <K>Enter</K> o la flecha azul.</li>
              <li>Si aparece un triángulo amarillo junto a la contraseña, tienes las mayúsculas activadas.</li>
            </ol>
            <Callout kind="warn" title="«Antes de ingresar el administrador debe actualizar el dólar»">
              Los usuarios normales no pueden entrar hasta que un administrador registre la tasa del día. Ver <a href="#dolar">Dólar del día</a>.
            </Callout>
            <H3 id="inicio-ventana" claves="menu iconos barra escritorio ventanas modulos">La ventana principal</H3>
            <p>Arriba está la barra de iconos; cada uno abre un menú. Las ventanas de trabajo se abren dentro del escritorio y puedes tener varias a la vez (por ejemplo Facturación y Ventas).</p>
            <div className="grid2">
              {([
                ["registerIcon", "Facturación", "Nueva factura, cierre de caja."],
                ["clientsIcon", "Clientes", "Registro y límites de crédito."],
                ["usersIcon", "Usuarios", "Cuentas, roles y permisos."],
                ["salesIcon", "Ventas", "Ventas realizadas y bancos."],
                ["inventoryIcon", "Inventario", "Artículos y reporte de inventario."],
                ["providersIcon", "Proveedores", "Datos de tus proveedores."],
                ["settingsIcon", "Configuración", "Dólar, IVA, datos de factura, respaldo."],
                ["dispatchIcon", "Despacho y Sucursales", "Sucursales y cuentas por cobrar."],
                ["payablesIcon", "Cuentas por pagar", "Deudas con proveedores."],
                ["exitIcon", "Salir", "Cambiar de usuario o cerrar."],
              ] as [NombreIcono, string, string][]).map(([icon, t, d]) => (
                <div className="mini" key={t}><b><img src={iconUrl(icon)} alt="" />{t}</b><span>{d}</span></div>
              ))}
            </div>
            <p>En la barra inferior verás la <b>cuenta</b> con la que trabajas y su <b>rol</b> (administrador o normal).</p>
          </Topic>

          <Topic id="dolar" icon="settingsIcon" title="Dólar del día y configuración" intro="La tasa del dólar es la base de todos los precios en bolívares. Actualízala cada día antes de vender."
            claves="tasa cambio bcv divisa precio dolar actualizar configuracion sistema">
            <H3 id="dolar-actualizar" claves="tasa cambio bcv actualizar dolar dia">Actualizar la tasa</H3>
            <ol className="steps">
              <li>Abre <Ui icon="settingsIcon">Configuración</Ui> → <Ui icon="systemIcon">Configuración del sistema</Ui> (solo administradores).</li>
              <li>En la pestaña <b>Generales</b>, escribe el nuevo valor en <b>Dólar de sistema</b>. Debajo verás cómo queda 1 $.</li>
              <li>Pulsa <Ui>Guardar</Ui>. Los productos marcados como <b>Relativo al dólar</b> recalculan su precio en bolívares al momento.</li>
            </ol>
            <H3 id="dolar-generales" claves="iva impuesto rif empresa nombre direccion telefono factura encabezado incentivo">Otros datos de la pestaña Generales</H3>
            <ul>
              <li><b>Valor del impuesto</b>: el IVA en decimales (16 % se escribe <code>0.16</code>).</li>
              <li><b>Nombre para facturas, Dirección, Teléfono y Rif</b>: aparecen en la cabecera de cada factura.</li>
              <li><b>Información</b> e <b>Info factura</b>: textos libres que se imprimen en las facturas (por ejemplo, «Gracias por su compra»).</li>
              <li><b>Incentivos %</b>: porcentaje de bonificación sobre las ventas de los empleados.</li>
            </ul>
          </Topic>

          <Topic id="facturacion" icon="registerIcon" title="Facturación" intro="Crear una factura: elegir el cliente, agregar productos y cobrar."
            claves="factura vender venta caja facturar nota entrega">
            <H3 id="facturacion-crear" claves="nueva factura vender agregar producto codigo barras escanear cliente">Crear una factura</H3>
            <ol className="steps">
              <li>Abre <Ui icon="registerIcon">Facturación</Ui> → <Ui icon="addIcon">Nueva factura</Ui> (<K>Ctrl</K>+<K>N</K>).</li>
              <li><b>Cliente</b>: escribe la cédula o RIF y pulsa <K>Enter</K>. Si no existe, se abre <b>Registrar Cliente</b>: completa Nombre, Apellido e Identificación (V-, E- o J-) y acepta. Si dejas el campo vacío, la venta va al cliente genérico.</li>
              <li><b>Código</b>: escanea o escribe el código del producto y pulsa <K>Enter</K>. Con <b>Aumentar cantidad siempre en uno</b> marcado, cada lectura suma 1.</li>
              <li>¿No recuerdas el código? Pulsa el <Ui icon="addIcon">+</Ui> junto al campo: se abre la <b>Búsqueda</b>, donde puedes buscar por nombre o categoría y marcar <b>Solo disponible</b> para ver solo productos con existencia.</li>
              <li>Revisa los totales del panel oscuro (bolívares y dólares) y pulsa <Ui>Facturar</Ui> (<K>F12</K>) para cobrar.</li>
            </ol>
            <H3 id="facturacion-corregir" claves="quitar remover eliminar producto cancelar vaciar precio alternativo cantidad">Corregir la factura</H3>
            <ul>
              <li>Selecciona una fila y pulsa <Ui>Remover</Ui> para quitar ese producto.</li>
              <li><Ui>Cancelar factura</Ui> (<K>Ctrl</K>+<K>W</K>) vacía la factura para empezar otra.</li>
              <li><b>Repetir productos</b> permite que el mismo producto aparezca en varias líneas; desmarcado, suma en su línea.</li>
              <li><b>Precio alternativo</b> (<K>F1</K>) cobra con el precio 2 o 3 del producto.</li>
            </ul>
            <H3 id="facturacion-guardar" claves="guardar pendiente esperar retomar despues facturas guardadas">Guardar una factura para después</H3>
            <p>Si el cliente aún no paga, pulsa <Ui>Guardar factura</Ui>. Para retomarla usa <Ui>facturas guardadas</Ui>, elige la factura y pulsa <Ui>Seleccionar</Ui>: vuelve a la pantalla y desaparece de la lista.</p>
            <H3 id="facturacion-formato" claves="imprimir pdf ticket tickera a4 dolares formato ultima factura">Formato e impresión</H3>
            <p>Antes de facturar elige <b>Bs.</b>, <b>$.</b> o <b>A4</b>. Con <b>Imprimir directo</b> se imprime sin mostrar la vista previa; la lupa azul muestra la última factura.</p>
          </Topic>

          <Topic id="cobro" icon="checkIcon" title="Cobrar una factura" intro="La ventana Pago acepta varios métodos a la vez y te dice cuánto falta."
            claves="pago pagar cobrar metodos efectivo punto venta zelle transferencia biopago usdt dolares vuelto">
            <H3 id="cobro-pasos" claves="pago mixto efectivo punto zelle transferencia biopago usdt dolares">Registrar el pago</H3>
            <ol className="steps">
              <li>Escribe lo que entrega el cliente en cada método: <b>Dólar</b>, <b>Bs.</b> (efectivo), <b>biopago</b>, <b>Zelle</b> (con su referencia), <b>Dólar usdt</b>, <b>Punto de venta</b> o <b>Transferencias</b> (botón <Ui icon="addIcon">+</Ui>, una línea por banco).</li>
              <li>Mira <b>Dinero acumulado / faltante</b>: el número entre paréntesis es lo que falta (negativo) o sobra.</li>
              <li>Para cobrar el resto por punto, pulsa el <Ui icon="linkIcon">enlace</Ui>: completa el monto faltante automáticamente. Elige el punto y anota lote y referencia.</li>
              <li>Si das vuelto en bolívares, escríbelo en <b>Cambio Bs.</b></li>
              <li>Cuando el pago cubre el total se habilita el <Ui icon="checkIcon">botón verde</Ui>: púlsalo. Luego puedes ver o imprimir la factura.</li>
            </ol>
            <H3 id="cobro-credito" claves="credito fiado excepcion deuda pago incompleto">Crédito y excepción de pago</H3>
            <Callout kind="warn" title="Úsalos con cuidado">
              <b>Credito</b> deja la venta como cuenta por cobrar (ver <a href="#cxc">Cuentas por cobrar</a>). <b>Excepción de pago</b> registra la venta aunque el pago no esté completo: úsala solo cuando el administrador lo autorice.
            </Callout>
          </Topic>

          <Topic id="ventas" icon="salesIcon" title="Ventas" intro="Consultar lo vendido, reimprimir facturas y hacer devoluciones."
            claves="ventas realizadas historial reporte vendido consultar">
            <H3 id="ventas-buscar" claves="buscar filtrar fecha vendedor total ganancia reporte dia">Buscar ventas</H3>
            <ol className="steps">
              <li>Abre <Ui icon="salesIcon">Ventas</Ui> → <Ui icon="searchSaleIcon">Ventas</Ui>.</li>
              <li>En <b>Filtrar facturas</b> elige el <b>Rango de fechas</b> y, si quieres, el número, el cliente, el método de <b>Pagos</b> o el <b>Vendedor</b>.</li>
              <li>Pulsa <Ui>Buscar</Ui>. A la derecha verás el <b>Total en ventas</b>, la <b>Ganancia total</b>, el IVA, incentivos y comisiones.</li>
              <li>Haz clic en una venta para ver su <b>Detalle</b> (productos, subtotal, IVA, descuento y total).</li>
            </ol>
            <H3 id="ventas-reimprimir" claves="reimprimir imprimir copia factura pdf">Reimprimir una factura</H3>
            <p>Con la venta seleccionada elige <b>B</b>, <b>$</b> o <b>A4</b> y pulsa <Ui>Imprimir</Ui>.</p>
            <H3 id="ventas-pagos" claves="pagos realizados metodos cuanto entro efectivo punto abonos">Pagos realizados</H3>
            <p>El icono <Ui icon="paymentsIcon">bolsa verde</Ui> muestra cómo se cobró cada venta y la suma por método (efectivo, dólares, punto, Zelle, transferencias…). Marca <b>Incluir Abonos</b> para sumar también los abonos de créditos.</p>
            <H3 id="ventas-devolucion" claves="devolucion anular eliminar borrar cancelar devolver reversar venta">Devolución de una venta</H3>
            <ol className="steps">
              <li>Selecciona la venta y pulsa la <Ui icon="trashIcon">papelera roja</Ui>, o clic derecho → <b>Hacer devolucion de la venta</b>.</li>
              <li>Confirma. Los productos regresan al inventario y la venta deja de contar en los totales.</li>
            </ol>
            <Callout kind="warn" title="Requiere autorización">Si tu usuario no tiene permiso para devoluciones, el sistema pide una clave de autorización.</Callout>
          </Topic>

          <Topic id="cierre" icon="closingIcon" title="Cierre de caja" intro="Resumen de lo cobrado en el día."
            claves="cierre caja cuadre final dia arqueo">
            <ol className="steps">
              <li>Abre <Ui icon="registerIcon">Facturación</Ui> → <Ui icon="closingIcon">Cierre</Ui>.</li>
              <li>Busca el cierre por día y elige verlo en <b>Bs</b> o en <b>$</b>. Usa <b>Cierre detallado</b> para ver cada movimiento.</li>
            </ol>
            <Callout title="Los abonos no están en el cierre">El cierre no incluye los abonos de ventas a crédito; consúltalos en Ventas → Pagos realizados con «Incluir Abonos».</Callout>
          </Topic>

          <Topic id="inventario" icon="inventoryIcon" title="Inventario" intro="Productos, precios, categorías y existencias."
            claves="productos articulos stock existencia mercancia almacen">
            <H3 id="inventario-lista" claves="lista buscar producto rojo amarillo stock minimo existencia">Lista de artículos</H3>
            <p>En <Ui icon="inventoryIcon">Inventario</Ui> → <Ui icon="productsIcon">Inventario</Ui>, pestaña <b>Lista</b>, busca por código, descripción o categoría. <b>Entero</b> muestra productos por unidad y <b>Decimal</b> los que se venden por peso.</p>
            <div className="grid2">
              <div className="mini" style={{ background: "#ffecec" }}><b>Fila roja</b><span>Existencia igual o menor al stock mínimo.</span></div>
              <div className="mini" style={{ background: "#fffbd6" }}><b>Fila amarilla</b><span>Existencia cerca del mínimo.</span></div>
            </div>
            <p>La barra derecha resume artículos, categorías, monto total del inventario, gasto y ganancia aproximada de la búsqueda actual.</p>
            <H3 id="inventario-agregar" claves="nuevo producto crear agregar modificar editar cambiar precio costo ganancia iva relativo dolar">Agregar o modificar un artículo</H3>
            <ol className="steps">
              <li>Pestaña <b>Agregar/Modificar</b>: escribe el <b>Código</b> y pulsa <Ui>Buscar</Ui>. Si existe, se carga para modificarlo; si no, puedes crearlo. (También puedes hacer doble clic en un artículo de la Lista.)</li>
              <li>Completa <b>Descripción</b>, <b>Categoría</b>, <b>Proveedor</b> y <b>Stock mínimo</b>.</li>
              <li>Escribe el <b>Costo</b> y hasta tres <b>Precios</b>, en Bs. o en $: el otro valor se calcula con la tasa del día. A la derecha verás la ganancia de cada precio.</li>
              <li>Marca <b>Relativo al dólar</b> para que el precio en Bs. siga a la tasa, y <b>Cobrar IVA</b> si el producto lleva impuesto.</li>
              <li>Pulsa <Ui>Guardar</Ui>.</li>
            </ol>
            <Callout title="El stock se cambia con Ingresos">
              El campo Stock está bloqueado para evitar errores. Lo recomendable es sumar mercancía desde <a href="#ingresos">Ingresos</a>; si de verdad necesitas corregirlo, usa el botón de desbloqueo junto al campo.
            </Callout>
            <H3 id="inventario-seriales" claves="imei serial telefono celular equipo dispositivo">Teléfonos y equipos con serial (IMEI)</H3>
            <p>Marca <b>Contiene serial</b> y usa <Ui>Detalles</Ui> para ver los seriales e IMEI disponibles. Cada equipo se registra por separado (serial, IMEI 1 y 2, color y condición) y al venderlo queda marcado como vendido.</p>
            <H3 id="inventario-categorias" claves="categoria grupo clasificar familia">Categorías</H3>
            <p>En la pestaña <b>Categorias</b> escribe el nombre y pulsa <Ui>Agregar</Ui>; selecciona una para <Ui>Modificar</Ui> o <Ui>Eliminar</Ui>. No se admiten caracteres especiales.</p>
            <H3 id="inventario-importar" claves="importar csv excel masivo cargar muchos productos archivo">Importar desde archivo</H3>
            <p>Para cargar muchos productos a la vez, usa <Ui>Importar desde archivo</Ui> con un CSV separado por punto y coma: <code>CODIGO ; NOMBRE ; STOCK ; COSTO ; PRECIO ; NOMBRE CATEGORIA</code>.</p>
          </Topic>

          <Topic id="ingresos" icon="stockEntryIcon" title="Ingreso de mercancía" intro="Sumar existencias cuando llega mercancía, con su costo."
            claves="ingreso entrada compra mercancia llegada proveedor sumar stock">
            <H3 id="ingresos-pasos" claves="registrar ingreso cantidad costo confirmar averia">Registrar un ingreso</H3>
            <ol className="steps">
              <li>En Inventario abre la pestaña <b>Ingresos</b> y elige el <b>artículo a ingresar</b>.</li>
              <li>Escribe la <b>cantidad</b> y el <b>costo</b> (en dólares o bolívares). Verás el monto bruto y neto.</li>
              <li>Opcional: <b>Descontar avería</b> (porcentaje de pérdidas) o un descuento al gasto.</li>
              <li>Pulsa <Ui>Confirmar</Ui>. Para equipos con serial, se pide cada serial/IMEI.</li>
            </ol>
            <H3 id="ingresos-deuda" claves="deuda proveedor credito compra pagar despues solo guardar">Comprar a crédito al proveedor</H3>
            <p>Marca <b>Crear deuda</b> para guardar el ingreso como una deuda en dólares o bolívares: queda registrada y luego puede modificarse y pagarse. <b>Solo guardar</b> registra el ingreso sin aumentar el inventario.</p>
          </Topic>

          <Topic id="cxc" icon="debtIcon" title="Cuentas por cobrar" intro="Ventas a crédito, abonos y control de deudores."
            claves="credito fiado deuda deudores cobrar abono cxc">
            <H3 id="cxc-credito" claves="vender credito fiado limite dias permiso">Vender a crédito</H3>
            <ol className="steps">
              <li>El cliente debe tener <b>días</b> y <b>límite de crédito</b> (ver <a href="#clientes">Clientes</a>), y tu usuario el permiso <b>Crear créditos</b>.</li>
              <li>En la ventana Pago marca <b>Credito</b> y confirma. La venta queda como deuda del cliente.</li>
            </ol>
            <Callout kind="ok" title="Deudas en dólares">
              Las cuentas por cobrar se guardan en dólares: el monto en bolívares se calcula con la tasa del día en que el cliente paga.
            </Callout>
            <H3 id="cxc-abono" claves="abono abonar pago parcial cobrar deuda referencia deudores">Registrar un abono</H3>
            <ol className="steps">
              <li>Abre <Ui icon="dispatchIcon">Despacho y Sucursales</Ui> → <Ui icon="debtIcon">Cuentas por cobrar</Ui>.</li>
              <li>En <b>Lista de deudores</b> busca la cuenta (por sucursal, número o fechas; <b>Pendientes</b> muestra solo las no saldadas).</li>
              <li>Agrega el pago con su monto y referencia. El total abonado y lo que falta se actualizan al momento.</li>
            </ol>
            <p>Desde la misma ventana puedes <b>Combinar cuentas seleccionadas</b>, ver los <b>Detalles de las cuentas</b> e imprimir reportes de pagos y ganancias. Necesitas el permiso <b>Pagar créditos</b> para registrar abonos.</p>
          </Topic>

          <Topic id="clientes" icon="clientsIcon" title="Clientes" intro="Datos de tus clientes y sus condiciones de crédito."
            claves="cliente registrar cedula rif saldo limite credito">
            <ol className="steps">
              <li>Abre <Ui icon="clientsIcon">Clientes</Ui> → <Ui icon="clientsIcon">Clientes</Ui> y pulsa <Ui>Nuevo</Ui> (o busca uno existente y pulsa <Ui>Modificar</Ui>).</li>
              <li>Completa los campos con <b>*</b>: nombre, identificación (V-, E- o J-), <b>días de crédito</b> y <b>límite de crédito</b> (en dólares).</li>
              <li>Pulsa <Ui>Guardar</Ui>. El <b>Saldo $</b> muestra el dinero a favor del cliente.</li>
            </ol>
            <p>También puedes registrar clientes al vuelo desde Facturación, escribiendo una cédula que no existe.</p>
          </Topic>

          <Topic id="usuarios" icon="usersIcon" title="Usuarios y permisos" intro="Quién puede entrar y qué puede hacer."
            claves="usuario empleado vendedor cajero rol administrador permiso clave contraseña deshabilitar">
            <H3 id="usuarios-crear" claves="nuevo usuario empleado vendedor crear">Crear un usuario</H3>
            <ol className="steps">
              <li>Abre <Ui icon="usersIcon">Usuarios</Ui> → <Ui icon="userIcon">Usuarios</Ui> (solo administradores) y pulsa <Ui>Nuevo</Ui>.</li>
              <li>Completa nombre, <b>cédula</b> (será su usuario), <b>clave</b>, fecha de nacimiento y <b>Rol</b>.</li>
              <li>Marca los permisos <b>Crear créditos</b> y <b>Pagar créditos</b> si corresponde, deja <b>Habilitar</b> marcado y pulsa <Ui>Guardar</Ui>.</li>
            </ol>
            <H3 id="usuarios-roles" claves="rol administrador normal permisos deshabilitar bloquear">Roles</H3>
            <div className="grid2">
              <div className="mini"><b>Administrador</b><span>Configuración, usuarios, devoluciones, precios y todo el sistema.</span></div>
              <div className="mini"><b>Normal</b><span>Facturar y consultar; las acciones sensibles piden autorización.</span></div>
            </div>
            <p>Para impedir el acceso de alguien sin borrar su historial, desmarca <b>Habilitar</b>.</p>
          </Topic>

          <Topic id="atajos" icon="systemIcon" title="Atajos de teclado" intro="Trabaja más rápido en Facturación."
            claves="atajos teclado teclas rapido f12 f1 ctrl">
            <table className="keys">
              <tbody>
                <tr><td><K>Ctrl</K> + <K>N</K></td><td>Nueva factura</td></tr>
                <tr><td><K>F12</K></td><td>Facturar (abrir la ventana de pago)</td></tr>
                <tr><td><K>F1</K></td><td>Alternar precio alternativo</td></tr>
                <tr><td><K>Ctrl</K> + <K>W</K></td><td>Cancelar la factura actual</td></tr>
                <tr><td><K>Enter</K></td><td>En Cliente o Código: buscar y pasar al siguiente campo</td></tr>
              </tbody>
            </table>
          </Topic>

          <Topic id="preguntas" icon="billIcon" title="Preguntas frecuentes" intro="Soluciones rápidas a lo más consultado."
            claves="ayuda problema error duda faq">
            <h3 className="faq-grupo">Acceso</h3>
            <Faq id="faq-dolar" q="No puedo entrar: dice que el administrador debe actualizar el dólar" claves="entrar acceso tasa bloqueado">
              Un administrador debe entrar y guardar el dólar del día en Configuración del sistema. Después, los demás usuarios pueden ingresar.
            </Faq>
            <Faq id="faq-clave" q="Olvidé mi contraseña" claves="clave contraseña olvide recuperar cambiar">
              Pide a un administrador que la cambie desde Usuarios. «¿Olvidaste tu contraseña?» solo funciona si tienes preguntas de seguridad registradas.
            </Faq>
            <Faq id="faq-incorrecta" q="Me sale «Cedula y/o contraseña incorrecta»" claves="error login clave mayusculas">
              Revisa que la cédula no tenga puntos ni letras y que no estén activadas las mayúsculas (verás un triángulo amarillo junto a la contraseña). Si persiste, pide al administrador que restablezca tu clave.
            </Faq>
            <Faq id="faq-deshabilitado" q="Me sale «Este usuario está deshabilitado»" claves="bloqueado acceso usuario habilitar">
              Un administrador desactivó tu cuenta. Debe abrir Usuarios, buscarte y marcar <b>Habilitar</b>.
            </Faq>

            <h3 className="faq-grupo">Facturación y cobros</h3>
            <Faq id="faq-boton-verde" q="El botón verde de la ventana Pago no se activa" claves="pago confirmar falta cobrar">
              El pago todavía no cubre el total. Revisa «Dinero acumulado / faltante» o usa el botón de enlace para completar el resto por punto de venta.
            </Faq>
            <Faq id="faq-vuelto" q="¿Cómo registro el vuelto que le doy al cliente?" claves="cambio vuelto sobra devolver dinero">
              Escribe el monto entregado en <b>Cambio Bs.</b> dentro de la ventana Pago; se descuenta del dinero acumulado.
            </Faq>
            <Faq id="faq-varias-transferencias" q="El cliente pagó con varias transferencias" claves="transferencia banco varias referencias">
              En la ventana Pago pulsa el botón + de <b>Transferencias</b> una vez por cada transferencia y elige banco, monto y referencia en cada línea.
            </Faq>
            <Faq id="faq-factura-dolares" q="¿Puedo darle al cliente la factura en dólares?" claves="factura dolares imprimir moneda">
              Sí: antes de facturar marca <b>$.</b> en «Factura». Para reimprimir una venta anterior, selecciónala en Ventas, marca <b>$</b> y pulsa Imprimir.
            </Faq>
            <Faq id="faq-no-aparece" q="Un producto no aparece en la búsqueda de Facturación" claves="buscar producto no sale existencia disponible">
              Si está marcada <b>Solo disponible</b>, los productos sin existencia se ocultan. Desmárcala o registra un ingreso de mercancía.
            </Faq>
            <Faq id="faq-anular" q="¿Cómo anulo una venta?" claves="anular devolucion eliminar borrar venta">
              Con una devolución desde Ventas (papelera roja). El inventario se restituye automáticamente.
            </Faq>
            <Faq id="faq-credito" q="No me deja vender a crédito" claves="credito fiado permiso limite">
              Tu usuario necesita el permiso <b>Crear créditos</b> y el cliente debe tener días y límite de crédito suficientes. Revísalo con un administrador.
            </Faq>

            <h3 className="faq-grupo">Inventario y precios</h3>
            <Faq id="faq-precio-cambio" q="¿Por qué cambió el precio en bolívares de un producto?" claves="precio cambio bolivares tasa relativo">
              Porque es <b>Relativo al dólar</b>: su precio en Bs. se recalcula cada vez que se actualiza la tasa. Desmarca esa opción para que tenga un precio fijo en bolívares.
            </Faq>
            <Faq id="faq-cambiar-precio" q="¿Cómo cambio el precio de un producto?" claves="modificar precio editar producto">
              En Inventario, pestaña Agregar/Modificar: busca el código, cambia el precio en Bs. o en $ y pulsa Guardar.
            </Faq>
            <Faq id="faq-rojo" q="Un producto aparece en rojo en la lista" claves="rojo stock minimo existencia baja">
              Su existencia llegó al stock mínimo. Registra un ingreso de mercancía o ajusta el stock mínimo del artículo.
            </Faq>
            <Faq id="faq-stock-bloqueado" q="No puedo escribir en el campo Stock" claves="stock bloqueado modificar existencia">
              Está bloqueado a propósito: usa la pestaña Ingresos para sumar mercancía. Si necesitas corregirlo, pulsa el botón de desbloqueo junto al campo.
            </Faq>
            <Faq id="faq-csv" q="Tengo muchos productos en Excel, ¿los cargo uno por uno?" claves="excel csv importar masivo cargar">
              No: guarda la hoja como CSV separado por punto y coma (CODIGO ; NOMBRE ; STOCK ; COSTO ; PRECIO ; NOMBRE CATEGORIA) y usa «Importar desde archivo» en Inventario.
            </Faq>

            <h3 className="faq-grupo">Programa</h3>
            <Faq id="faq-actualizar" q="¿Cómo se actualiza el programa?" claves="actualizacion version nueva instalar launcher">
              Solo: al abrir UPK, el lanzador busca la versión publicada para tu negocio, la descarga, verifica su firma y la instala. No necesitas hacer nada.
            </Faq>
            <Faq id="faq-varias-ventanas" q="¿Puedo tener Facturación y Ventas abiertas a la vez?" claves="ventanas varias modulos abiertos">
              Sí. Cada módulo se abre como una ventana dentro del escritorio; puedes minimizarla, restaurarla o cerrarla con los botones de su barra de título.
            </Faq>
          </Topic>
        </main>
      </div>
    </div>
  );
}
