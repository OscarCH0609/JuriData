import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Busca la configuración de idiomas en src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin();

// Encabezados de seguridad para todas las rutas. La política de contenido (CSP)
// completa se define en la fase 1, cuando se conozcan los dominios de Supabase
// y Google que la app necesita.
const encabezadosDeSeguridad = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  // La app no debe aparecer en buscadores hasta el lanzamiento (fase 6).
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  // Bootstrap 5 todavía usa @import y funciones de Sass en retiro: se silencian
  // sus avisos, que no dependen de este código.
  sassOptions: {
    loadPaths: [path.join(process.cwd(), "node_modules/bootstrap/scss")],
    quietDeps: true,
    silenceDeprecations: ["import", "global-builtin", "color-functions", "if-function"],
  },
  experimental: { optimizePackageImports: ["@phosphor-icons/react"] },
  async headers() {
    return [{ source: "/:path*", headers: encabezadosDeSeguridad }];
  },
};

export default withNextIntl(nextConfig);
