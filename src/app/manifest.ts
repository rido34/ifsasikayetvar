import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_TAGLINE } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME, short_name: "İFŞA", description: SITE_TAGLINE,
    start_url: "/", display: "standalone", background_color: "#080506",
    theme_color: "#a90012", lang: "tr",
    icons: [
      { src: "/logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
