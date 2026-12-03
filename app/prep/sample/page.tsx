import type { Metadata } from "next";
import { GuestSampleRunner } from "@/features/prep/components/GuestSampleRunner";

export const metadata: Metadata = {
  title: "Free MPSC Group C Prelims Mock Test (25 Real PYQs) | MPSC.ai",
  description:
    "Take a 15-minute free MPSC Group C Prelims mock test with 25 verified previous year questions, bilingual Marathi/English toggle, and instant official negative-marking score. No sign-in required.",
  keywords: [
    "free MPSC Group C mock test",
    "MPSC Group C prelims sample test",
    "MPSC PYQ mock test without login",
    "MPSC Marathi English practice test",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/prep/sample",
  },
  openGraph: {
    title: "Free MPSC Group C Prelims Mock Test (25 Real PYQs) | MPSC.ai",
    description:
      "25 verified Group C Prelims previous year questions with Marathi/English toggle and instant +1.0/-0.25 score. No sign-in required.",
    url: "/prep/sample",
    siteName: "MPSC.ai",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free MPSC Group C Prelims Mock Test (25 Real PYQs) | MPSC.ai",
    description:
      "Take a 15-minute free MPSC Group C Prelims mock test in Marathi or English with zero sign-in.",
  },
};

export default function GuestSamplePage() {
  return <GuestSampleRunner />;
}
