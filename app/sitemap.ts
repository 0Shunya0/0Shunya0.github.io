import type { MetadataRoute } from "next"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/research", "/notes/string-breaking", "/teaching", "/personal"].map((p) => ({ url: `https://0shunya0.github.io${p}` }))
}
