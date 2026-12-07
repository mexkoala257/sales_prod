import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ServiceSiteHome, ServiceSiteShell } from '../service-site-layout';
import { MRAE_STORE_PRESET } from '@/lib/service-site-presets';
import type { StorefrontConfig } from '@workspace/api-client-react';

function buildMRaeConfig(overrides: Partial<StorefrontConfig> = {}): StorefrontConfig {
  return {
    id: 99,
    name: MRAE_STORE_PRESET.name,
    slug: MRAE_STORE_PRESET.slug,
    logoText: MRAE_STORE_PRESET.logoText,
    logoImageUrl: MRAE_STORE_PRESET.logoImageUrl,
    announcementBar: null,
    primaryColor: MRAE_STORE_PRESET.primaryColor,
    accentColor: MRAE_STORE_PRESET.accentColor,
    fontFamily: MRAE_STORE_PRESET.fontFamily,
    heroEyebrow: MRAE_STORE_PRESET.heroEyebrow,
    heroTitle: MRAE_STORE_PRESET.heroTitle,
    heroSubtitle: MRAE_STORE_PRESET.heroSubtitle,
    heroImageUrl: MRAE_STORE_PRESET.heroImageUrl,
    heroCtaLabel: MRAE_STORE_PRESET.heroCtaLabel,
    shopNavigationLabel: MRAE_STORE_PRESET.shopNavigationLabel,
    featuredSectionTitle: null,
    featuredSectionDescription: null,
    featuredProductLimit: 4,
    discoveryTiles: null,
    homepageLayout: 'service_booking',
    homepageSections: { showDiscovery: true, showValues: true, showFeatured: true },
    serviceSiteContent: structuredClone(MRAE_STORE_PRESET.serviceSiteContent),
    buttonStyle: 'square',
    ...overrides,
  };
}

describe('ServiceSiteShell + ServiceSiteHome (mRae Therapeutic Massage)', () => {
  afterEach(() => {
    cleanup();
  });
  it('renders all sections, services, pricing, contact info, and booking links without retail chrome', () => {
    const config = buildMRaeConfig();
    const storePath = (p: string) => p;

    render(
      <ServiceSiteShell config={config} storePath={storePath}>
        <ServiceSiteHome config={config} storePath={storePath} />
      </ServiceSiteShell>,
    );

    // Hero & contact CTA
    expect(screen.getByRole('heading', { level: 1, name: 'mRae Therapeutic Massage' })).toBeInTheDocument();
    expect(screen.getByText('Welcome To')).toBeInTheDocument();
    const contactLink = screen.getByRole('link', { name: 'Contact Us' });
    expect(contactLink).toHaveAttribute('href', 'tel:16052151579');

    // Booking links route to /appointments in custom-domain mode
    const appointmentLinks = screen.getAllByRole('link', { name: 'Appointments' });
    expect(appointmentLinks.length).toBeGreaterThanOrEqual(2);
    appointmentLinks.forEach((link) => expect(link).toHaveAttribute('href', '/appointments'));

    // Therapist bio
    expect(screen.getByText('Meet your Therapist')).toBeInTheDocument();
    expect(screen.getByText('Megan Ramirez')).toBeInTheDocument();
    expect(screen.getByText('Therapist and Owner')).toBeInTheDocument();

    // All 5 services
    for (const service of ['Swedish', 'Deep Tissue', 'Prenatal', 'Cupping', 'Hot Stone']) {
      expect(screen.getByRole('heading', { level: 3, name: service })).toBeInTheDocument();
    }

    // All 3 pricing groups & key prices
    expect(screen.getByRole('heading', { level: 3, name: 'Massage' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Hot Stone Massage' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Couples Massage' })).toBeInTheDocument();
    expect(screen.getByText('$50.00')).toBeInTheDocument();
    expect(screen.getByText('$190.00')).toBeInTheDocument();
    expect(screen.getByText('Please Call to Book')).toBeInTheDocument();

    // Footer hours & contact
    expect(screen.getByText('Monday – Friday')).toBeInTheDocument();
    expect(screen.getByText('9am – 7:30pm')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /megan\.raelmt@mraemassage\.com/i })).toHaveAttribute(
      'href',
      'mailto:megan.raelmt@mraemassage.com',
    );

    // Retail chrome must not appear
    expect(screen.queryByLabelText(/Cart,/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Search the catalog/i)).not.toBeInTheDocument();
  });

  it('prefixes appointment routes with /store/:slug on the platform host', () => {
    const config = buildMRaeConfig();
    const storePath = (p: string) => `/store/mrae${p}`;

    render(
      <ServiceSiteShell config={config} storePath={storePath}>
        <ServiceSiteHome config={config} storePath={storePath} />
      </ServiceSiteShell>,
    );

    const bookButton = screen.getByRole('link', { name: 'Book' });
    expect(bookButton).toHaveAttribute('href', '/store/mrae/appointments');
  });

  it('respects homepageSections visibility toggles', () => {
    const config = buildMRaeConfig({
      homepageSections: { showDiscovery: false, showValues: false, showFeatured: false },
    });

    render(
      <ServiceSiteShell config={config} storePath={(p) => p}>
        <ServiceSiteHome config={config} storePath={(p) => p} />
      </ServiceSiteShell>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'mRae Therapeutic Massage' })).toBeInTheDocument();
    expect(screen.queryByText('Meet your Therapist')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Services' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Pricing Guide' })).not.toBeInTheDocument();
  });

  it('blocks unsafe javascript: URLs in heroSecondaryCtaHref and social links', () => {
    const config = buildMRaeConfig({
      serviceSiteContent: {
        ...MRAE_STORE_PRESET.serviceSiteContent,
        phone: null,
        heroSecondaryCtaHref: 'javascript:alert(1)',
        facebookUrl: 'javascript:alert(2)',
      },
    });

    render(
      <ServiceSiteShell config={config} storePath={(p) => p}>
        <ServiceSiteHome config={config} storePath={(p) => p} />
      </ServiceSiteShell>,
    );

    expect(screen.queryByRole('link', { name: 'Contact Us' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Facebook/i })).not.toBeInTheDocument();
  });
});
