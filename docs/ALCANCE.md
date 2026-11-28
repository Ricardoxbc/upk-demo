# UPK Demo — Alcance acordado

Demo web (Next.js + TypeScript + Tailwind, desplegada en Vercel) que replica 1:1 la interfaz de UPK_Maven
(Swing + FlatLaf), incluidos modales y diálogos. Fuente de verdad visual: archivos `.form` de UPK_Maven
y las capturas en `capturas/`.

## Sesión y datos (Inicio.java)
- Inicio de sesión igual que la app: **Cédula** y **Contraseña**. Debajo de cada campo, etiqueta informativa
  con los datos de acceso de la demo.
- **Neon (Postgres, plan gratuito)**, una sola base de datos, **un esquema Postgres por espacio**.
  - Espacio compartido = predeterminado.
  - Espacios dedicados: se accede con `?espacio=<codigo>` en la página de inicio.
  - Con la sesión iniciada no se puede cambiar de espacio hasta cerrar sesión (el espacio va dentro del token de sesión).
- Límites por espacio (productos y ventas) para no agotar el plan gratuito.
- Administración por **scripts npm locales** (`npm run admin -- ...`): crear espacio, crear usuario, restablecer espacio.
  Nada de administración expuesto en la web.

## Módulos

### Facturación (FacturacionI.java)
Incluido:
- Núcleo: búsqueda/agregar producto (diálogo "Busqueda", Solo disponible), código + cantidad, tabla de factura,
  Remover, cliente por cédula, subtotal / IVA / descuento / total Bs y $, tasa del día, hora,
  Factura Bs./$., Mostrar dólares, Aumentar cantidad en uno, Repetir productos, Facturar, factura PDF.
- Registro de clientes (diálogo "Registrar Cliente" V-/E-/J-), saldo del cliente, Repetir el último cliente.
- Facturas guardadas: Guardar factura, diálogo "Facturas guardadas" (Seleccionar/Eliminar),
  Mostrar última factura, Cancelar factura.

Diálogo de pago (DialogoPago.java):
- Básicos: Bs efectivo, Biopago, Dólar, Punto de venta (lote/referencia, selector de punto), Transferencias.
- Divisas extra: Zelle (+ ref / información), USDT, Cambio Bs. **Sin Pesos.**
- Excepción de pago.
- Fuera: Crédito, Usar saldo disponible.

Fuera (visibles pero desactivados): menú contextual de precios/descuentos, tipo de precio, P/todos,
Precio alternativo, Dólar reconversión, comisiones, Adjudicar venta, almacén / stock global, garantía,
calculadora, impresión en servidor, balanza.

### Inventario (ArticuloI.java)
Pestañas activas: **Lista**, **Categorias**, **Agregar/Modificar**. Ingresos, Descuentos, Bultos y Almacenes: desactivadas.
- Lista: búsqueda, filtro por categoría, Entero/Decimal, Modificar, resumen inferior.
- Categorias: listar, agregar, modificar, eliminar.
- Agregar/Modificar: código, descripción, categoría, proveedor, tipo de stock, stock, stock mínimo, costo Bs/$,
  precio 1/2/3 Bs/$, Relativo al dólar, Cobrar IVA, % ganancia, con IVA, ubicación, distribución,
  **Comisión visible pero desactivada**, Contiene serial + diálogo de seriales/IMEI.
  **Sin**: dólar de recepción, Mantener proporción, Fallas aprox.
- Barra inferior: Importar desde archivo (CSV) y respaldo.
- Fuera: costos de importación, producto asociado, proveedores múltiples.

### Ventas (FacturaI.java)
- Pantalla principal: tabla de ventas, filtros (número, cliente, vendedor, rango de fechas, pagos),
  detalle de la venta, totales.
- Diálogo "Pagos realizados".
- Reimprimir factura (PDF).
- Devolución de la venta y Borrar factura (restituye stock).
- Fuera: reportes "Imprimir ventas", ventas específicas, comisiones, menú contextual (salvo lo anterior).

### Configuración (Principal.java → dialogoConfiguracionInterna)
- Solo pestaña **Generales**, editable en todos los espacios (el compartido se puede restablecer con un script).
- Demás pestañas visibles pero desactivadas.
