import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";

// The repo keeps one .env.local at its root (see .env.example); load it for the app too.
const rootEnv = fileURLToPath(new URL("../../.env.local", import.meta.url));
if (existsSync(rootEnv)) {
  for (const line of readFileSync(rootEnv, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*([^#]*?)\s*(#.*)?$/);
    if (m && m[1] && process.env[m[1]] === undefined && m[2]) process.env[m[1]] = m[2];
  }
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: fileURLToPath(new URL("../..", import.meta.url)),
  transpilePackages: ["@landed/engine", "@landed/agent-core"],
  // workspace packages use NodeNext-style ".js" specifiers for .ts sources
  webpack: (config) => {
    config.resolve.extensionAlias = { ".js": [".ts", ".tsx", ".js"] };
    return config;
  },
};
export default nextConfig;
