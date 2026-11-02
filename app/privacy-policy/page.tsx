// app/privacy-policy/page.tsx
export const metadata = {
  title: 'Privacy Policy | MPSC.ai',
  description: 'Learn how MPSC.ai handles your data, local storage, and third-party analytics.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl mb-4">
          Privacy Policy
        </h1>
        <p className="text-muted-foreground">
          Last updated: November 2026
        </p>
      </div>

      <div className="space-y-8">
        {/* Section 1: Local Storage */}
        <section className="bg-card p-8 rounded-2xl border border-border shadow-sm">
          <h2 className="text-2xl font-bold mb-4 text-foreground">1. Data Collection & Local Storage</h2>
          <p className="text-muted-foreground mb-4">
            We deeply respect your privacy. <strong>MPSC.ai does not require account creation and does not store your personal data on our servers.</strong> 
          </p>
          <p className="text-muted-foreground">
            Any images you upload to the Photo Resizer are processed entirely within your browser and are never uploaded to the cloud. We may use your browser&apos;s local storage to save your application state (such as typing test preferences and past scores) so your experience remains seamless across sessions.
          </p>
        </section>

        {/* Section 2: Advertising & Cookies */}
        <section className="bg-card p-8 rounded-2xl border border-border shadow-sm">
          <h2 className="text-2xl font-bold mb-4 text-foreground">2. Google AdSense & Cookies</h2>
          <p className="text-muted-foreground mb-4">
            To keep MPSC.ai free for all aspirants, we use Google AdSense to display advertisements. Google uses cookies, including the DoubleClick DART cookie, to serve ads based on your prior visits to our website and other sites across the internet.
          </p>
          <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-2">
            <li>Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits.</li>
            <li>Users may opt out of the use of the DART cookie by visiting the <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer" className="text-primary hover:underline">Google Ad and Content Network privacy policy</a>.</li>
            <li>We may also use standard analytics tools (like Google Analytics) to measure site traffic and performance.</li>
          </ul>
        </section>

        {/* Section 3: Contact */}
        <section className="bg-card p-8 rounded-2xl border border-border shadow-sm">
          <h2 className="text-2xl font-bold mb-4 text-foreground">3. Policy Changes & Contact</h2>
          <p className="text-muted-foreground">
            We may update this Privacy Policy from time to time. Any changes will be posted on this page. If you have any questions regarding how your data is handled, please contact us at <a href="mailto:mpsc.ai.support@gmail.com" className="text-primary hover:underline font-medium">mpsc.ai.support@gmail.com</a>.
          </p>
        </section>
      </div>
    </main>
  );
}