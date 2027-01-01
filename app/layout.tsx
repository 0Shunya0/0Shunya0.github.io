import type { Metadata, Viewport } from "next"
import Script from "next/script"
import type { ReactNode } from "react"
// Self-hosted fonts: the build never has to reach Google.
import "@fontsource/yatra-one/devanagari-400.css"
import "@fontsource/akaya-telivigala/telugu-400.css"
import "@fontsource/anek-kannada/kannada-600.css"
import "@fontsource/kalam/400.css"
import "@fontsource/kalam/700.css"
import "@fontsource/alegreya-sans/400.css"
import "@fontsource/alegreya-sans/400-italic.css"
import "@fontsource/alegreya-sans/500.css"
import "@fontsource/alegreya-sans/700.css"
import "./globals.css"

// Umami Cloud visitor stats: log in at https://cloud.umami.is to see them.
// The ID is public, not a secret. It only counts visits to the live site, never localhost.
const umamiWebsiteId = "b41dd33b-787f-49c8-a684-cb9bd0b25293"

const description =
  "Karthikeya Machiraju simulates lattice gauge theories and driven quantum many-body systems. Final-year student at PES University, Bengaluru."

export const metadata: Metadata = {
  metadataBase: new URL("https://0shunya0.github.io"),
  title: "Karthikeya Machiraju, quantum simulation",
  description,
  referrer: "strict-origin-when-cross-origin",
  authors: [{ name: "Karthikeya Machiraju" }],
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    title: "Karthikeya Machiraju, quantum simulation",
    description,
    url: "./",
    images: [{ url: "/preview.jpg", width: 1200, height: 630, alt: "A chalk drawing of an electric field string breaking, next to the name Karthikeya Machiraju" }],
  },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#10141c" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      {/* browser extensions such as Grammarly add attributes to <body> before React starts */}
      <body suppressHydrationWarning>
        {children}
        {process.env.NODE_ENV === "production" && (
          <Script src="https://cloud.umami.is/script.js" data-website-id={umamiWebsiteId} data-domains="0shunya0.github.io" strategy="afterInteractive" />
        )}
      </body>
    </html>
  )
}
