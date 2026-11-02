// app/contact/page.tsx
export const metadata = {
  title: 'Contact Us | MPSC.ai',
  description: 'Get in touch with the MPSC.ai support team for feedback, bug reports, and feature requests.',
};

export default function ContactPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl mb-4">
          Get in Touch
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Have a question about the typing criteria, found a bug in the photo resizer, 
          or want to suggest a new feature? We are here to help.
        </p>
      </div>

      <div className="w-full max-w-md">
        <a 
          href="mailto:mpsc.ai.support@gmail.com"
          className="block group relative bg-card hover:bg-secondary/50 transition-all duration-300 rounded-2xl border border-border p-8 shadow-sm hover:shadow-md text-center"
        >
          <div className="w-16 h-16 mx-auto bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
            {/* Standard Mail Icon SVG */}
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="16" x="2" y="4" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          
          <h2 className="text-2xl font-bold mb-2 text-foreground">Email Support</h2>
          <p className="text-primary font-medium text-lg mb-4">
            mpsc.ai.support@gmail.com
          </p>
          
          <p className="text-sm text-muted-foreground">
            Click to open your email client. <br/> We typically respond within 24-48 hours.
          </p>
        </a>

        {/* Support Categories Note */}
        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p className="mb-2 font-semibold text-foreground">When reaching out, please specify if you are reporting:</p>
          <div className="flex justify-center gap-4 text-xs">
            <span className="px-3 py-1 bg-secondary rounded-full">Typing Engine Bugs</span>
            <span className="px-3 py-1 bg-secondary rounded-full">Resizer Issues</span>
            <span className="px-3 py-1 bg-secondary rounded-full">General Feedback</span>
          </div>
        </div>
      </div>
    </main>
  );
}