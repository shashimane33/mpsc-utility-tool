import React from 'react';

export function RequirementsGuide() {
  return (
    <section aria-labelledby="requirements-heading" className="rounded-xl border border-slate-200 bg-card px-4 py-3 text-sm">
      <div className="flex flex-col gap-1 md:flex-row md:flex-wrap md:items-center md:gap-x-6 md:gap-y-1">
        <h2 id="requirements-heading" className="font-bold text-ink">MPSC Requirements Guide</h2>
        <p className="text-ink md:border-l md:border-slate-200 md:pl-6">
          <span className="font-bold text-brand">Photo</span> 3.5 × 4.5 cm · 20 KB – 50 KB · JPEG
        </p>
        <p className="text-ink md:border-l md:border-slate-200 md:pl-6">
          <span className="font-bold text-brand">Signature</span> 10 KB – 20 KB · JPEG · Black / blue ink
        </p>
      </div>
      <p className="mt-1 text-xs text-muted">Always confirm against the latest official notification.</p>
    </section>
  );
}

export function OfficialSpecsInfo() {
  return (
    <section className="mt-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-foreground mb-4">Official MPSC Photo & Signature Specifications</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Uploading the correct photograph and signature is a critical step in the MPSC application process.
          Incorrect dimensions or file sizes are the leading causes of form rejection. Our auto-resizer
          strictly adheres to the guidelines mandated by the official portal.
        </p>
      </div>
      <div className="grid md:grid-cols-2 gap-8 mb-10">
        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mr-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            </div>
            <h3 className="text-xl font-bold text-foreground">1. Passport Photograph</h3>
          </div>
          <ul className="space-y-4 text-muted-foreground text-sm">
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Format:</strong> <span>Strictly .jpg or .jpeg format.</span></li>
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Size:</strong> <span className="font-semibold text-primary">20 KB to 50 KB.</span></li>
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Dimensions:</strong> <span>Width 3.5 cm × Height 4.5 cm (Aspect Ratio ~3:4).</span></li>
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Visual Quality:</strong> <span>Recent color photo with a light background.</span></li>
          </ul>
        </div>
        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mr-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
            </div>
            <h3 className="text-xl font-bold text-foreground">2. Signature Guidelines</h3>
          </div>
          <ul className="space-y-4 text-muted-foreground text-sm">
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Format:</strong> <span>Strictly .jpg or .jpeg format.</span></li>
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Size:</strong> <span className="font-semibold text-primary">10 KB to 20 KB.</span></li>
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Dimensions:</strong> <span>Width 3.5 cm × Height 1.5 cm.</span></li>
            <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Execution:</strong> <span>Must be signed on white paper with a black or dark blue ink pen.</span></li>
          </ul>
        </div>
      </div>
      <div className="bg-destructive/10 border-l-4 border-destructive p-6 rounded-r-2xl">
        <h3 className="text-lg font-bold text-destructive-foreground mb-2">Common Rejection Reasons</h3>
        <p className="text-sm text-destructive-foreground/90">
          Applications are frequently rejected if the uploaded photograph is blurred, too dark, or taken via a mobile selfie camera.
        </p>
      </div>
    </section>
  );
}