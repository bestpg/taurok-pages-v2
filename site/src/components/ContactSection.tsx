import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import { GothicFrame, QuatrefoilCrest } from './GothicFrame';

const PROJECT_SCOPES = [
  'Interactive Web / 3D',
  'Design System',
  'Editorial Website',
  'Frontend Advisory',
] as const;

const BUDGET_RANGES = [
  'Under £10,000',
  '£10,000 – £25,000',
  '£25,000 – £50,000',
  '£50,000+',
  'Unsure — let us discuss',
];

interface FormValues {
  name: string;
  email: string;
  scope: string;
  budget: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

const INITIAL_VALUES: FormValues = {
  name: '',
  email: '',
  scope: PROJECT_SCOPES[0],
  budget: BUDGET_RANGES[1],
  message: '',
};

const EMAIL_ADDRESS = 'hello@rowthorne.studio';

export const ContactSection: React.FC = () => {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<
    (FormValues & { sentAt: string; reference: string }) | null
  >(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const validate = (data: FormValues): FormErrors => {
    const next: FormErrors = {};
    if (data.name.trim().length < 2) {
      next.name = 'Please enter your name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(data.email.trim())) {
      next.email = 'Please provide a valid email address.';
    }
    if (data.message.trim().length < 18) {
      next.message =
        'Please share a short outline of your project (at least 18 characters).';
    }
    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validate(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    window.setTimeout(() => {
      const now = new Date();
      const formatted = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const refNum = `RT-${String(now.getFullYear()).slice(-2)}${String(
        Math.floor(1000 + Math.random() * 9000),
      )}`;
      setSubmittedReceipt({
        ...values,
        sentAt: formatted,
        reference: refNum,
      });
      setSubmitting(false);
    }, 450);
  };

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(EMAIL_ADDRESS).catch(() => {});
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2400);
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setSubmittedReceipt(null);
  };

  return (
    <section
      id="contact"
      className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <GothicFrame
        cornerSize="lg"
        showMedallions
        innerClassName="p-6 sm:p-10 lg:p-14"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Studio Correspondence Info */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="font-display text-base italic text-brass">
                Correspondence
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
                Start a conversation
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted">
                Available for select frontend architecture, WebGL interactive
                builds, and design-system commissions starting in Q1 2027. I
                typically reply within two business days.
              </p>

              <div className="brass-rule-pattern my-8 opacity-55" />

              <dl className="space-y-5 text-sm">
                <div>
                  <dt className="text-xs text-ink-faint">Direct Email</dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-3">
                    <a
                      href={`mailto:${EMAIL_ADDRESS}`}
                      className="inline-flex items-center gap-2 font-mono text-sm text-ink transition-colors hover:text-brass"
                    >
                      <Mail className="h-4 w-4 text-brass" />
                      {EMAIL_ADDRESS}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex items-center gap-1 border border-border-ornate bg-surface-raised px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brass hover:text-ink whitespace-nowrap shrink-0"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3 w-3 text-brass" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-ink-faint">Studio Location</dt>
                  <dd className="mt-1.5 inline-flex items-center gap-2 text-ink">
                    <MapPin className="h-4 w-4 text-brass" />
                    Edinburgh, Scotland · Europe/London (GMT)
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-ink-faint">Profiles</dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-muted">
                    {[
                      { label: 'GitHub', href: 'https://github.com' },
                      { label: 'CodePen', href: 'https://codepen.io' },
                      { label: 'LinkedIn', href: 'https://linkedin.com' },
                      { label: 'Are.na', href: 'https://are.na' },
                    ].map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="border-b border-transparent pb-0.5 transition-colors hover:border-brass hover:text-brass whitespace-nowrap shrink-0"
                      >
                        {link.label}
                      </a>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-10 hidden items-center gap-3 border-t border-border-hair pt-6 text-xs text-ink-faint lg:flex">
              <QuatrefoilCrest className="h-8 w-8 shrink-0 opacity-75" />
              <p className="leading-relaxed">
                Prefer a brief technical review before committing? Include a
                link to your Figma deck or repository.
              </p>
            </div>
          </div>

          {/* Right Column: Accessible Contact Form or Confirmation Receipt */}
          <div className="lg:col-span-7">
            {submittedReceipt ? (
              <div
                className="flex h-full flex-col justify-between border border-brass/65 bg-surface-raised p-6 sm:p-8"
                role="status"
                aria-live="polite"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-border-hair pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center border border-brass bg-oxblood/85 text-brass-bright">
                        <Check className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-xs tabular-nums text-brass">
                          Inquiry Recorded · {submittedReceipt.reference}
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-ink">
                          Thank you, {submittedReceipt.name}
                        </h3>
                      </div>
                    </div>
                    <QuatrefoilCrest className="hidden h-9 w-9 opacity-70 sm:block" />
                  </div>

                  <p className="mt-5 text-sm leading-relaxed text-ink-muted">
                    Your note has been logged at{' '}
                    <span className="font-mono tabular-nums text-ink">
                      {submittedReceipt.sentAt}
                    </span>
                    . A copy will be answered at{' '}
                    <span className="text-ink">{submittedReceipt.email}</span>{' '}
                    within two business days.
                  </p>

                  <dl className="mt-6 grid grid-cols-1 gap-4 border-y border-border-hair py-5 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-ink-faint">Project Scope</dt>
                      <dd className="mt-1 text-sm text-ink">
                        {submittedReceipt.scope}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-faint">Estimated Budget</dt>
                      <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                        {submittedReceipt.budget}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-ink-faint">Message</dt>
                      <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">
                        {submittedReceipt.message}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="border border-brass bg-brass px-5 py-2.5 text-xs font-semibold text-[#120d09] transition-colors hover:bg-brass-bright whitespace-nowrap shrink-0"
                  >
                    Send Another Message
                  </button>
                  <span className="text-xs italic text-ink-faint font-display">
                    Edinburgh Archive
                  </span>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-6"
                aria-label="Project inquiry form"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-ink"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={values.name}
                      onChange={(e) => {
                        setValues((v) => ({ ...v, name: e.target.value }));
                        if (errors.name)
                          setErrors((err) => ({ ...err, name: undefined }));
                      }}
                      placeholder="Clara Henderson"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'err-name' : undefined}
                      className="mt-2 w-full border border-border-ornate bg-surface-inset px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-brass focus:outline-none"
                    />
                    {errors.name && (
                      <p
                        id="err-name"
                        className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#e08b7e] dark:text-[#e5988c]"
                        role="alert"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-ink"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={values.email}
                      onChange={(e) => {
                        setValues((v) => ({ ...v, email: e.target.value }));
                        if (errors.email)
                          setErrors((err) => ({ ...err, email: undefined }));
                      }}
                      placeholder="clara@studio.co.uk"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'err-email' : undefined}
                      className="mt-2 w-full border border-border-ornate bg-surface-inset px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-brass focus:outline-none"
                    />
                    {errors.email && (
                      <p
                        id="err-email"
                        className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#e08b7e] dark:text-[#e5988c]"
                        role="alert"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                {/* Project Scope Interactive Segmented Selector */}
                <fieldset>
                  <legend className="text-xs font-medium text-ink">
                    Project Scope
                  </legend>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PROJECT_SCOPES.map((scope) => {
                      const selected = values.scope === scope;
                      return (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => setValues((v) => ({ ...v, scope }))}
                          aria-pressed={selected}
                          className={`border px-3.5 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                            selected
                              ? 'border-brass bg-walnut text-brass-bright'
                              : 'border-border-hair bg-surface-inset text-ink-muted hover:border-border-ornate hover:text-ink'
                          }`}
                        >
                          {scope}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Budget Range Select */}
                <div>
                  <label
                    htmlFor="contact-budget"
                    className="block text-xs font-medium text-ink"
                  >
                    Estimated Budget
                  </label>
                  <select
                    id="contact-budget"
                    name="budget"
                    value={values.budget}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, budget: e.target.value }))
                    }
                    className="mt-2 w-full border border-border-ornate bg-surface-inset px-3.5 py-2.5 text-sm text-ink transition-colors focus:border-brass focus:outline-none"
                  >
                    {BUDGET_RANGES.map((range) => (
                      <option key={range} value={range}>
                        {range}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Message Textarea */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-ink"
                    >
                      Project Details
                    </label>
                    <span className="font-mono text-[11px] tabular-nums text-ink-faint">
                      {values.message.length} characters
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    value={values.message}
                    onChange={(e) => {
                      setValues((v) => ({ ...v, message: e.target.value }));
                      if (errors.message)
                        setErrors((err) => ({ ...err, message: undefined }));
                    }}
                    placeholder="Share your goals, target launch window, and any references or existing repositories..."
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'err-message' : undefined}
                    className="mt-2 w-full resize-y border border-border-ornate bg-surface-inset px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-faint transition-colors focus:border-brass focus:outline-none"
                  />
                  {errors.message && (
                    <p
                      id="err-message"
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#e08b7e] dark:text-[#e5988c]"
                      role="alert"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 border border-brass bg-brass px-6 py-3 text-xs font-semibold text-[#120d09] transition-colors hover:bg-brass-bright disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Sending…' : 'Send Message'}
                  </button>
                  <p className="text-xs text-ink-faint">
                    Replies sent directly from Edinburgh · no mailing lists.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </GothicFrame>
    </section>
  );
};
