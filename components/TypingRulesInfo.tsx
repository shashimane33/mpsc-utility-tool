import React from 'react';

export default function TypingRulesInfo() {
    return (
        <section className="mt-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
                <h2 className="text-3xl font-extrabold text-foreground mb-4">
                    MPSC Typing Skill Test: Rules & Calculation
                </h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                    The MPSC Tax Assistant and Clerk-Typist examinations require passing a rigorous typing test.
                    Unlike standard online games, the official exam heavily penalizes inaccuracies.
                </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 mb-8">
                <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
                    <h3 className="text-xl font-bold text-foreground mb-6">Speed & Layout Requirements</h3>
                    <ul className="space-y-4 text-muted-foreground text-sm">
                        <li className="flex items-center justify-between border-b border-border pb-2">
                            <span>English Typing Minimum</span>
                            <strong className="text-foreground">40 WPM</strong>
                        </li>
                        <li className="flex items-center justify-between border-b border-border pb-2">
                            <span>Marathi Typing Minimum</span>
                            <strong className="text-foreground">30 WPM</strong>
                        </li>
                        <li className="pt-2">
                            <strong className="text-foreground block mb-1">Mandatory Keyboard Layout:</strong>
                            The Marathi typing test strictly mandates the use of the <span className="font-semibold text-primary">Remington Unicode</span> layout. Standard phonetic typing is strictly prohibited.
                        </li>
                    </ul>
                </div>

                <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-8 shadow-sm">
                    <h3 className="text-xl font-bold text-destructive flex items-center mb-4">
                        <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                        The 7% Disqualification Rule
                    </h3>
                    <p className="text-sm text-foreground/80 leading-relaxed mb-4">
                        The most critical aspect of the MPSC typing test is the strict error limit. Candidates are permitted a maximum error margin of <strong>7%</strong>.
                    </p>
                    <p className="text-sm font-medium text-destructive-foreground">
                        If your total mistakes exceed 7% of the total words typed, you are immediately disqualified, regardless of how high your Gross WPM is. Accuracy beats raw speed.
                    </p>
                </div>
            </div>

            <div className="bg-secondary/30 border border-border rounded-2xl p-8 mb-8">
                <h3 className="text-xl font-bold text-foreground mb-6">How MPSC Calculates WPM</h3>
                <div className="grid sm:grid-cols-3 gap-6">
                    <div className="bg-background p-4 rounded-lg border border-border">
                        <div className="text-sm text-muted-foreground mb-1">Standard Word Definition</div>
                        <div className="font-mono text-primary font-bold">1 Word = 5 Keystrokes</div>
                        <div className="text-xs text-muted-foreground mt-2">Includes spaces and punctuation.</div>
                    </div>
                    <div className="bg-background p-4 rounded-lg border border-border">
                        <div className="text-sm text-muted-foreground mb-1">Gross WPM</div>
                        <div className="font-mono text-primary font-bold">(Keys ÷ 5) ÷ Minutes</div>
                        <div className="text-xs text-muted-foreground mt-2">Your total raw speed.</div>
                    </div>
                    <div className="bg-background p-4 rounded-lg border border-border">
                        <div className="text-sm text-muted-foreground mb-1">Net WPM (Final Score)</div>
                        <div className="font-mono text-primary font-bold">Gross WPM - Errors</div>
                        <div className="text-xs text-muted-foreground mt-2">Deductions applied per minute.</div>
                    </div>
                </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
                <h3 className="text-lg font-bold text-foreground mb-3">Common Exam Pitfalls</h3>
                <p className="text-sm text-muted-foreground">
                    Aspirants frequently fail by losing their place in the physical passage, resulting in skipped lines—which counts as a massive, unrecoverable block of errors. Additionally, relying heavily on the backspace key drastically reduces your gross keystrokes. Practice in a rigid, distraction-free UI to build muscle memory for continuous forward typing.
                </p>
            </div>
        </section>
    );
}