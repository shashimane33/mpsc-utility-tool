import type { Metadata } from "next";
import { GuestSampleRunner } from "@/features/prep/components/GuestSampleRunner";

export const metadata: Metadata = {
  title: "Free MPSC Group C Prelims Mock Test — 25 Real PYQs (No Sign-In)",
  description:
    "Take a 15-minute free MPSC Group C Prelims mock test with 25 real previous year questions (PYQs), official negative marking, instant scoring, and bilingual Marathi/English support — no sign-in needed.",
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
