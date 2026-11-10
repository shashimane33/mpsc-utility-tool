import Link from 'next/link';
import { BarChart3, BookMarked, FileText, Calculator, Keyboard } from 'lucide-react';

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
    title: 'धिकारी झालेले विद्यार्थी वाचतात ती प्रमाणित मराठी पुस्तके',
    desc: 'लक्ष्मीकांत, रंजन कोळंबे, किरण देसले आणि सवदी यांच्या नवीन आवृत्तीची यादी.',
    badge: 'Toppers Booklist',
    icon: BookMarked,
  },
  {
    slug: '/omr-generator',
    title: 'सरावसाठी A4 MPSC OMR शीट डाउनलोड करा',
    desc: '५०, ८० आणि १०० प्रश्नांच्या सरावासाठी प्रिंट-रेडी A4 OMR उत्तरपत्रिका (PDF).',
    badge: 'Practice Utility',
    icon: FileText,
  },
  {
    slug: '/typing-simulator',
    title: 'MPSC क्लर्क टायपिंग कौशल्य चाचणी सिम्युलेटर',
    desc: 'रेमिंग्टन मराठी (30 WPM) आणि इंग्रजी टायपिंगचा अचूक परीक्षेसारखा सराव करा.',
    badge: 'Typing Simulator',
    icon: Keyboard,
  },
];

export default function ToolLinkMesh({ currentPath }: { currentPath: string }) {
  const relatedTools = TOOLS.filter((t) => t.slug !== currentPath);

  return (
    <section aria-labelledby="mesh-heading" className="w-full max-w-7xl mx-auto my-12 px-4 sm:px-6">
      <div className="border-t border-slate-200 pt-8">
        <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
          इतर उपयुक्त साधने (MPSC Tools)
        </span>
        <h2 id="mesh-heading" className="text-xl sm:text-2xl font-black text-slate-900 mt-1 mb-6">
          आपल्या तयारीसाठी आवश्यक असलेली पुढील साधने
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {relatedTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.slug}
                href={tool.slug}
                className="group relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs hover:shadow-md hover:border-indigo-500/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/60">
                      <Icon className="h-3.5 w-3.5 text-amber-600" />
                      {tool.badge}
                    </span>
                    <span className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
                      ↗
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-snug">
                    {tool.title}
                  </h3>

                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-devanagari">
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