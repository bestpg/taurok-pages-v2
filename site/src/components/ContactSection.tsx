import React from 'react';
import { ArrowUpRight, Download, Mail, MapPin } from 'lucide-react';
import { useI18n, type L10n } from '../i18n';
import { GothicFrame } from './GothicFrame';

const EMAIL = 'mario.taurok@proton.me';
const LINKEDIN = 'https://www.linkedin.com/in/mario-taurok/';
const GITHUB = 'https://github.com/bestpg';
const CV = 'Mario-Taurok-Lebenslauf.pdf';

const GithubIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.36 1.09 2.94.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
  </svg>
);

const LinkedinIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.5 4.78 5.75V21h-4v-5.1c0-1.22-.02-2.8-1.9-2.8-1.9 0-2.2 1.34-2.2 2.71V21h-4z" />
  </svg>
);

const COPY = {
  kicker: { de: 'Kontakt', en: 'Contact' },
  title: { de: 'Schreib mir', en: 'Drop me a message' },
  lead: {
    de: 'Du hast einen Platz für ein Ferialpraktikum frei oder willst etwas zu einem Projekt wissen? Meld dich gerne direkt per Mail.',
    en: 'Got an open spot for a summer internship or a question about one of my projects? Shoot me an email.',
  },
  email: { de: 'E-Mail schreiben', en: 'Send email' },
  linkedin: { de: 'LinkedIn', en: 'LinkedIn' },
  github: { de: 'GitHub', en: 'GitHub' },
  cv: { de: 'Lebenslauf herunterladen', en: 'Download CV' },
  location: { de: 'Wien, Österreich', en: 'Vienna, Austria' },
};

const SOCIALS: Array<{ href: string; label: L10n; icon: React.ReactNode }> = [
  { href: LINKEDIN, label: COPY.linkedin, icon: <LinkedinIcon /> },
  { href: GITHUB, label: COPY.github, icon: <GithubIcon /> },
];

const ContactSectionComponent: React.FC = () => {
  const { t } = useI18n();

  return (
    <section id="contact" className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <p className="font-display text-base italic text-brass">{t(COPY.kicker)}</p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
            {t(COPY.title)}
          </h2>
          <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-ink-muted">{t(COPY.lead)}</p>

          <p className="mt-6 inline-flex items-center gap-2 text-xs text-ink-faint">
            <MapPin className="h-3.5 w-3.5 text-brass" />
            {t(COPY.location)}
          </p>
        </div>

        <div className="lg:col-span-7">
          <GothicFrame cornerSize="md" showMedallions className="h-full" innerClassName="p-6 sm:p-8">
            <div className="flex flex-col gap-4">
              <a
                href={`mailto:${EMAIL}`}
                className="group flex items-center justify-between gap-4 border border-accent bg-accent px-5 py-4 text-[#F2EFE7] transition-colors hover:bg-accent-hover"
              >
                <span className="inline-flex items-center gap-3">
                  <Mail className="h-5 w-5" />
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold">{t(COPY.email)}</span>
                    <span className="font-mono text-xs opacity-80">{EMAIL}</span>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4" />
              </a>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SOCIALS.map((social) => (
                  <a
                    key={social.href}
                    href={social.href}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center justify-between gap-3 border border-border-ornate bg-surface px-4 py-3 text-sm text-ink transition-colors hover:border-brass hover:text-brass"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span className="text-brass">{social.icon}</span>
                      {t(social.label)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-ink-faint" />
                  </a>
                ))}
              </div>

              <a
                href={CV}
                download
                className="inline-flex items-center justify-between gap-3 border border-border-ornate bg-surface px-4 py-3 text-sm text-ink transition-colors hover:border-brass hover:text-brass"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Download className="h-4 w-4 text-brass" />
                  {t(COPY.cv)}
                </span>
                <span className="font-mono text-[11px] text-ink-faint">PDF</span>
              </a>
            </div>
          </GothicFrame>
        </div>
      </div>
    </section>
  );
};

// Memoized: static props; only re-renders on language change via context.
export const ContactSection = React.memo(ContactSectionComponent);