import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // Emit a self-contained server bundle for Docker / cloud deploys.
  output: "standalone",
};

export default nextConfig;
