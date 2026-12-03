import type { Metadata } from "next";
import { GuestSampleRunner } from "@/features/prep/components/GuestSampleRunner";

export const metadata: Metadata = {
  title: "Free MPSC Group C Prelims Mock Test (25 Real PYQs) | MPSC.ai",
  description:
    "Take a 15-minute free MPSC Group C Prelims mock test with 25 verified previous year questions, bilingual Marathi/English toggle, and instant official negative-marking score. No sign-in required.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/prep/sample",
  },
};

export default function GuestSamplePage() {
  return <GuestSampleRunner />;
}
