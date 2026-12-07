import { useEffect, useState } from 'react';
import { useParams } from 'wouter';
import { useGetStorefrontConfig } from '@workspace/api-client-react';
import { useStorefront } from '@/context/StorefrontContext';
import { ServiceSiteShell } from '@/components/service-site-layout';
import { ExternalLink, Mail, Phone } from 'lucide-react';

function isHttpsUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    return new URL(value.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

function isAcuityEmbed(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.endsWith('squarespacescheduling.com') || host.endsWith('acuityscheduling.com');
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

export default function StorefrontAppointments() {
  const { storeSlug: paramSlug } = useParams();
  const { slug: contextSlug, isCustomDomain, resolving, storePath: ctxStorePath } = useStorefront();
  const storeSlug = isCustomDomain ? (contextSlug ?? '') : (paramSlug ?? '');
  const sp = (path: string) => ctxStorePath(path, storeSlug);
  const [storefrontEnabled, setStorefrontEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/feature-flags')
      .then((r) => r.json())
      .then((flags: { featureB2CStorefront?: boolean }) => setStorefrontEnabled(flags?.featureB2CStorefront !== false))
      .catch(() => setStorefrontEnabled(true));
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: config, isLoading } = useGetStorefrontConfig(storeSlug, {
    query: { enabled: !!storeSlug && storefrontEnabled !== false } as any,
  });

  const content = config?.serviceSiteContent || {};
  const embedUrl = isHttpsUrl(content.bookingEmbedUrl) ? content.bookingEmbedUrl!.trim() : null;

  useEffect(() => {
    if (!embedUrl || !isAcuityEmbed(embedUrl)) return;
    const scriptSrc = 'https://embed.acuityscheduling.com/js/embed.js';
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${scriptSrc}"]`);
    if (existing) return;
    const script = document.createElement('script');
    script.src = scriptSrc;
    script.type = 'text/javascript';
    script.async = true;
    document.body.appendChild(script);
  }, [embedUrl]);

  if (resolving || storefrontEnabled === null || isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-stone-50 text-xs uppercase tracking-[0.2em] text-stone-500">
        Loading appointments
      </div>
    );
  }

  if (storefrontEnabled === false) {
    return (
      <div className="grid min-h-screen place-items-center bg-stone-50 p-6 text-center">
        <div className="max-w-sm space-y-4">
          <h1 className="font-serif text-4xl">Coming soon</h1>
          <p className="text-sm text-stone-500">Online booking is temporarily unavailable. Please check back later.</p>
        </div>
      </div>
    );
  }

  if (!config) {
    return <div className="grid min-h-screen place-items-center text-sm text-stone-500">Store not found.</div>;
  }

  const telLink = phoneHref(content.phone);

  return (
    <ServiceSiteShell config={config} storePath={sp} pageTitle="Appointments">
      <section className="border-b border-stone-200 bg-[#f8f7f4] py-14 md:py-20">
        <div className="mx-auto max-w-[960px] px-5 text-center md:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-primary)]">
            Schedule Online
          </p>
          <h1
            className="mt-3 text-4xl font-normal tracking-[-0.02em] text-stone-900 md:text-5xl"
            style={{ fontFamily: 'var(--brand-heading-font)' }}
          >
            {content.bookingPageTitle || 'Book an appointment.'}
          </h1>
          {content.bookingPageSubtitle && (
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-stone-600">
              {content.bookingPageSubtitle}
            </p>
          )}
          {content.bookingNotice && (
            <p className="mx-auto mt-4 max-w-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-700">
              {content.bookingNotice}
            </p>
          )}
          {(content.phone || content.email) && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-sm text-stone-700">
              {content.phone && telLink && (
                <a
                  href={telLink}
                  className="inline-flex items-center gap-2 underline underline-offset-4 hover:text-[var(--brand-primary)]"
                >
                  <Phone className="h-4 w-4 text-[var(--brand-primary)]" />
                  {content.phone}
                </a>
              )}
              {content.email && (
                <a
                  href={`mailto:${content.email}`}
                  className="inline-flex items-center gap-2 underline underline-offset-4 hover:text-[var(--brand-primary)]"
                >
                  <Mail className="h-4 w-4 text-[var(--brand-primary)]" />
                  {content.email}
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="bg-white py-10 md:py-16">
        <div className="mx-auto max-w-[960px] px-5 md:px-10">
          {embedUrl ? (
            <div className="space-y-4">
              <div className="overflow-hidden border border-stone-200 bg-white shadow-sm">
                <iframe
                  title="Schedule Appointment"
                  src={embedUrl}
                  width="100%"
                  height="860"
                  frameBorder="0"
                  allow="payment"
                  className="min-h-[820px] w-full border-0"
                />
              </div>
              <p className="text-center text-xs text-stone-500">
                Having trouble viewing the scheduler?{' '}
                <a
                  href={embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[var(--brand-primary)] underline underline-offset-4"
                >
                  Open booking calendar in a new tab
                  <ExternalLink className="h-3 w-3" />
                </a>
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-lg border border-stone-200 bg-[#fafaf8] p-8 text-center">
              <h2
                className="text-2xl font-normal text-stone-900"
                style={{ fontFamily: 'var(--brand-heading-font)' }}
              >
                Call or email to schedule
              </h2>
              <p className="mt-3 text-sm leading-6 text-stone-600">
                Online booking is not configured yet. Please reach out directly to reserve your session.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                {content.phone && telLink && (
                  <a
                    href={telLink}
                    className="storefront-button inline-flex h-11 items-center gap-2 bg-[var(--brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.15em] text-white"
                  >
                    <Phone className="h-4 w-4" />
                    Call {content.phone}
                  </a>
                )}
                {content.email && (
                  <a
                    href={`mailto:${content.email}`}
                    className="storefront-button inline-flex h-11 items-center gap-2 border border-stone-300 bg-white px-6 text-xs font-semibold uppercase tracking-[0.15em] text-stone-800"
                  >
                    <Mail className="h-4 w-4" />
                    Email Us
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </ServiceSiteShell>
  );
}
