import type { Metadata } from "next";
import { Syncopate, DM_Mono, Orbitron } from "next/font/google";
import "./globals.css";
import { CounterStatusBar } from "@/components/CounterStatusBar";

const syncopate = Syncopate({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-syncopate"
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono"
});

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron"
});

export const metadata: Metadata = {
  title: "Surya Electricals",
  description: "Power, Precision, Delivered.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${syncopate.variable} ${dmMono.variable} ${orbitron.variable}`}>
      <body className="font-body bg-void text-text-primary bg-blueprint-grid min-h-screen">
        <CounterStatusBar
          isOpen={true}
          waitTimeMins={15}
          consultantStatus="available"
        />
        {children}
      </body>
    </html>
  );
}
