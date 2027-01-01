// Runs after `next build`. GitHub Pages can't send security headers, so every page
// carries its own Content Security Policy: only this site's files, the exact inline
// scripts Next.js wrote, and Umami may run. Anything injected later is refused.
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const pages = readdirSync("out", { recursive: true }).filter((f) => String(f).endsWith(".html"))
for (const page of pages) {
  const file = join("out", String(page))
  const html = readFileSync(file, "utf8").replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "")
  const hashes = new Set()
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=/.test(attrs) || /application\/ld\+json/.test(attrs)) continue
    hashes.add(`'sha256-${createHash("sha256").update(body).digest("base64")}'`)
  }
  const policy = [
    "default-src 'none'",
    `script-src 'self' https://cloud.umami.is ${[...hashes].join(" ")}`,
    "connect-src 'self' https://gateway.umami.is https://cloud.umami.is",
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ")
  if (!html.includes("<head>")) throw new Error(`no <head> in ${page}`)
  writeFileSync(file, html.replace("<head>", `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`))
}
console.log(`Content Security Policy written into ${pages.length} pages`)
