import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import PwaRegister from "@/components/PwaRegister";
import SupportChatWidget from "@/components/SupportChatWidget";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata = {
  metadataBase: new URL("https://www.kamgest-srh.com"),
  title: "SGHR - Sistema de Gestão de Recursos Humanos",
  description: "Pedidos, férias, assiduidade, formação e documentos num só sistema. O SGHR organiza a gestão de pessoas da sua organização.",
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "pt_AO",
    url: "/",
    siteName: "SGHR",
    title: "SGHR - Sistema de Gestão de Recursos Humanos",
    description: "Pedidos, férias, assiduidade, formação e documentos num só sistema.",
    images: [{ url: "/images/sghr-dashboard-real.png", width: 1039, height: 657, alt: "Painel do SGHR" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SGHR - Sistema de Gestão de Recursos Humanos",
    description: "Pedidos, férias, assiduidade, formação e documentos num só sistema.",
    images: ["/images/sghr-dashboard-real.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SGHR",
  },
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#002b92",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-AO" className={inter.variable}>
      <head>
        <link rel="preload" href="/fonts/material-symbols/material-symbols-outlined.woff2?v=20261128" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link href="/fonts/material-symbols.css?v=20261128" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-background text-on-surface">
        <a href="#conteudo-principal" className="skip-link">Saltar para o conteúdo principal</a>
        <span id="conteudo-principal" className="sr-only">Início do conteúdo principal</span>
        <AuthProvider>{children}</AuthProvider>
        <PwaRegister />
        <SupportChatWidget />
      </body>
    </html>
  );
}
