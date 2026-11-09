// app/photo-resizer/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "MPSC Photo & Signature Resizer (20–50 KB) | mpsconline.gov.in Tool",
  description:
    "Free client-side MPSC & UPSC photo (20–50 KB, 3.5×4.5 cm) and signature (10–20 KB) resizer. 100% private browser compression with zero server uploads.",
  alternates: {
    canonical: "https://mpsc.ai/photo-resizer",
  },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}