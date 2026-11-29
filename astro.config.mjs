// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import { siteUrl } from "./src/lib/site.ts";

// Fully static: Cloudflare serves dist/ as assets (wrangler.jsonc).
export default defineConfig({
  site: siteUrl,
  // `contact.html`, not `contact/index.html`, so pages live at their no-slash address.
  build: { format: "file" },
  trailingSlash: "never",
  // Same faces as atlantic-editorial. `block` holds text briefly rather than swapping in a fallback.
  fonts: [
    {
      name: "Bodoni Moda",
      cssVariable: "--font-display",
      provider: fontProviders.fontsource(),
      weights: ["400 900"],
      styles: ["normal", "italic"],
      subsets: ["latin"],
      fallbacks: ["Times New Roman", "serif"],
      display: "block",
    },
    {
      name: "Plus Jakarta Sans",
      cssVariable: "--font-sans",
      provider: fontProviders.fontsource(),
      weights: ["200 800"],
      styles: ["normal", "italic"],
      subsets: ["latin"],
      fallbacks: ["Avenir Next", "sans-serif"],
      display: "block",
    },
  ],
});
