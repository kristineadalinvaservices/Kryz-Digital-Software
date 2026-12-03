import type { Metadata, Viewport } from "next";
import "./globals.css";
import { brand } from "@/brand/brand";

export const metadata: Metadata = {
  title: { default: `${brand.name} ${brand.product}`, template: `%s · ${brand.name}` },
  description: "Private operations workspace for the MVRX Labs team.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0a0b0e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
