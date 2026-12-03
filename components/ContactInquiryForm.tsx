"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, Copy, Mail, Send } from "lucide-react";

export type InquiryTopic = "general" | "feedback" | "sponsorship";

const TOPIC_META: Record<
  InquiryTopic,
  { label: string; tag: string; placeholderSubject: string }
> = {
  general: {
    label: "General Support",
    tag: "[Support]",
    placeholderSubject: "Question about MPSC Prep or utilities",
  },
  feedback: {
    label: "Bug / PYQ / Answer Key",
    tag: "[Feedback]",
    placeholderSubject: "e.g., Group C 2024 Q.14 correction or UI bug",
  },
  sponsorship: {
    label: "Sponsorship & Partnership",
    tag: "[Sponsorship]",
    placeholderSubject: "MPSC batch / test series / book sponsorship inquiry",
  },
};

interface ContactInquiryFormProps {
  supportEmail: string;
  onLaunchMailto?: (mailtoUrl: string) => void;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function buildInquiryMailto(
  supportEmail: string,
  values: {
    topic: InquiryTopic;
    name: string;
    email: string;
    subject: string;
    message: string;
  }
): { mailtoUrl: string; formattedSubject: string; formattedBody: string } {
  const meta = TOPIC_META[values.topic];
  const formattedSubject = `${meta.tag} ${values.subject.trim()}`;
  const formattedBody = [
    `Topic: ${meta.label}`,
    `Name: ${values.name.trim()}`,
    `Reply-To Email: ${values.email.trim()}`,
    "",
    values.message.trim(),
  ].join("\n");

  const mailtoUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(
    formattedSubject
  )}&body=${encodeURIComponent(formattedBody)}`;

  return { mailtoUrl, formattedSubject, formattedBody };
}

export function ContactInquiryForm({
  supportEmail,
  onLaunchMailto,
}: ContactInquiryFormProps) {
  const [topic, setTopic] = useState<InquiryTopic>("general");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [prepared, setPrepared] = useState<{
    mailtoUrl: string;
    formattedSubject: string;
    formattedBody: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = "Please enter your name (at least 2 characters).";
    }
    if (!EMAIL_RE.test(email.trim())) {
      next.email = "Please enter a valid email address for replies.";
    }
    if (subject.trim().length < 3) {
      next.subject = "Please add a short subject (at least 3 characters).";
    }
    if (message.trim().length < 10) {
      next.message =
        "Please include enough detail (at least 10 characters; add paper year & Q.No for PYQ feedback).";
    }
    return next;
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    setSubmitError(null);
    setCopyError(null);
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const payload = buildInquiryMailto(supportEmail, {
        topic,
        name,
        email,
        subject,
        message,
      });
      setPrepared(payload);
      setCopied(false);

      if (onLaunchMailto) {
        onLaunchMailto(payload.mailtoUrl);
      } else if (typeof document !== "undefined") {
        const anchor = document.createElement("a");
        anchor.href = payload.mailtoUrl;
        anchor.style.display = "none";
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }
    } catch {
      setSubmitError(
        `Could not launch your email app automatically. Copy the inquiry below and send it to ${supportEmail}.`
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!prepared) return;
    setCopyError(null);
    const fullText = `To: ${supportEmail}\nSubject: ${prepared.formattedSubject}\n\n${prepared.formattedBody}`;
    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== "function"
      ) {
        throw new Error("CLIPBOARD_UNAVAILABLE");
      }
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
    } catch {
      setCopyError(
        `Clipboard access unavailable. Please email ${supportEmail} directly.`
      );
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Compose an Inquiry
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
          Fill in the details below to open a pre-formatted email draft to{" "}
          <span className="font-semibold text-slate-900">{supportEmail}</span>{" "}
          (or copy the structured message directly).
        </p>
      </div>

      {/* Topic Selector */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-bold uppercase tracking-wide text-slate-600">
          Inquiry Topic
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(Object.keys(TOPIC_META) as InquiryTopic[]).map((key) => {
            const active = topic === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(key)}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#0B0F19] bg-[#0B0F19] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {TOPIC_META[key].label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-semibold text-slate-700"
          >
            Your Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            aria-invalid={Boolean(errors.name)}
            placeholder="e.g., Aarav Patil"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />
          {errors.name && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Your Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={Boolean(errors.email)}
            placeholder="you@example.com"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="block text-xs font-semibold text-slate-700"
        >
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
          }}
          aria-invalid={Boolean(errors.subject)}
          placeholder={TOPIC_META[topic].placeholderSubject}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
        />
        {errors.subject && (
          <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
            {errors.subject}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-semibold text-slate-700"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
          }}
          aria-invalid={Boolean(errors.message)}
          placeholder="Describe your question, bug steps (with paper year & Q.No if PYQ-related), or sponsorship details..."
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
        />
        {errors.message && (
          <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
            {errors.message}
          </p>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {submitError}
        </div>
      )}

      {prepared && (
        <div
          role="status"
          className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950"
        >
          <p className="font-semibold">
            Email draft prepared for{" "}
            <span className="underline">{supportEmail}</span>. If your mail app
            did not open automatically, use one of the options below:
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={prepared.mailtoUrl}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Open in Email App</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100/60"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Copied Details!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Copy Inquiry Details</span>
                </>
              )}
            </button>
          </div>
          {copyError && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {copyError}
            </p>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60"
      >
        <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {submitting ? "Preparing Inquiry..." : "Open Email Inquiry →"}
        </span>
      </button>
    </form>
  );
}
