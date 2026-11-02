// app/about/page.tsx
export const metadata = {
  title: 'About Us | MPSC.ai',
  description: 'Learn about MPSC.ai, an independent utility platform dedicated to helping Maharashtra Public Service Commission aspirants.',
};

export default function AboutPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl mb-4">
          Built for MPSC Aspirants.
        </h1>
        <p className="text-lg text-muted-foreground">
          MPSC.ai is an independent, distraction-free utility platform designed to solve the technical 
          hurdles faced during Maharashtra Public Service Commission exam preparation and application formatting.
        </p>
      </div>

      {/* Mission & Vision */}
      <div className="grid md:grid-cols-2 gap-12 items-center mb-20">
        <div>
          <h2 className="text-3xl font-bold mb-4">Our Mission</h2>
          <p className="text-muted-foreground mb-4">
            Most online typing tools are gamified, filled with ads, or lack the strict Remington Unicode 
            requirements mandated by the MPSC. Similarly, formatting application photos to exact DPI and KB 
            sizes often requires paid software or sketchy websites.
          </p>
          <p className="text-muted-foreground">
            We built MPSC.ai to provide clean, accurate, and free tooling that mirrors the actual exam 
            environment and official government portal specifications.
          </p>
        </div>
        <div className="bg-secondary/30 p-8 rounded-2xl border border-border">
          <h3 className="text-xl font-semibold mb-3">Why MPSC.ai?</h3>
          <ul className="space-y-3 text-muted-foreground">
            <li className="flex items-start">
              <span className="mr-2 font-bold text-primary">✓</span>
              Zero intrusive ads during active typing tests.
            </li>
            <li className="flex items-start">
              <span className="mr-2 font-bold text-primary">✓</span>
              Strict adherence to the MPSC 7% error disqualification rule.
            </li>
            <li className="flex items-start">
              <span className="mr-2 font-bold text-primary">✓</span>
              Precise 20KB-50KB image compression algorithms.
            </li>
            <li className="flex items-start">
              <span className="mr-2 font-bold text-primary">✓</span>
              No account creation or paywalls required.
            </li>
          </ul>
        </div>
      </div>

      {/* Disclaimer Section */}
      <div className="bg-destructive/10 text-destructive-foreground p-6 rounded-lg border border-destructive/20 text-sm">
        <strong>Disclaimer:</strong> MPSC.ai is an independent educational initiative. We are not affiliated with, 
        endorsed by, or officially connected to the Government of Maharashtra or the official Maharashtra Public 
        Service Commission board. Always verify final requirements on the official <a href="https://mpsc.gov.in" target="_blank" rel="noreferrer" className="underline font-semibold">mpsc.gov.in</a> website.
      </div>
    </main>
  );
}