import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "AnyCRM | CRM for Anyone",
  description:
    "Modern CRM platform for managing contacts, deals, and sales pipelines.",
  keywords: [
    "CRM",
    "contacts",
    "deals",
    "sales pipeline",
    "customer relationship management",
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
