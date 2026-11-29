import type { Metadata, Viewport } from "next";
import { Archivo_Black, Courier_Prime } from "next/font/google";
import "./globals.css";

const display = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const stamp = Courier_Prime({ weight: "700", subsets: ["latin"], variable: "--font-stamp" });

export const metadata: Metadata = {
  title: "Workshop Sorter",
  description: "Register workshop items with the camera, scan them in, flag unknown objects.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${stamp.variable}`}>
      <body>{children}</body>
    </html>
  );
}
