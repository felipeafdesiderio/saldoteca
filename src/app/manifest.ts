import type { MetadataRoute } from "next";

/** Permite instalar o site no celular pela opção "Adicionar à tela de início". */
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
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      // O Android recorta este no formato de ícone do aparelho.
      {
        src: "/icone-recortavel-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
