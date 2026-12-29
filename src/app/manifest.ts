import type { MetadataRoute } from "next";

/** Makes the site installable through "Add to Home Screen". */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saldoteca",
    short_name: "Saldoteca",
    description: "Quanto entrou, quanto saiu e quanto sobrou em cada mês.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#d3dfe0",
    theme_color: "#d3dfe0",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Android crops this one to the device's icon shape.
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
