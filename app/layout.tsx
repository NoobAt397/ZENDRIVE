import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZENDRIVE — Business Assistant",
  description:
    "Ask anything about ZENDRIVE — our business model, pricing, marketing, and more.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
