import { Inter } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://mpsc.ai"),
  title: {
    default: "MPSC.ai – Precision Utilities & Cut-Off Intelligence for Maharashtra Aspirants",
    template: "%s | MPSC.ai",
  },
  description:
    "Official-grade MPSC utilities: Historical Cut-Off & Vacancy Explorer, Topper Marathi Booklist, 300-DPI OMR Sheet Generator, Photo/Signature Resizer, Remington Typing Simulator, and Age Eligibility Calculator.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-screen flex flex-col bg-surface text-ink antialiased selection:bg-brand/15 selection:text-brand`}
        suppressHydrationWarning
      >
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}