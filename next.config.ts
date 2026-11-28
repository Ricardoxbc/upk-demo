import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // PGlite solo se usa en desarrollo local (DATABASE_URL=pglite:...); no se empaqueta.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Enlaces antiguos de espacios dedicados (/?espacio=x): el inicio de sesión de la demo ahora está en /demo
  async redirects() {
    return [{ source: "/", has: [{ type: "query", key: "espacio" }], destination: "/demo", permanent: false }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
