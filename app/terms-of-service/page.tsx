// app/terms-of-service/page.tsx
export const metadata = {
  title: 'Terms of Service | MPSC.ai',
  description: 'Terms and conditions for using the MPSC.ai utility platform.',
};

export default function TermsOfServicePage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl mb-4">
          Terms of Service
        </h1>
        <p className="text-muted-foreground">
          Please read these terms carefully before using MPSC.ai.
        </p>
      </div>

      {/* Prominent Legal Disclaimer */}
      <div className="bg-destructive/10 border border-destructive/20 p-6 rounded-2xl mb-10">
        <h2 className="text-xl font-bold text-destructive-foreground mb-2 flex items-center">
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          1. Strict Disclaimer of Affiliation
        </h2>
        <p className="text-sm text-destructive-foreground font-medium leading-relaxed">
          MPSC.ai is an independent, privately-operated educational utility platform. We are <strong>NOT</strong> affiliated with, endorsed by, authorized by, or in any way officially connected with the Maharashtra Public Service Commission (MPSC) or the Government of Maharashtra.
        </p>
      </div>

      <div className="space-y-8">
        {/* Section 2: Tool Usage */}
        <section className="bg-card p-8 rounded-2xl border border-border shadow-sm">
          <h2 className="text-2xl font-bold mb-4 text-foreground">2. Tool Usage and Accuracy</h2>
          <p className="text-muted-foreground mb-4">
            The tools provided on this website (including but not limited to the Photo/Signature Resizer and Typing Simulator) are provided &quot;as is&quot; for practice and convenience purposes only. 
          </p>
          <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-2">
            <li>We do not guarantee that using our Typing Simulator will result in clearing the actual exam.</li>
            <li>While our Photo Resizer aims to match official DPI and KB specifications, it is the <strong>sole responsibility of the applicant</strong> to verify that their downloaded images meet the strict criteria mentioned in the official MPSC advertisement before uploading them to the government portal.</li>
          </ul>
        </section>

        {/* Section 3: Limitation of Liability */}
        <section className="bg-card p-8 rounded-2xl border border-border shadow-sm">
          <h2 className="text-2xl font-bold mb-4 text-foreground">3. Limitation of Liability</h2>
          <p className="text-muted-foreground">
            In no event shall MPSC.ai, its creators, or administrators be held liable for any direct, indirect, incidental, or consequential damages arising out of the use or inability to use our tools. We accept no liability for rejected MPSC applications, form errors, or examination disqualifications.
          </p>
        </section>
        
        {/* Section 4: Fair Use */}
        <section className="bg-card p-8 rounded-2xl border border-border shadow-sm">
          <h2 className="text-2xl font-bold mb-4 text-foreground">4. Fair Use</h2>
          <p className="text-muted-foreground">
            You agree to use this platform responsibly. Automated scraping, botting, or attempting to exploit the Cloudflare infrastructure powering this site is strictly prohibited and will result in a network-level ban.
          </p>
        </section>
      </div>
    </main>
  );
}