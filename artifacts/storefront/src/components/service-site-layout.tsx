import React, { useEffect, useState } from 'react';
import { Link } from 'wouter';
import type { ServiceSiteContent, StorefrontConfig } from '@workspace/api-client-react';
import { Calendar, Clock, Mail, MapPin, Menu, Phone, X } from 'lucide-react';

function isSafeLinkHref(href?: string | null): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const url = new URL(trimmed);
    return ['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol);
  } catch {
    return false;
  }
}

function phoneHref(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d+]/g, '');
  if (!digits) return null;
  if (digits.startsWith('+')) return `tel:${digits}`;
  return digits.length === 10 ? `tel:1${digits}` : `tel:${digits}`;
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8v3h2.5V21h3z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ServiceSiteShell({
  config,
  storePath,
  pageTitle,
  children,
}: {
  config: StorefrontConfig;
  storePath: (path: string) => string;
  pageTitle?: string;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const content: ServiceSiteContent = config.serviceSiteContent || {};
  const bookingLabel = config.shopNavigationLabel || config.heroCtaLabel || 'Appointments';
  const telLink = phoneHref(content.phone);

  useEffect(() => {
    const fontMap: Record<string, string> = {
      Inter: 'Inter, sans-serif',
      'Playfair Display': '"Outfit", Inter, sans-serif',
      Outfit: 'Outfit, sans-serif',
      'Space Grotesk': '"Space Grotesk", sans-serif',
    };
    const headingFontMap: Record<string, string> = {
      Inter: 'Inter, sans-serif',
      'Playfair Display': '"Playfair Display", Georgia, serif',
      Outfit: 'Outfit, sans-serif',
      'Space Grotesk': '"Space Grotesk", sans-serif',
    };

    document.documentElement.style.setProperty('--brand-primary', config.primaryColor || '#253651');
    document.documentElement.style.setProperty('--brand-accent', config.accentColor || '#dfdfdb');
    document.documentElement.style.setProperty('--brand-font', fontMap[config.fontFamily] || 'Outfit, Inter, sans-serif');
    document.documentElement.style.setProperty('--brand-heading-font', headingFontMap[config.fontFamily] || '"Playfair Display", Georgia, serif');
    document.documentElement.style.setProperty('--brand-radius', config.buttonStyle === 'rounded' ? '9999px' : '0px');

    document.title = pageTitle ? `${pageTitle} — ${config.name}` : config.name;
    const description = config.heroSubtitle || `${config.name} — Schedule your appointment online.`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description);

    const existingIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const previousIconHref = existingIcon?.getAttribute('href') ?? null;
    const previousIconType = existingIcon?.getAttribute('type') ?? null;
    if (content.faviconUrl && existingIcon) {
      existingIcon.setAttribute('href', content.faviconUrl);
      existingIcon.removeAttribute('type');
    }

    return () => {
      ['--brand-primary', '--brand-accent', '--brand-font', '--brand-heading-font', '--brand-radius'].forEach((prop) =>
        document.documentElement.style.removeProperty(prop),
      );
      if (existingIcon && previousIconHref) {
        existingIcon.setAttribute('href', previousIconHref);
        if (previousIconType) existingIcon.setAttribute('type', previousIconType);
      }
    };
  }, [config, content.faviconUrl, pageTitle]);

  return (
    <div
      className="min-h-[100dvh] flex flex-col bg-white text-stone-900"
      style={{ fontFamily: 'var(--brand-font)' }}
    >
      {config.announcementBar && (
        <div className="bg-[var(--brand-primary)] px-4 py-2 text-center text-[11px] font-medium tracking-[0.12em] text-white">
          {config.announcementBar}
        </div>
      )}

      <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-5 md:h-24 md:px-10">
          <Link
            href={storePath('/')}
            className="flex min-w-0 items-center gap-3"
            onClick={() => setMobileMenuOpen(false)}
          >
            {config.logoImageUrl ? (
              <img
                src={config.logoImageUrl}
                alt={config.name}
                className="h-14 w-auto max-w-[200px] object-contain object-left md:h-16"
              />
            ) : (
              <span
                className="truncate text-2xl font-medium tracking-tight text-stone-900"
                style={{ fontFamily: 'var(--brand-heading-font)' }}
              >
                {config.logoText || config.name}
              </span>
            )}
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <Link
              href={storePath('/')}
              className="text-xs font-medium uppercase tracking-[0.16em] text-stone-600 transition-colors hover:text-stone-950"
            >
              Home
            </Link>
            <a
              href={`${storePath('/')}#services`}
              className="text-xs font-medium uppercase tracking-[0.16em] text-stone-600 transition-colors hover:text-stone-950"
            >
              Services
            </a>
            <a
              href={`${storePath('/')}#pricing`}
              className="text-xs font-medium uppercase tracking-[0.16em] text-stone-600 transition-colors hover:text-stone-950"
            >
              Pricing
            </a>

            <div className="flex items-center gap-3 pl-2">
              {content.facebookUrl && isSafeLinkHref(content.facebookUrl) && (
                <a
                  href={content.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${config.name} on Facebook`}
                  className="grid h-9 w-9 place-items-center text-stone-600 transition-colors hover:text-[var(--brand-primary)]"
                >
                  <FacebookIcon className="h-5 w-5" />
                </a>
              )}
              {content.instagramUrl && isSafeLinkHref(content.instagramUrl) && (
                <a
                  href={content.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${config.name} on Instagram`}
                  className="grid h-9 w-9 place-items-center text-stone-600 transition-colors hover:text-[var(--brand-primary)]"
                >
                  <InstagramIcon className="h-5 w-5" />
                </a>
              )}
              <Link
                href={storePath('/appointments')}
                className="storefront-button inline-flex h-11 items-center gap-2 bg-[var(--brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-90"
              >
                {bookingLabel}
              </Link>
            </div>
          </nav>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center text-stone-800 md:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-stone-200 bg-white px-5 py-6 md:hidden">
            <div className="flex flex-col gap-4">
              <Link
                href={storePath('/')}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium uppercase tracking-[0.14em] text-stone-800"
              >
                Home
              </Link>
              <a
                href={`${storePath('/')}#services`}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium uppercase tracking-[0.14em] text-stone-600"
              >
                Services
              </a>
              <a
                href={`${storePath('/')}#pricing`}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium uppercase tracking-[0.14em] text-stone-600"
              >
                Pricing
              </a>
              <Link
                href={storePath('/appointments')}
                onClick={() => setMobileMenuOpen(false)}
                className="storefront-button mt-2 inline-flex h-12 items-center justify-center bg-[var(--brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white"
              >
                {bookingLabel}
              </Link>
              {telLink && (
                <a
                  href={telLink}
                  className="inline-flex items-center gap-2 pt-2 text-sm text-stone-600"
                >
                  <Phone className="h-4 w-4" />
                  {content.phone}
                </a>
              )}
              {content.facebookUrl && isSafeLinkHref(content.facebookUrl) && (
                <a
                  href={content.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-stone-600"
                >
                  <FacebookIcon className="h-4 w-4" />
                  Facebook
                </a>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-stone-200 bg-[#f6f5f2] text-stone-700">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-14 md:grid-cols-3 md:px-10 md:py-16">
          {/* Hours */}
          <div>
            <h2
              className="text-lg font-medium text-stone-900"
              style={{ fontFamily: 'var(--brand-heading-font)' }}
            >
              Hours
            </h2>
            {content.hours && content.hours.length > 0 ? (
              <ul className="mt-4 space-y-3 text-sm leading-6">
                {content.hours.map((entry, idx) => (
                  <li key={`${entry.days}-${idx}`}>
                    <p className="font-medium text-stone-900">{entry.days}</p>
                    <p className="text-stone-600">{entry.hours}</p>
                    {entry.note && <p className="text-xs italic text-stone-500">{entry.note}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-stone-500">By appointment</p>
            )}
          </div>

          {/* Follow */}
          <div>
            <h2
              className="text-lg font-medium text-stone-900"
              style={{ fontFamily: 'var(--brand-heading-font)' }}
            >
              Follow
            </h2>
            <div className="mt-4 flex flex-col gap-2.5 text-sm">
              {content.facebookUrl && isSafeLinkHref(content.facebookUrl) && (
                <a
                  href={content.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-stone-700 underline underline-offset-4 transition-colors hover:text-[var(--brand-primary)]"
                >
                  <FacebookIcon className="h-4 w-4" />
                  Facebook
                </a>
              )}
              {content.instagramUrl && isSafeLinkHref(content.instagramUrl) && (
                <a
                  href={content.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-stone-700 underline underline-offset-4 transition-colors hover:text-[var(--brand-primary)]"
                >
                  <InstagramIcon className="h-4 w-4" />
                  Instagram
                </a>
              )}
              <Link
                href={storePath('/appointments')}
                className="mt-2 inline-flex items-center gap-2 font-medium text-[var(--brand-primary)] underline underline-offset-4"
              >
                <Calendar className="h-4 w-4" />
                {bookingLabel}
              </Link>
            </div>
          </div>

          {/* Contact & Location */}
          <div>
            <h2
              className="text-lg font-medium text-stone-900"
              style={{ fontFamily: 'var(--brand-heading-font)' }}
            >
              {config.name}
            </h2>
            <div className="mt-4 space-y-2.5 text-sm leading-6">
              {(content.addressLine1 || content.addressLine2) && (
                <div className="flex items-start gap-2.5 text-stone-600">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                  <div>
                    {content.addressLine1 && <p>{content.addressLine1}</p>}
                    {content.addressLine2 && <p>{content.addressLine2}</p>}
                  </div>
                </div>
              )}
              {content.email && (
                <p>
                  <a
                    href={`mailto:${content.email}`}
                    className="inline-flex items-center gap-2.5 text-stone-700 underline underline-offset-4 transition-colors hover:text-[var(--brand-primary)]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                    {content.email}
                  </a>
                </p>
              )}
              {content.phone && telLink && (
                <p>
                  <a
                    href={telLink}
                    className="inline-flex items-center gap-2.5 text-stone-700 underline underline-offset-4 transition-colors hover:text-[var(--brand-primary)]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                    {content.phone}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-stone-200/80">
          <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-stone-500 sm:flex-row md:px-10">
            <p>© {new Date().getFullYear()} {config.name}. All rights reserved.</p>
            {content.hours && content.hours.length > 0 && (
              <p className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                By appointment
              </p>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export function ServiceSiteHome({
  config,
  storePath,
}: {
  config: StorefrontConfig;
  storePath: (path: string) => string;
}) {
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [aboutImageFailed, setAboutImageFailed] = useState(false);

  useEffect(() => setHeroImageFailed(false), [config.heroImageUrl]);
  useEffect(() => setAboutImageFailed(false), [config.serviceSiteContent?.aboutImageUrl]);

  const content: ServiceSiteContent = config.serviceSiteContent || {};
  const sections = config.homepageSections || { showDiscovery: true, showValues: true, showFeatured: true };
  const services = content.services || [];
  const pricingGroups = content.pricingGroups || [];
  const secondaryHref = isSafeLinkHref(content.heroSecondaryCtaHref)
    ? content.heroSecondaryCtaHref!
    : phoneHref(content.phone);
  const telLink = phoneHref(content.phone);

  return (
    <>
      {/* ── Section 1: Hero ──────────────────────────────────────────────── */}
      <section className="relative flex min-h-[580px] items-center overflow-hidden bg-[#1e1f1e] text-white md:min-h-[680px]">
        {config.heroImageUrl && !heroImageFailed ? (
          <img
            src={config.heroImageUrl}
            alt=""
            onError={() => setHeroImageFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[73%_45%]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1f2428] via-[#253651] to-[#1a1c1e]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/80 via-stone-950/55 to-stone-950/20" />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-24 md:px-10 md:py-32">
          <div className="max-w-2xl">
            {config.heroEyebrow && (
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.26em] text-stone-300">
                {config.heroEyebrow}
              </p>
            )}
            <h1
              className="text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-white sm:text-5xl md:text-6xl lg:text-7xl"
              style={{ fontFamily: 'var(--brand-heading-font)' }}
            >
              {config.heroTitle || config.name}
            </h1>
            {config.heroSubtitle && (
              <p className="mt-6 max-w-xl text-base leading-7 text-stone-200 md:text-lg md:leading-8">
                {config.heroSubtitle}
              </p>
            )}

            <div className="mt-10 flex flex-wrap items-center gap-4">
              {secondaryHref && (content.heroSecondaryCtaLabel || 'Contact Us') && (
                <a
                  href={secondaryHref}
                  className="storefront-button inline-flex h-12 items-center justify-center border border-white/80 bg-white/10 px-7 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-stone-950"
                >
                  {content.heroSecondaryCtaLabel || 'Contact Us'}
                </a>
              )}
              <Link
                href={storePath('/appointments')}
                className="storefront-button inline-flex h-12 items-center justify-center bg-[var(--brand-primary)] px-8 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-sm transition-opacity hover:opacity-90"
              >
                {config.heroCtaLabel || 'Appointments'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 2: Meet Your Therapist / About ───────────────────────── */}
      {sections.showDiscovery && (content.aboutHeading || content.aboutName || content.aboutBio) && (
        <section id="about" className="bg-[#f8f7f4] py-20 md:py-28">
          <div className="mx-auto grid max-w-[1160px] items-center gap-12 px-5 md:grid-cols-[0.85fr_1.15fr] md:gap-16 md:px-10">
            {content.aboutImageUrl && !aboutImageFailed ? (
              <div className="mx-auto w-full max-w-md overflow-hidden bg-stone-200 shadow-md">
                <img
                  src={content.aboutImageUrl}
                  alt={content.aboutName || config.name}
                  onError={() => setAboutImageFailed(true)}
                  className="aspect-[2/3] w-full object-cover object-top"
                />
              </div>
            ) : (
              <div className="mx-auto grid aspect-[4/5] w-full max-w-md place-items-center bg-stone-200 text-stone-400">
                <span className="text-xs uppercase tracking-[0.2em]">{content.aboutName || config.name}</span>
              </div>
            )}

            <div>
              {content.aboutHeading && (
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-primary)]">
                  {content.aboutHeading}
                </p>
              )}
              {content.aboutName && (
                <h2
                  className="mt-3 text-4xl font-normal tracking-[-0.02em] text-stone-900 md:text-5xl"
                  style={{ fontFamily: 'var(--brand-heading-font)' }}
                >
                  {content.aboutName}
                </h2>
              )}
              {content.aboutRole && (
                <p className="mt-2 text-base font-medium text-stone-500">{content.aboutRole}</p>
              )}
              {content.aboutBio && (
                <p className="mt-6 text-base leading-8 text-stone-600 md:text-lg md:leading-8">
                  {content.aboutBio}
                </p>
              )}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href={storePath('/appointments')}
                  className="storefront-button inline-flex h-11 items-center bg-[var(--brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-90"
                >
                  Book a Session
                </Link>
                {content.phone && telLink && (
                  <a
                    href={telLink}
                    className="inline-flex items-center gap-2 text-sm font-medium text-stone-700 underline underline-offset-4 hover:text-[var(--brand-primary)]"
                  >
                    <Phone className="h-4 w-4" />
                    {content.phone}
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Section 3: Services (Dark Editorial Band) ────────────────────── */}
      {sections.showValues && services.length > 0 && (
        <section id="services" className="bg-[#2a2829] py-20 text-stone-100 md:py-28">
          <div className="mx-auto max-w-[1160px] px-5 md:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <h2
                className="text-4xl font-normal tracking-[-0.02em] text-white md:text-5xl"
                style={{ fontFamily: 'var(--brand-heading-font)' }}
              >
                {content.servicesHeading || 'Services'}
              </h2>
              <div className="mx-auto mt-5 h-px w-16 bg-stone-500/70" />
            </div>

            <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <div
                  key={service.id}
                  className="border border-white/10 bg-white/[0.03] p-7 transition-colors hover:border-white/25"
                >
                  <h3
                    className="text-2xl font-normal text-white"
                    style={{ fontFamily: 'var(--brand-heading-font)' }}
                  >
                    {service.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-stone-300">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-14 text-center">
              <Link
                href={storePath('/appointments')}
                className="storefront-button inline-flex h-12 items-center justify-center bg-white px-10 text-xs font-semibold uppercase tracking-[0.18em] text-stone-950 transition-opacity hover:opacity-90"
              >
                {content.servicesCtaLabel || 'Book'}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Section 4: Pricing Guide ─────────────────────────────────────── */}
      {sections.showFeatured && pricingGroups.length > 0 && (
        <section id="pricing" className="bg-white py-20 md:py-28">
          <div className="mx-auto max-w-[1160px] px-5 md:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <h2
                className="text-4xl font-normal tracking-[-0.02em] text-stone-900 md:text-5xl"
                style={{ fontFamily: 'var(--brand-heading-font)' }}
              >
                {content.pricingHeading || 'Pricing Guide'}
              </h2>
              <div className="mx-auto mt-5 h-px w-16 bg-stone-300" />
            </div>

            <div className="mt-14 grid gap-8 md:grid-cols-3">
              {pricingGroups.map((group) => (
                <div
                  key={group.id}
                  className="flex flex-col border border-stone-200 bg-[#fafaf8] p-7 md:p-8"
                >
                  <h3
                    className="text-2xl font-normal text-stone-900"
                    style={{ fontFamily: 'var(--brand-heading-font)' }}
                  >
                    {group.title}
                  </h3>

                  {group.items.length > 0 && (
                    <ul className="mt-6 flex-1 divide-y divide-stone-200/80">
                      {group.items.map((item, idx) => (
                        <li
                          key={`${group.id}-${idx}`}
                          className="flex items-baseline justify-between gap-4 py-3 text-sm"
                        >
                          <span className="text-stone-700">{item.label}</span>
                          {item.price && (
                            <span className="shrink-0 font-semibold tabular-nums text-stone-950">
                              {item.price}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {group.note && (
                    <div className="mt-6 flex flex-1 flex-col justify-between gap-5">
                      <p className="text-base leading-7 text-stone-600">{group.note}</p>
                      {content.phone && telLink && (
                        <a
                          href={telLink}
                          className="storefront-button inline-flex h-11 items-center justify-center gap-2 border border-[var(--brand-primary)] px-5 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-white"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {content.phone}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-14 text-center">
              <Link
                href={storePath('/appointments')}
                className="storefront-button inline-flex h-12 items-center justify-center bg-[var(--brand-primary)] px-9 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-90"
              >
                {config.heroCtaLabel || 'Book an Appointment'}
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
