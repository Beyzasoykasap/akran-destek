import path from "node:path";
import type { NextConfig } from "next";

/** AKRAN_PAKET=1: yerel paket derlemesi (bağımsız çıktı + /api proxy). Geliştirme ve normal derleme etkilenmez. */
const paket = process.env.AKRAN_PAKET === "1";

const nextConfig: NextConfig = {
  transpilePackages: ["@akran/shared"],
  ...(paket
    ? {
        output: "standalone" as const,
        // monorepo kökünden izle: packages/shared ve pnpm bağımlılıkları çıktıya girsin
        outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
        async rewrites() {
          return [{ source: "/api/:path*", destination: "http://127.0.0.1:4000/:path*" }];
        },
      }
    : {}),
};

export default nextConfig;
