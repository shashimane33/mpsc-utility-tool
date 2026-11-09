import React from 'react';
import { Camera, PenTool, AlertTriangle } from 'lucide-react';

export function RequirementsGuide() {
  return (
    <section
      aria-labelledby="requirements-heading"
      className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
    >
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-x-6">
        <h2 id="requirements-heading" className="text-sm font-extrabold uppercase tracking-wider text-ink">
          MPSC पोर्टल अधिकृत मर्यादा (Quick Specs)
        </h2>
        <p className="text-xs sm:text-sm font-bold text-ink md:border-l md:border-slate-200 md:pl-6">
          <span className="font-extrabold text-brand">फोटो (Photo):</span> 3.5 × 4.5 cm (275×354 px) · 20 KB – 50 KB · JPG
        </p>
        <p className="text-xs sm:text-sm font-bold text-ink md:border-l md:border-slate-200 md:pl-6">
          <span className="font-extrabold text-brand">स्वाक्षरी (Signature):</span> 3.5 × 1.5 cm (275×118 px) · 10 KB – 20 KB · JPG
        </p>
      </div>
    </section>
  );
}

export function OfficialSpecsInfo() {
  return (
    <section
      aria-labelledby="official-specs-heading"
      className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs space-y-6"
    >
      <div>
        <h2
          id="official-specs-heading"
          className="text-base sm:text-lg font-extrabold text-ink"
        >
          MPSC ऑनलाईन अर्जासाठी फोटो आणि स्वाक्षरीचे अधिकृत नियम (Official Guidelines)
        </h2>
        <p className="mt-1 text-xs sm:text-sm font-medium text-muted leading-relaxed">
          mpsconline.gov.in पोर्टलवर अर्ज भरताना चुकीच्या पिक्सेल किंवा KB मुळे फोटो अपलोड होत नाही. खालील नियमांचे पालन केल्यास तुमचा अर्ज कधीही रिजेक्ट होणार नाही.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-surface p-5">
          <div className="flex items-center gap-3 mb-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-card text-brand">
              <Camera className="h-4 w-4" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              १. पासपोर्ट फोटोचे निकष (Photograph)
            </h3>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm font-medium text-muted">
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">फॉरमॅट:</strong>
              <span>फक्त .jpg किंवा .jpeg फाईल.</span>
            </li>
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">फाईल साईझ:</strong>
              <span className="font-extrabold text-ink">20 KB ते 50 KB च्या दरम्यान.</span>
            </li>
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">आकारमान:</strong>
              <span>रुंदी 3.5 सेमी × उंची 4.5 सेमी (275 × 354 px).</span>
            </li>
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">बॅकग्राऊंड:</strong>
              <span>पांढर्‍या किंवा फिकट बॅकग्राऊंडवर दोन्ही कान स्पष्ट दिसणारा फोटो.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-surface p-5">
          <div className="flex items-center gap-3 mb-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-card text-brand">
              <PenTool className="h-4 w-4" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              २. स्वाक्षरीचे निकष (Signature)
            </h3>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm font-medium text-muted">
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">फॉरमॅट:</strong>
              <span>फक्त .jpg किंवा .jpeg फाईल.</span>
            </li>
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">फाईल साईझ:</strong>
              <span className="font-extrabold text-ink">10 KB ते 20 KB च्या दरम्यान.</span>
            </li>
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">आकारमान:</strong>
              <span>रुंदी 3.5 सेमी × उंची 1.5 सेमी (275 × 118 px).</span>
            </li>
            <li className="flex items-start gap-2">
              <strong className="text-ink font-extrabold w-24 shrink-0">शाईचा रंग:</strong>
              <span>पांढर्‍या कागदावर काळ्या (Black) किंवा गडद निळ्या पेनने केलेली स्वाक्षरी.</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950">
        <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong className="font-extrabold">अर्ज नाकारला जाण्याची प्रमुख कारणे: </strong>
          सेल्फी फोटो, कॅप किंवा गॉगल घातलेला फोटो, किंवा पूर्णपणे कॅपिटल अक्षरात (BLOCK LETTERS) केलेली स्वाक्षरी आयोगाकडून बाद केली जाते.
        </div>
      </div>
    </section>
  );
}