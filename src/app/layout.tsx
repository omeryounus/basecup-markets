import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BaseCup Markets - World Cup 2026 Predictions",
  description: "Predict outcomes, build reputation, and earn rewards for World Cup 2026",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} antialiased bg-neutral-950 text-white`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
