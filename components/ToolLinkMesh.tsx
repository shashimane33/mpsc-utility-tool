// components/ToolLinkMesh.tsx
import React from 'react';
import Link from 'next/link';
import { BarChart3, BookMarked, FileText, Calculator, Keyboard, Crop, ArrowUpRight } from 'lucide-react';

const TOOLS = [
  {
    slug: '/eligibility-calculator',
    title: 'वय आणि प्रयत्नांची पात्रता तपासा',
    desc: 'राज्यसेवा, संयुक्त पूर्व परीक्षेसाठी ओपन, ओबीसी, ईडब्ल्यूएस व एससी/एसटी वयोमर्यादा तपासा.',
    badge: 'Eligibility Calculator',
    icon: Calculator,
  },
  {
    slug: '/mpsc-cut-offs',
    title: 'मागील ४ वर्षांचा MPSC कट-ऑफ आणि जागांचा ट्रेंड',
    desc: 'राज्यसेवा, PSI, STI, ASO आणि गट-क पदांचे अधिकृत प्रवर्गनिहाय कट-ऑफ तपासा.',
    badge: 'Cut-Off Explorer',
    icon: BarChart3,
  },
  {
    slug: '/mpsc-booklist',
    title: 'अधिकारी झालेले विद्यार्थी वाचतात ती प्रमाणित मराठी पुस्तके',
    desc: 'लक्ष्मीकांत, रंजन कोळंबे, किरण देसले आणि सवदी यांच्या नवीन आवृत्त्यांची यादी.',
    badge: 'Toppers Booklist',
    icon: BookMarked,
  },
  {
    slug: '/omr-generator',
    title: 'सरावासाठी A4 MPSC OMR शीट डाउनलोड करा',
    desc: '५०, ८० आणि १०० प्रश्नांच्या सरावासाठी प्रिंट-रेडी A4 OMR उत्तरपत्रिका (PDF).',
    badge: 'Practice OMR PDF',
    icon: FileText,
  },
  {
    slug: '/typing-simulator',
    title: 'MPSC क्लर्क टायपिंग कौशल्य चाचणी सिम्युलेटर',
    desc: 'रेमिंग्टन मराठी (30 WPM) आणि इंग्रजी (40 WPM) टायपिंगचा अचूक परीक्षेसारखा सराव करा.',
    badge: 'Typing Simulator',
    icon: Keyboard,
  },
  {
    slug: '/photo-resizer',
    title: 'MPSC अर्जासाठी फोटो आणि स्वाक्षरी रिसाईझ करा',
    desc: 'MahaOnline पोर्टलच्या अचूक पिक्सेल आणि 20-50 KB नियमानुसार फोटो व सही तयार करा.',
    badge: 'Photo & Sign Resizer',
    icon: Crop,
  },
];

export default function ToolLinkMesh({ currentPath }: { currentPath: string }) {
  // Circular mesh: start from the current tool's index and pick the next 3 tools in sequence
  // This guarantees every tool receives equal internal links AND always renders a clean 3-card row!
  const currentIndex = TOOLS.findIndex((t) => t.slug === currentPath);
  const startIndex = currentIndex === -1 ? 0 : currentIndex;

  const curatedThreeTools = [1, 2, 3].map(
    (offset) => TOOLS[(startIndex + offset) % TOOLS.length]
  );

  return (
    <section aria-labelledby="mesh-heading" className="w-full max-w-7xl mx-auto my-12">
      <div className="border-t border-slate-200 pt-8">
        <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
          इतर उपयुक्त साधने (MPSC Preparation Suite)
        </span>
        <h2 id="mesh-heading" className="text-xl sm:text-2xl font-black text-slate-950 mt-1 mb-6 font-devanagari">
          आपल्या तयारीसाठी आवश्यक असलेली पुढील साधने
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {curatedThreeTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.slug}
                href={tool.slug}
                className="group relative rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs hover:shadow-lg hover:border-indigo-500/60 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80">
                      <Icon className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      {tool.badge}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-slate-950 group-hover:text-indigo-600 transition-colors leading-snug font-devanagari">
                    {tool.title}
                  </h3>

                  <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed font-devanagari">
                    {tool.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}