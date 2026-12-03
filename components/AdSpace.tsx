"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, CheckCircle, Sparkles, FileCheck2, BookOpen, Crop, GraduationCap } from 'lucide-react';
import { ACTIVE_SPONSOR } from '@/config/sponsor';

export type CampaignId = 'photo-resizer' | 'mpsc-booklist' | 'omr-generator' | 'coaching-sponsor';

interface AdCampaign {
  id: CampaignId;
  sponsorName: string;
  badge: string;
  hook: string;
  description: string;
  features: string[];
  ctaText: string;
  targetUrl: string;
  logoSrc?: string;
  gradientClasses: string;
  buttonClasses: string;
  badgeClasses: string;
  icon: React.ElementType;
  isExternalSponsor?: boolean;
}

const AD_INVENTORY: Record<CampaignId, AdCampaign> = {
  'photo-resizer': {
    id: 'photo-resizer',
    sponsorName: 'MPSC.ai Utility Suite',
    badge: 'MahaOnline Portal Ready',
    hook: 'अर्जात फोटो किंवा सही रिजेक्ट होण्याच्या टेन्शनमधून आत्ताच मुक्त व्हा!',
    description: 'MahaOnline च्या अचूक पिक्सेल आणि KB च्या नियमानुसार सेकंदात पासपोर्ट फोटो आणि सही क्रॉप व कॉम्प्रेस करा.',
    features: ['100% Browser-Side Privacy (No Server Uploads)', 'Exact MPSC Dimension Presets'],
    ctaText: 'आता फोटो रिसाईज करा →',
    targetUrl: '/photo-resizer',
    gradientClasses: 'from-slate-950 via-slate-900 to-indigo-950 border-indigo-500/30',
    buttonClasses: 'bg-white text-slate-950 hover:bg-slate-100 shadow-white/10',
    badgeClasses: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
    icon: Crop,
  },
  'mpsc-booklist': {
    id: 'mpsc-booklist',
    sponsorName: 'MPSC.ai Library',
    badge: 'Topper Verified • 2026 Edition',
    hook: 'पोलिस अधीक्षक किंवा डेप्युटी कलेक्टर होण्यासाठी कोणती पुस्तके वाचली पाहिजेत?',
    description: 'लक्ष्मीकांत, रंजन कोळंबे आणि किरण देसले सर यांच्या MPSC प्रमाणित पुस्तकांची आणि नवीन आवृत्तीची संपूर्ण यादी.',
    features: ['Subject & Author Filtering', 'Direct Publisher & Store Links'],
    ctaText: 'अधिकृत बुकलिस्ट पहा →',
    targetUrl: '/mpsc-booklist',
    gradientClasses: 'from-slate-950 via-emerald-950 to-slate-900 border-emerald-500/30',
    buttonClasses: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-emerald-400/20',
    badgeClasses: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    icon: BookOpen,
  },
  'omr-generator': {
    id: 'omr-generator',
    sponsorName: 'MPSC.ai Exam Prep',
    badge: 'Printable PDF Sheets',
    hook: 'ऑफलाइन सरावासाठी अधिकृत पॅटर्नच्या MPSC OMR शीट डाउनलोड करा!',
    description: 'राज्यसेवा आणि कंबाइन पूर्व परीक्षेच्या सरावासाठी ५०, ८० आणि १०० प्रश्नांच्या अचूक निगेटिव्ह मार्किंग OMR उत्तरपत्रिका.',
    features: ['Official Commission Pattern', 'Instant A4 Print-Ready PDF'],
    ctaText: 'OMR शीट डाउनलोड करा →',
    targetUrl: '/omr-generator',
    gradientClasses: 'from-slate-950 via-amber-950/40 to-slate-900 border-amber-500/30',
    buttonClasses: 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-amber-400/20',
    badgeClasses: 'bg-amber-400/20 text-amber-300 border-amber-400/30',
    icon: FileCheck2,
  },
  'coaching-sponsor': {
    id: 'coaching-sponsor',
    sponsorName: 'Physics Wallah (MPSC Wallah)',
    badge: 'Featured Partner Batch • 2027',
    hook: 'सक्षम (Saksham 4.0): MPSC Rajyaseva & Combined Foundation Batch',
    description: 'महाराष्ट्रभरातील विद्यार्थ्यांसाठी मराठी व इंग्रजी माध्यमातून लाईव्ह लेक्चर्स, वैयक्तिक मेंटॉरशिप आणि टेस्ट सिरीज.',
    features: ['5200+ Live Classes', '100+ Full Mock Tests'],
    ctaText: 'बॅचची माहिती तपासा →',
    targetUrl: 'https://www.pw.live/state-psc/mpsc/batches',
    logoSrc: '/ads/coaching-sponsor.png',
    gradientClasses: 'from-slate-950 via-blue-950 to-amber-950/40 border-amber-500/40',
    buttonClasses: 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-amber-400/20',
    badgeClasses: 'bg-amber-400 text-slate-950 font-black',
    icon: GraduationCap,
    isExternalSponsor: true,
  },
};

interface AdSpaceProps {
  campaignId?: CampaignId;
}

export default function AdSpace({ campaignId }: AdSpaceProps) {
  const pathname = usePathname() || '';
  const [imgError, setImgError] = useState(false);

  let activeCampaign: AdCampaign;

  // 1. Global Sponsor Override (Scenario 1)
  if (ACTIVE_SPONSOR.hasActiveSponsor && AD_INVENTORY[ACTIVE_SPONSOR.campaignId]) {
    activeCampaign = AD_INVENTORY[ACTIVE_SPONSOR.campaignId];
  } 
  // 2. Direct Prop Override
  else if (campaignId && AD_INVENTORY[campaignId]) {
    activeCampaign = AD_INVENTORY[campaignId];
  } 
  // 3. Smart House Ad Rotation (Scenario 2 - Excludes current page tool)
  else {
    const housePool: CampaignId[] = ['photo-resizer', 'mpsc-booklist', 'omr-generator'];
    const eligible = housePool.filter((id) => AD_INVENTORY[id].targetUrl !== pathname);
    
    const fallbackId = eligible.length > 0 
      ? eligible[Math.abs(pathname.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % eligible.length] 
      : 'photo-resizer';

    activeCampaign = AD_INVENTORY[fallbackId];
  }

  const FallbackIcon = activeCampaign.icon;

  return (
    <aside
      aria-label="Featured Platform Recommendation"
      className={`w-full my-8 overflow-hidden rounded-2xl border bg-gradient-to-r p-6 sm:p-8 text-white shadow-2xl relative ${activeCampaign.gradientClasses}`}
    >
      {/* Decorative ambient background glows */}
      <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="absolute left-0 bottom-0 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        
        {/* Left Column: Icon/Logo & High-Impact Copy */}
        <div className="flex items-start gap-4 sm:gap-5 max-w-3xl">
          <div className="shrink-0 pt-1">
            {activeCampaign.logoSrc && !imgError ? (
              <Image
                src={activeCampaign.logoSrc}
                alt={activeCampaign.sponsorName}
                width={80}
                height={80}
                unoptimized
                onError={() => setImgError(true)}
                className="w-20 h-20 sm:w-20 sm:h-20 rounded-2xl object-cover bg-white/90 border border-white/30 p-2 shadow-lg"
              />
            ) : (
              <div className="w-20 h-20 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-lg border border-indigo-400/30">
                <FallbackIcon className="h-10 w-10 stroke-[2]" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-md border ${activeCampaign.badgeClasses}`}>
                <Sparkles className="h-3 w-3 fill-current" />
                {activeCampaign.sponsorName}
              </span>
              <span className="text-[11px] font-medium text-slate-300">
                • {activeCampaign.badge}
              </span>
            </div>

            <h3 className="text-base sm:text-xl font-black tracking-tight text-white leading-snug font-devanagari">
              {activeCampaign.hook}
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-devanagari opacity-90">
              {activeCampaign.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              {activeCampaign.features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: High-Contrast Action Button */}
        <div className="shrink-0 flex items-center pt-3 lg:pt-0 border-t lg:border-t-0 border-white/10">
          <Link
            href={activeCampaign.targetUrl}
            target={activeCampaign.isExternalSponsor ? '_blank' : undefined}
            rel={activeCampaign.isExternalSponsor ? 'sponsored noopener noreferrer' : undefined}
            className={`w-full lg:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-xs sm:text-sm font-black transition-all shadow-xl hover:scale-[1.02] active:scale-[0.98] ${activeCampaign.buttonClasses}`}
          >
            <span>{activeCampaign.ctaText}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </Link>
        </div>

      </div>
    </aside>
  );
}