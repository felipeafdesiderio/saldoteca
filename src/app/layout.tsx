import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saldoteca",
  description: "Quanto entrou, quanto saiu e quanto sobrou em cada mês.",
};

export const viewport: Viewport = {
  themeColor: "#d3dfe0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
