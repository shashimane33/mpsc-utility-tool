import type { Metadata } from "next";
import { GuestSampleRunner } from "@/features/prep/components/GuestSampleRunner";

export const metadata: Metadata = {
  title: "Free 25-Question Guest Sample | MPSC Prep",
  description:
    "Try a free 15-minute, 25-question MPSC Group C Prelims sample test with instant scoring and bilingual Marathi/English support — no sign-in required.",
  alternates: {
    canonical: "/prep/sample",
  },
};

export default function GuestSamplePage() {
  return <GuestSampleRunner />;
}
