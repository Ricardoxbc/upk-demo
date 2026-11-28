# UPK Demo

Demo web (Next.js 16 + TypeScript + Tailwind 4) que replica la interfaz de **UPK_Maven** (Swing + FlatLaf).
Módulos activos: Facturación, Ventas, Inventario (Lista, Categorias, Agregar/Modificar) y Configuración (Generales).
El alcance acordado está en [docs/ALCANCE.md](docs/ALCANCE.md).

## Datos y espacios

- Base de datos: **Neon** (Postgres, plan gratuito). Una sola BD con **un esquema por espacio** (`esp_<codigo>`).
- La tabla `public.espacio` guarda cada espacio y sus límites (productos, ventas, clientes, categorías).
- El espacio compartido es `ESPACIO_PREDETERMINADO` (por defecto `demo`). Los dedicados se abren con
  `https://tu-demo.vercel.app/?espacio=<codigo>`.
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
