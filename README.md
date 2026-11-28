# UPK Demo

Sitio web de UPK (Next.js 16 + TypeScript + Tailwind 4), desplegado en Vercel:

| Ruta | Contenido |
|---|---|
| `/` | Página de presentación con escenas animadas de Facturación, Ventas, Inventario y Cuentas por cobrar |
| `/manual` | Manual de usuario de la app completa, con buscador por secciones |
| `/demo` | Inicio de sesión de la demo (`/demo?espacio=<codigo>` para espacios dedicados; `/?espacio=` redirige aquí) |
| `/app` | La demo: réplica de la interfaz Swing/FlatLaf de **UPK_Maven** |

Módulos activos de la demo: Facturación, Ventas, Inventario (Lista, Categorias, Agregar/Modificar) y Configuración (Generales).
El alcance acordado está en [docs/ALCANCE.md](docs/ALCANCE.md).

## Presentación y manual

- Código en `src/components/sitio/`; estilos en `src/app/sitio.css` (todo bajo `.sitio` para no afectar a la demo).
- Las escenas son **la demo real** ejecutándose en el navegador (`escenario/Escenario.tsx`) con una API simulada en memoria
  (`simulacion/apiSimulada.ts`, mismas rutas que `/api`, sin servidor ni BD). Un guion por escena (`escenario/guiones.ts`)
  maneja la pantalla con un cursor que dispara eventos reales (`escenario/director.ts`) mientras una cámara 3D hace zoom e
  inclina la vista. Tienen pausa, capítulos y «Pruébalo tú» (modo libre); corren solo mientras son visibles y, con
  `prefers-reduced-motion`, esperan a que se pulse «Ver recorrido».
- Los módulos de la demo piden datos con `useApi()` (`swing/ApiContexto.tsx`) y abren sus diálogos en el contenedor de
  `swing/ContenedorVentanas.tsx`: por eso funcionan igual en `/app` y dentro de un escenario.
- *Cuentas por cobrar* (`modulos/CuentasPorCobrar.tsx`) es una recreación con datos locales, solo para la presentación.
- El buscador del manual indexa temas, secciones (`h3` con `id`) y preguntas frecuentes; los sinónimos van en `data-claves`.

## Datos y espacios

- Base de datos: **Neon** (Postgres, plan gratuito). Una sola BD con **un esquema por espacio** (`esp_<codigo>`).
- La tabla `public.espacio` guarda cada espacio y sus límites (productos, ventas, clientes, categorías).
- El espacio compartido es `ESPACIO_PREDETERMINADO` (por defecto `demo`). Los dedicados se abren con
  `https://tu-demo.vercel.app/demo?espacio=<codigo>`.
- El espacio va dentro de la cookie de sesión firmada: con sesión abierta no se puede cambiar de espacio
  hasta cerrar sesión.

## Desarrollo local

```powershell
npm install
npm run admin -- crear-espacio demo --nombre "Demo compartida"
npm run admin -- crear-usuario demo 1234 1234 USUARIO --apellido DEMO
npm run dev
```

Con `DATABASE_URL=pglite:./.pglite` (en `.env.local`) se usa Postgres embebido, sin necesidad de Neon.

## Despliegue en Vercel + Neon

1. Crear un proyecto en [Neon](https://neon.tech) y copiar la cadena de conexión.
2. En `.env.local` poner `DATABASE_URL=<cadena de Neon>` y ejecutar los comandos `npm run admin` de arriba
   (crean el espacio compartido y su usuario en Neon).
3. Importar el repositorio en Vercel y definir las variables de `.env.example`:
   `DATABASE_URL`, `SESSION_SECRET` (32+ caracteres aleatorios), `ESPACIO_PREDETERMINADO`, `DEMO_CEDULA`, `DEMO_CLAVE`.

## Administración (`npm run admin -- ...`)

| Comando | Qué hace |
|---|---|
| `listar` | Espacios, uso y límites |
| `crear-espacio <codigo> [--nombre X] [--empresa X] [--max-productos N] [--max-ventas N] [--max-clientes N] [--sin-productos]` | Crea un espacio con datos de ejemplo (o vacío) |
| `crear-usuario <codigo> <cedula> <clave> <nombre> [--apellido X] [--rol normal]` | Crea un usuario en el espacio |
| `clave-usuario <codigo> <cedula> <clave>` | Cambia una contraseña |
| `limites <codigo> --max-ventas N ...` | Ajusta límites |
| `activar <codigo>` / `desactivar <codigo>` | Habilita o bloquea el acceso |
| `restablecer <codigo>` | Borra los datos y vuelve a sembrar (conserva usuarios) |
| `eliminar-espacio <codigo> --confirmar` | Elimina el espacio y sus datos |

## Herramientas

- `herramientas/capturar-ventanas.ps1`: captura automáticamente las ventanas de la app Java mientras se navega
  (las capturas van a `capturas/`, que no se versiona porque contiene datos reales).
