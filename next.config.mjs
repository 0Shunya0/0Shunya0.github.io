import path from "node:path"
import { fileURLToPath } from "node:url"

/** @type {import('next').NextConfig} */
export default {
  output: "export",
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  images: { unoptimized: true },
  agentRules: false,
  experimental: { agentUpgrade: false },
}
