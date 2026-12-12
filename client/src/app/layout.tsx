import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { QueryProvider } from "@/lib/api/query-client";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: `${INSTANSI_CONFIG.namaAplikasi} — ${INSTANSI_CONFIG.namaKelurahan}`,
  description: `Sistem Data ${INSTANSI_CONFIG.namaKelurahan}, ${INSTANSI_CONFIG.subjudulTopbar}`,
  icons: {
    icon: "/logo-lebakgede.jpg",
    shortcut: "/logo-lebakgede.jpg",
    apple: "/logo-lebakgede.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
