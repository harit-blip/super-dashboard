import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "AttriBridge | Marketing Analytics",
  description:
    "Multi-touch attribution and marketing analytics platform for modern marketing teams.",
  keywords: [
    "marketing analytics",
    "attribution",
    "multi-touch attribution",
    "ROAS",
    "marketing dashboard",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
