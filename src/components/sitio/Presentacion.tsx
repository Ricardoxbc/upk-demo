import type { ReactNode } from 'react'
import Escenario from './escenario/Escenario'
import type { NombreEscena } from './escenario/escenas'
import { iconUrl, type NombreIcono } from './iconos'

function Feature(props: {
  id: string; icon: NombreIcono; kicker: string; title: ReactNode; text: string; points: string[]; flip?: boolean; escena: NombreEscena
}) {
  return (
    <section className={`feature${props.flip ? ' flip' : ''}`} id={props.id}>
      <div className="wrap">
        <div className="copy">
          <div className="kicker"><img src={iconUrl(props.icon)} alt="" />{props.kicker}</div>
          <h2>{props.title}</h2>
          <p>{props.text}</p>
          <ul className="checks">{props.points.map((p) => <li key={p}>{p}</li>)}</ul>
          <a className="btn line" href={`/manual#${props.id}`}>Cómo se usa →</a>
        </div>
        <Escenario escena={props.escena} variante="seccion" etiqueta={`Demostración: ${props.kicker}`} />
      </div>
    </section>
  )
}

const DEMO = '/demo'

/** Página de presentación de UPK (/). */
export default function Presentacion() {
  return (
    <div className="sitio">
      <section className="hero">
        <div className="hero-escena">
          <Escenario escena="portada" variante="portada" etiqueta="Demostración de una venta en UPK" />
        </div>
        <div className="wrap hero-texto">
          <div>
            <h1>Tu negocio, <em>facturando en segundos</em> y en dos monedas.</h1>
            <p className="lead">Factura, controla tu inventario, sigue cada venta y cobra a crédito sin perder la cuenta.
              Bolívares y dólares a la tasa del día, en una sola aplicación.</p>
            <div className="ctas">
              <a className="btn pri" href={DEMO}>Probar la demo gratis</a>
            </div>
            <div className="facts">
              <div><b>Sin calculadora</b>la app convierte por ti</div>
              <div><b>Cobra como quieras</b>efectivo, punto, Zelle, USDT…</div>
              <div><b>Factura al instante</b>en PDF, lista para imprimir</div>
            </div>
          </div>
        </div>
      </section>

      <Feature id="facturacion" icon="registerIcon" kicker="Facturación" escena="facturacion"
        title={<>Del código de barras a la factura, <em style={{ fontStyle: "normal", color: "var(--pri)" }}>sin esperas</em></>}
        text="Escanea o escribe el código, el producto entra a la factura y los totales se calculan solos en bolívares y dólares."
        points={['Clientes por cédula: si no existe, se registra en el momento', 'Cobro mixto: efectivo, punto, dólares, Zelle, transferencias, biopago y USDT',
          'El faltante se completa por punto con un clic', 'Guarda facturas para retomarlas y genera la factura en PDF']} />

      <Feature id="ventas" icon="salesIcon" kicker="Ventas" flip escena="ventas" title="Cada venta, a la vista y con su ganancia"
        text="Filtra por fecha, vendedor o método de pago y obtén al instante el total vendido, la ganancia y el detalle de cada factura."
        points={['Totales en Bs. y $ con ganancia, IVA y comisiones', 'Pagos realizados: cuánto entró por cada método', 'Reimprime cualquier factura (Bs., $ o A4)',
          'Devoluciones que regresan el inventario automáticamente']} />

      <Feature id="inventario" icon="inventoryIcon" kicker="Inventario" escena="inventario" title="Precios que siguen al dólar, stock que avisa"
        text="Los productos relativos al dólar actualizan su precio en bolívares cuando cambia la tasa. El stock bajo se marca en amarillo y rojo."
        points={['Hasta tres precios por producto y cálculo de ganancia', 'Categorías, proveedores y ubicación', 'Equipos con serial e IMEI',
          'Ingresos de mercancía y carga masiva desde CSV']} />

      <Feature id="cxc" icon="debtIcon" kicker="Cuentas por cobrar" flip escena="cxc" title="Vende a crédito sin perder la cuenta"
        text="Las deudas quedan ancladas en dólares y se cobran a la tasa del día. Registra abonos parciales y mira quién debe y cuánto."
        points={['Límite y días de crédito por cliente', 'Abonos con referencia y saldo actualizado al momento', 'Lista de deudores con totales por cobrar',
          'Combina cuentas y genera reportes']} />

      <section className="cta-final">
        <div className="wrap">
          <h2>¿Listo para verlo funcionando?</h2>
          <p>Entra a la demo con datos de ejemplo o consulta el manual paso a paso.</p>
          <div className="ctas" style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <a className="btn pri" href={DEMO}>Probar la demo</a>
          </div>
        </div>
      </section>
    </div>
  )
}
