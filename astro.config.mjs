// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import { siteUrl } from "./src/lib/site.ts";

// Fully static: Cloudflare serves dist/ as assets (wrangler.jsonc).
export default defineConfig({
  site: siteUrl,
  // `contact.html`, not `contact/index.html`, so pages live at their no-slash address.
  build: { format: "file" },
  trailingSlash: "never",
  // `block` holds text briefly rather than swapping in a fallback.
  fonts: [
    {
      name: "Faustina",
      cssVariable: "--font-display",
      provider: fontProviders.fontsource(),
      weights: ["300 800"],
      styles: ["normal", "italic"],
      subsets: ["latin"],
      fallbacks: ["Georgia", "serif"],
      display: "block",
    },
    {
      name: "Poppins",
      cssVariable: "--font-sans",
      provider: fontProviders.fontsource(),
      // Static files, not variable: only the weights the type styles use.
      weights: [400, 500, 600, 700],
      styles: ["normal", "italic"],
      subsets: ["latin"],
      fallbacks: ["Helvetica Neue", "Arial", "sans-serif"],
      display: "block",
    },
  ],
});
