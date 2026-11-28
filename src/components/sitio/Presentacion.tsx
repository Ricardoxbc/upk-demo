import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import Escenas from './Escenas'
import { iconUrl, type NombreIcono } from './iconos'

/** Reproductor: ventana simulada de UPK donde corre una escena animada (ver SITE_SCRIPT). */
function Player(props: { scene: string; title?: string; label?: string; children?: ReactNode }) {
  return (
    <div className="player" aria-hidden="true">
      <div className="badge"><b></b>{props.label ?? 'Demostración'}</div>
      <div className="screen" data-scene={props.scene}>
        <div className="win-bar">
          <img src={iconUrl('registerIcon')} width="14" height="14" alt="" />
          <span>{props.title ?? 'UPK · Administrativo'}</span>
          <span className="dots"><span>—</span><span>☐</span><span>✕</span></span>
        </div>
        {props.children}
        <svg className="cursor" viewBox="0 0 20 20"><path d="M3 2 L3 16 L7 12.5 L9.6 18 L12 17 L9.5 11.6 L15 11.4 Z" fill="#fff" stroke="#111" strokeWidth="1.3" strokeLinejoin="round" /></svg>
      </div>
    </div>
  )
}

const TOOLBAR: NombreIcono[] = ['registerIcon', 'clientsIcon', 'usersIcon', 'salesIcon', 'inventoryIcon', 'providersIcon', 'settingsIcon', 'dispatchIcon', 'payablesIcon', 'exitIcon']

function Toolbar() {
  return (
    <div className="toolbar">
      {TOOLBAR.map((id) => <img key={id} src={iconUrl(id)} data-k={`tb-${id}`} alt="" />)}
    </div>
  )
}

function Status() {
  return <div className="status">Cuenta: 1234 USUARIO DEMO&nbsp; - &nbsp;administrador</div>
}

/** Tabla con columnas fijas; el script agrega filas usando data-cols. */
function Table(props: { k: string; cols: string; heads: string[]; style?: CSSProperties }) {
  return (
    <div className="tbl" data-k={props.k} data-cols={props.cols} style={props.style}>
      <div className="th" style={{ gridTemplateColumns: props.cols }}>{props.heads.map((h) => <span key={h}>{h}</span>)}</div>
    </div>
  )
}

const Sk = (props: { w: string; style?: CSSProperties }) => <div className="sk" style={{ width: props.w, ...props.style }}></div>

function HeroScene() {
  return (
    <Player scene="hero" label="En vivo">
      <Toolbar />
      <div className="desk">
        <div className="frame" style={{ inset: "14px 18px" }}>
          <div className="frame-title">Panel del día</div>
          <div style={{ padding: "10px", display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "8px" }}>
            {[['Ventas de hoy', 'hVentas', '$'], ['Facturas', 'hFacturas', ''], ['Ganancia', 'hGanancia', '$']].map(([t, k, s]) => (
              <div key={k} style={{ background: "#fff", border: "1px solid #ddd", borderRadius: "6px", padding: "8px" }}>
                <div style={{ color: "#666", fontSize: "10px" }}>{t}</div>
                <div style={{ fontSize: "18px", fontWeight: "700" }} data-k={k} data-suffix={s}>0</div>
              </div>
            ))}
          </div>
          <div style={{ padding: "0 10px" }}>
            <Table k="hRows" cols="40px 70px 1fr 90px" heads={['#', 'Número', 'Cliente', 'Total']} style={{ height: "118px" }} />
          </div>
        </div>
      </div>
      <Status />
    </Player>
  )
}

function BillingScene() {
  return (
    <Player scene="billing" title="UPK · Facturacion">
      <Toolbar />
      <div className="desk">
        <div className="frame">
          <div className="frame-title">Facturacion</div>
          <div style={{ display: "flex", gap: "5px", padding: "5px", height: "86px" }}>
            <div style={{ flex: "1", border: "1px solid #ccc", position: "relative", padding: "5px" }}>
              <div className="row-f" style={{ alignItems: "center" }}><span>Cliente</span><div className="fld" data-k="cliente" style={{ width: "90px" }}></div></div>
              <div data-k="clienteBox" style={{ marginTop: "5px", height: "38px", width: "150px", border: "1px solid #ddd", background: "#f2f2f2", padding: "4px", fontSize: "10.5px" }}>
                <Sk w="70%" /><Sk w="45%" style={{ marginTop: "5px" }} />
              </div>
              <div style={{ position: "absolute", right: "6px", top: "5px", textAlign: "right", fontSize: "10px" }}>28/11/2026 09:15 a. m.<br /><b>Tasa del día: 40.00 Bs.</b></div>
              <div style={{ position: "absolute", right: "8px", bottom: "6px", display: "flex", gap: "6px", alignItems: "flex-end" }}>
                <div><div style={{ fontSize: "10px" }}>Código</div><div className="fld" data-k="codigo" style={{ width: "96px" }}></div></div>
                <div><div style={{ fontSize: "10px" }}>Cantidad:</div><div className="fld" style={{ width: "40px" }}></div></div>
              </div>
            </div>
            <div className="dark" style={{ width: "190px" }}>
              <div style={{ position: "absolute", left: "6px", top: "5px", fontSize: "10px" }}>total dólares.</div>
              <div className="green" style={{ position: "absolute", left: "6px", top: "18px", fontSize: "17px" }} data-k="totUsd">0.00 $.</div>
              <div className="green" style={{ position: "absolute", right: "6px", bottom: "3px", fontSize: "20px" }} data-k="totBs">0.00 Bs.</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "5px", padding: "0 5px 5px", flex: "1", minHeight: 0 }}>
            <div style={{ flex: "1", border: "1px solid #ccc", padding: "5px" }}>
              <Table k="items" cols="22px 54px 1fr 80px 34px 80px" heads={['#', 'Codigo', 'Descripcion', 'Precio', 'Cant', 'Total']} style={{ height: "100%" }} />
            </div>
            <div style={{ width: "190px", border: "1px solid #ccc", padding: "6px", display: "flex", flexDirection: "column", gap: "6px" }}>
              <Sk w="85%" /><Sk w="60%" /><Sk w="70%" /><Sk w="55%" /><Sk w="65%" />
              <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}><span className="ubtn">Guardar factura</span><span className="ubtn">facturas guardadas</span></div>
                <span className="ubtn blue" data-k="facturar" style={{ height: "26px", fontSize: "13px", padding: "0 14px" }}>Facturar</span>
              </div>
            </div>
          </div>
        </div>
        <div className="pop" data-k="pago" hidden style={{ left: "50%", top: "6px", width: "200px", marginLeft: "-100px", padding: "8px" }}>
          <div style={{ fontSize: "18px", color: "#555" }}>Pago</div>
          <div style={{ fontSize: "10px", marginTop: "4px" }}>Dólar <span data-k="pDolarBs"></span></div>
          <div className="fld" data-k="pDolar" style={{ width: "100%" }}></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px", marginTop: "6px" }}><Sk w="90%" /><Sk w="70%" /><Sk w="80%" /><Sk w="60%" /></div>
          <div style={{ fontSize: "10px", marginTop: "8px" }}>Punto de venta</div>
          <div className="row-f" style={{ alignItems: "center" }}><div className="fld" data-k="pPunto" style={{ flex: "1" }}></div>
            <img src={iconUrl('linkIcon')} data-k="pLink" width="18" height="18" alt="" /></div>
          <div style={{ fontSize: "10px", marginTop: "8px" }}>Dinero acumulado / faltante</div>
          <div className="row-f" style={{ alignItems: "stretch", marginTop: "2px" }}>
            <div className="fld" data-k="pAcum" style={{ flex: "1", height: "auto", padding: "3px 5px", background: "#f2f2f2" }}>0.00 Bs.</div>
            <span className="ubtn" data-k="pOk" style={{ height: "34px", width: "40px", opacity: ".45" }}><img src={iconUrl('checkIcon')} width="26" height="26" alt="" /></span>
          </div>
        </div>
      </div>
      <Status />
    </Player>
  )
}

function SalesScene() {
  return (
    <Player scene="sales" title="UPK · Ventas">
      <Toolbar />
      <div className="desk">
        <div className="frame">
          <div className="frame-title">Ventas</div>
          <div style={{ display: "flex", gap: "5px", padding: "5px", flex: "1", minHeight: 0 }}>
            <div style={{ flex: "1", display: "flex", flexDirection: "column", minWidth: 0 }}>
              <div style={{ color: "#228be6", fontWeight: "700", fontSize: "12px", marginBottom: "4px" }}>Ventas realizadas <span data-k="sRes" style={{ color: "#0a8f2e", fontWeight: "600", marginLeft: "8px" }}></span></div>
              <Table k="sRows" cols="22px 52px 1fr 1fr 96px" heads={['#', 'Numero', 'Vendedor', 'Cliente', 'Total']} style={{ flex: "1" }} />
            </div>
            <div style={{ width: "150px", display: "flex", flexDirection: "column", gap: "5px" }}>
              <div style={{ border: "1px solid #d0d0d0", padding: "6px", display: "flex", flexDirection: "column", gap: "5px" }}>
                <b style={{ color: "#228be6" }}>Filtrar facturas</b>
                <div style={{ fontSize: "10px" }}>Rango de fechas</div>
                <div className="fld" data-k="sFecha"></div>
                <div style={{ fontSize: "10px" }}>Pagos</div><div className="fld" data-k="sPago">Seleccione</div>
                <span className="ubtn blue" data-k="sBuscar">Buscar</span>
              </div>
              <div style={{ fontSize: "10px" }}>Total en ventas:</div><div className="fld" data-k="sTotal" style={{ background: "#f2f2f2" }}></div>
              <div style={{ fontSize: "10px" }}>Ganancia total</div><div className="fld" data-k="sGan" style={{ background: "#f2f2f2" }}></div>
            </div>
          </div>
          <div style={{ height: "70px", margin: "0 5px 5px", border: "1px solid #ccc", display: "flex", gap: "6px", padding: "5px" }}>
            <div style={{ width: "120px" }}><b style={{ color: "#555" }}>Detalle de la venta</b><div data-k="sDet" style={{ fontSize: "10px", marginTop: "3px" }}><Sk w="80%" /><Sk w="60%" style={{ marginTop: "4px" }} /></div></div>
            <div style={{ flex: "1", display: "flex", flexDirection: "column", gap: "3px" }}>
              <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                <img src={iconUrl('paymentsIcon')} data-k="sPagosBtn" width="18" height="18" alt="" />
                <img src={iconUrl('searchSaleIcon')} width="18" height="18" alt="" />
                <img src={iconUrl('trashIcon')} width="18" height="18" alt="" />
              </div>
              <Table k="sItems" cols="22px 60px 1fr 70px" heads={['#', 'Codigo', 'Desc', 'Total']} style={{ flex: "1" }} />
            </div>
          </div>
        </div>
        <div className="pop" data-k="sPagos" hidden style={{ right: "20px", bottom: "30px", width: "210px", padding: "8px" }}>
          <div style={{ fontSize: "15px", color: "#555", marginBottom: "6px" }}>Pagos realizados</div>
          {[['Efectivo', 'pe'], ['Punto de venta', 'pp'], ['Dólares', 'pd'], ['Zelle', 'pz']].map(([t, k]) => (
            <div key={k} style={{ display: "grid", gridTemplateColumns: "78px 1fr 60px", gap: "6px", alignItems: "center", margin: "4px 0", fontSize: "10.5px" }}>
              <span>{t}</span><div className="bar done"><i data-k={`${k}Bar`} style={{ width: 0 }}></i></div><b data-k={k} style={{ textAlign: "right" }}>0</b>
            </div>
          ))}
        </div>
      </div>
      <Status />
    </Player>
  )
}

const INVENTORY = [
  ['CAR01', 'CARGADOR PARED 20W USB-C', 'CARGADORES', 18, 8],
  ['AUD01', 'AUDIFONOS INALAMBRICOS BT', 'AUDIFONOS', 12, 12],
  ['CAR02', 'CARGADOR CARRO DOBLE USB', 'CARGADORES', 2, 5],
  ['PWB02', 'POWER BANK 20000MAH 22.5W', 'POWER BANK', 5, 25],
  ['CAB01', 'CABLE USB-C A USB-C 1M', 'CABLES', 40, 2.5],
  ['CAR03', 'CARGADOR RAPIDO 33W', 'CARGADORES', 3, 12],
  ['MEM02', 'MICRO SD 64GB CLASE 10', 'MEMORIAS', 10, 9],
] as const

function InventoryScene() {
  const cols = '22px 46px 1fr 74px 34px 112px'
  return (
    <Player scene="inventory" title="UPK · Articulos">
      <Toolbar />
      <div className="desk">
        <div className="frame">
          <div className="frame-title">Articulos</div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", padding: "4px 6px", borderBottom: "1px solid #d9d9d9", fontSize: "11px" }}>
            <span style={{ display: "flex", gap: "4px", alignItems: "center", borderBottom: "2px solid #4083c9", paddingBottom: "2px" }}><img src={iconUrl('productsIcon')} width="14" height="14" alt="" />Lista</span>
            <span style={{ display: "flex", gap: "4px", alignItems: "center" }}><img src={iconUrl('categoryIcon')} width="14" height="14" alt="" />Categorias</span>
            <span style={{ display: "flex", gap: "4px", alignItems: "center" }}><img src={iconUrl('addIcon')} width="14" height="14" alt="" />Agregar/Modificar</span>
            <span style={{ display: "flex", gap: "4px", alignItems: "center", opacity: ".6" }}><img src={iconUrl('stockEntryIcon')} width="14" height="14" alt="" />Ingresos</span>
          </div>
          <div style={{ display: "flex", gap: "6px", alignItems: "center", padding: "5px 6px" }}>
            <span>Busqueda</span><div className="fld" data-k="iBuscar" style={{ flex: "1" }}></div>
            <span className="ubtn" data-k="iDolarBtn"><img src={iconUrl('settingsIcon')} width="14" height="14" alt="" />&nbsp;Dólar: <b data-k="iTasa" style={{ marginLeft: "3px" }}>40.00</b></span>
          </div>
          <div className="tbl" data-k="iRows" data-cols={cols} style={{ margin: "0 6px 6px", flex: "1" }}>
            <div className="th" style={{ gridTemplateColumns: cols }}>{['#', 'Código', 'Descripción', 'Categoria', 'Stock', 'Precio'].map((h) => <span key={h}>{h}</span>)}</div>
            {INVENTORY.map(([c, d, cat, st, usd], i) => (
              <div key={c} className={`tr${st <= 2 ? ' red' : st <= 4 ? ' yel' : ''}`} style={{ gridTemplateColumns: cols }} data-usd={usd} data-text={`${c} ${d} ${cat}`.toLowerCase()}>
                <span>{String(i + 1).padStart(2, '0')}</span><span>{c}</span><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{d}</span>
                <span>{cat}</span><span data-stock>{st}</span><span data-price>{(usd * 40).toFixed(2)} Bs. ({usd} $)</span>
              </div>
            ))}
          </div>
        </div>
        <div className="pop" data-k="iPop" hidden style={{ right: "24px", top: "40px", width: "180px", padding: "8px" }}>
          <div style={{ fontSize: "14px", marginBottom: "6px" }}>Configuración</div>
          <div style={{ fontSize: "10px" }}>Dólar de sistema</div>
          <div className="fld" data-k="iTasaFld" style={{ width: "100%" }}></div>
          <div style={{ textAlign: "right", marginTop: "8px" }}><span className="ubtn" data-k="iGuardar">Guardar</span></div>
        </div>
      </div>
      <Status />
    </Player>
  )
}

const DEBTORS = [
  ['MARÍA PÉREZ', 'V-12345678', 120, 30],
  ['COMERCIAL EJEMPLO C.A.', 'J-300000001', 450, 300],
  ['JOSÉ RAMÍREZ', 'V-20456789', 80, 0],
  ['INVERSIONES DEMO', 'J-401234567', 260, 200],
] as const

function ReceivablesScene() {
  const cols = '1fr 74px 56px 90px 54px'
  return (
    <Player scene="receivables" title="UPK · Cuentas por cobrar">
      <Toolbar />
      <div className="desk">
        <div className="frame">
          <div className="frame-title">Cuentas por cobrar</div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", padding: "6px" }}>
            <b style={{ fontSize: "13px" }}>Lista de deudores</b>
            <span style={{ marginLeft: "auto", fontSize: "10px" }}>Total para cobrar</span><div className="fld" data-k="cTotal" style={{ width: "90px", background: "#f2f2f2" }}></div>
          </div>
          <div className="tbl" data-k="cRows" style={{ margin: "0 6px", flex: "1" }}>
            <div className="th" style={{ gridTemplateColumns: cols }}>{['Cliente', 'Deuda $', 'Abonado', 'Progreso', 'Estado'].map((h) => <span key={h}>{h}</span>)}</div>
            {DEBTORS.map(([n, id, debt, paid]) => (
              <div key={id} className="tr" style={{ gridTemplateColumns: cols, height: 26 }} data-debt={debt} data-paid={paid}>
                <span style={{ lineHeight: "1.1" }}>{n}<br /><small style={{ opacity: ".7" }}>{id}</small></span>
                <span>{debt.toFixed(2)}</span><span data-paid-txt>{paid.toFixed(2)}</span>
                <div className="bar"><i style={{ width: `${Math.round((paid / debt) * 100)}%` }}></i></div>
                <span><span className="tagu">Pendiente</span></span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", padding: "6px" }}>
            <span className="ubtn">Combinar cuentas</span><span className="ubtn blue" data-k="cAbonar">Agregar pago</span>
          </div>
        </div>
        <div className="pop" data-k="cPop" hidden style={{ left: "50%", top: "40px", width: "200px", marginLeft: "-100px", padding: "8px" }}>
          <div style={{ fontSize: "14px", marginBottom: "6px" }}>Agregar pago</div>
          <div style={{ fontSize: "10px" }}>Monto ($)</div><div className="fld" data-k="cMonto"></div>
          <div style={{ fontSize: "10px", marginTop: "5px" }}>Referencia</div><div className="fld" data-k="cRef"></div>
          <div style={{ textAlign: "right", marginTop: "8px" }}><span className="ubtn blue" data-k="cOk">Agregar</span></div>
        </div>
      </div>
      <Status />
    </Player>
  )
}

function Feature(props: { id: string; icon: NombreIcono; kicker: string; title: ReactNode; text: string; points: string[]; flip?: boolean; children: ReactNode }) {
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
        {props.children}
      </div>
    </section>
  )
}

const DEMO = '/demo'

/** Página de presentación de UPK (/). */
export default function Presentacion() {
  return (
    <div className="sitio">
        <header className="top">
          <div className="wrap">
            <Link className="logo" href="/"><i>UPK</i>UPK</Link>
            <nav>
              <a className="hide-m" href="#facturacion">Facturación</a>
              <a className="hide-m" href="#ventas">Ventas</a>
              <a className="hide-m" href="#inventario">Inventario</a>
              <a className="hide-m" href="#cxc">Cuentas por cobrar</a>
              <a href="/manual">Manual</a>
            </nav>
            <a className="btn pri" href={DEMO}>Probar la demo</a>
          </div>
        </header>

        <section className="hero">
          <div className="wrap">
            <div>
              <span className="eyebrow"><b></b>Sistema administrativo UPK</span>
              <h1>Tu negocio, <em>facturando en segundos</em> y en dos monedas.</h1>
              <p className="lead">Factura, controla tu inventario, sigue cada venta y cobra a crédito sin perder la cuenta.
                Bolívares y dólares a la tasa del día, en una sola aplicación.</p>
              <div className="ctas">
                <a className="btn pri" href={DEMO}>Probar la demo gratis</a>
                <a className="btn ghost" href="/manual">Ver el manual</a>
              </div>
              <div className="facts">
                <div><b>Bs. y $</b>tasa del día</div>
                <div><b>8 métodos</b>de pago</div>
                <div><b>PDF</b>factura al instante</div>
              </div>
            </div>
            <HeroScene />
          </div>
        </section>

        <Feature id="facturacion" icon="registerIcon" kicker="Facturación" title={<>Del código de barras a la factura, <em style={{ fontStyle: "normal", color: "var(--pri)" }}>sin esperas</em></>}
          text="Escanea o escribe el código, el producto entra a la factura y los totales se calculan solos en bolívares y dólares."
          points={['Clientes por cédula: si no existe, se registra en el momento', 'Cobro mixto: efectivo, punto, dólares, Zelle, transferencias, biopago y USDT',
            'El faltante se completa por punto con un clic', 'Guarda facturas para retomarlas y genera la factura en PDF']}>
          <BillingScene />
        </Feature>

        <Feature id="ventas" icon="salesIcon" kicker="Ventas" flip title="Cada venta, a la vista y con su ganancia"
          text="Filtra por fecha, vendedor o método de pago y obtén al instante el total vendido, la ganancia y el detalle de cada factura."
          points={['Totales en Bs. y $ con ganancia, IVA y comisiones', 'Pagos realizados: cuánto entró por cada método', 'Reimprime cualquier factura (Bs., $ o A4)',
            'Devoluciones que regresan el inventario automáticamente']}>
          <SalesScene />
        </Feature>

        <Feature id="inventario" icon="inventoryIcon" kicker="Inventario" title="Precios que siguen al dólar, stock que avisa"
          text="Los productos relativos al dólar actualizan su precio en bolívares cuando cambia la tasa. El stock bajo se marca en amarillo y rojo."
          points={['Hasta tres precios por producto y cálculo de ganancia', 'Categorías, proveedores y ubicación', 'Equipos con serial e IMEI',
            'Ingresos de mercancía y carga masiva desde CSV']}>
          <InventoryScene />
        </Feature>

        <Feature id="cxc" icon="debtIcon" kicker="Cuentas por cobrar" flip title="Vende a crédito sin perder la cuenta"
          text="Las deudas quedan ancladas en dólares y se cobran a la tasa del día. Registra abonos parciales y mira quién debe y cuánto."
          points={['Límite y días de crédito por cliente', 'Abonos con referencia y saldo actualizado al momento', 'Lista de deudores con totales por cobrar',
            'Combina cuentas y genera reportes']}>
          <ReceivablesScene />
        </Feature>

        <section className="cta-final">
          <div className="wrap">
            <h2>¿Listo para verlo funcionando?</h2>
            <p>Entra a la demo con datos de ejemplo o consulta el manual paso a paso.</p>
            <div className="ctas" style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <a className="btn pri" href={DEMO}>Probar la demo</a>
              <a className="btn ghost" href="/manual">Manual de usuario</a>
            </div>
          </div>
        </section>

        <footer className="foot">
          <div className="wrap">
            <span>© UPK · Sistema administrativo</span>
            <nav><a href="/manual">Manual</a><a href={DEMO}>Demo</a></nav>
          </div>
        </footer>
      <Escenas />
    </div>
  )
}
