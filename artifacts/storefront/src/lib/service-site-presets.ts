import type { ServiceSiteContent } from '@workspace/api-client-react';

export function createEmptyServiceSiteContent(): ServiceSiteContent {
  return {
    addressLine1: '',
    addressLine2: '',
    phone: '',
    email: '',
    facebookUrl: '',
    instagramUrl: '',
    faviconUrl: '',
    hours: [],
    heroSecondaryCtaLabel: 'Contact Us',
    heroSecondaryCtaHref: '',
    aboutHeading: 'Meet your Practitioner',
    aboutName: '',
    aboutRole: '',
    aboutBio: '',
    aboutImageUrl: '',
    servicesHeading: 'Services',
    servicesCtaLabel: 'Book',
    services: [],
    pricingHeading: 'Pricing Guide',
    pricingGroups: [],
    bookingPageTitle: 'Book an appointment.',
    bookingPageSubtitle: 'If you need a time that is not listed feel free to call or message us.',
    bookingEmbedUrl: '',
    bookingNotice: '',
  };
}

export const MRAE_SERVICE_SITE_CONTENT: ServiceSiteContent = {
  addressLine1: '5201 S Solberg Ave, Suite 105',
  addressLine2: 'Sioux Falls, SD 57108',
  phone: '(605) 215-1579',
  email: 'megan.raelmt@mraemassage.com',
  facebookUrl: 'https://www.facebook.com/mRaeMassage',
  instagramUrl: null,
  faviconUrl: '/brands/mrae/favicon.png',
  hours: [
    { days: 'Monday – Friday', hours: '9am – 7:30pm', note: null },
    { days: 'Saturday', hours: '9am – 3pm', note: '(by appointment only)' },
  ],
  heroSecondaryCtaLabel: 'Contact Us',
  heroSecondaryCtaHref: 'tel:16052151579',
  aboutHeading: 'Meet your Therapist',
  aboutName: 'Megan Ramirez',
  aboutRole: 'Therapist and Owner',
  aboutBio:
    'I graduated from Globe University with an Associates in Applied Science and now have 12 years of experience in the field of massage. I love getting to know the ins and the outs of my clients to determine what type of massage will work best for them and their needs. I look forward to working with you!',
  aboutImageUrl: '/brands/mrae/therapist.jpg',
  servicesHeading: 'Services',
  servicesCtaLabel: 'Book',
  services: [
    {
      id: 'swedish',
      title: 'Swedish',
      description:
        'The classic full body relaxation massage. Perfect for relaxing before a big event or just to get rid of the daily stress of life.',
    },
    {
      id: 'deep-tissue',
      title: 'Deep Tissue',
      description:
        'Deep tissue massage goes deeper in resolving your problems. Perfect for problem areas like a sore back, headaches, and mobility restrictions.',
    },
    {
      id: 'prenatal',
      title: 'Prenatal',
      description:
        'For expecting mothers who would like to relax and help with the aches and pains from pregnancy.',
    },
    {
      id: 'cupping',
      title: 'Cupping',
      description:
        'Have deep knots that never seem to go away? Cupping helps break them down without the pain of Deep Tissue.',
    },
    {
      id: 'hot-stone',
      title: 'Hot Stone',
      description:
        'Experience the relaxation effect of hot lava stones. This technique enhances the massage experience to reduce pain.',
    },
  ],
  pricingHeading: 'Pricing Guide',
  pricingGroups: [
    {
      id: 'massage',
      title: 'Massage',
      note: null,
      items: [
        { label: '30 Minute Massage', price: '$50.00' },
        { label: '45 Minute Massage', price: '$70.00' },
        { label: '60 Minute Massage', price: '$90.00' },
        { label: '75 Minute Massage', price: '$110.00' },
        { label: '90 Minute Massage', price: '$130.00' },
        { label: '2 Hour Massage', price: '$180.00' },
      ],
    },
    {
      id: 'hot-stone-massage',
      title: 'Hot Stone Massage',
      note: null,
      items: [
        { label: '60 Minute Massage', price: '$100.00' },
        { label: '75 Minute Massage', price: '$120.00' },
        { label: '90 Minute Massage', price: '$140.00' },
        { label: '2 Hour Massage', price: '$190.00' },
      ],
    },
    {
      id: 'couples-massage',
      title: 'Couples Massage',
      note: 'Please Call to Book',
      items: [],
    },
  ],
  bookingPageTitle: 'Book an appointment.',
  bookingPageSubtitle: 'If you need a time that is not listed feel free to call or message me.',
  bookingEmbedUrl: 'https://app.squarespacescheduling.com/schedule.php?owner=26688303&calendarID=7094615',
  bookingNotice: null,
};

export const MRAE_STORE_PRESET = {
  name: 'mRae Therapeutic Massage',
  slug: 'mrae',
  customDomain: 'mraemassage.com',
  logoText: 'mRae Therapeutic Massage',
  logoImageUrl: '/brands/mrae/logo.webp',
  primaryColor: '#253651',
  accentColor: '#dfdfdb',
  fontFamily: 'Playfair Display' as const,
  buttonStyle: 'square' as const,
  homepageLayout: 'service_booking' as const,
  homepageSections: { showDiscovery: true, showValues: true, showFeatured: true },
  heroEyebrow: 'Welcome To',
  heroTitle: 'mRae Therapeutic Massage',
  heroSubtitle: 'Your new massage clinic is located at 5201 S Solberg Ave, Suite 105, Sioux Falls, SD 57108',
  heroImageUrl: '/brands/mrae/hero.jpg',
  heroCtaLabel: 'Appointments',
  shopNavigationLabel: 'Appointments',
  serviceSiteContent: MRAE_SERVICE_SITE_CONTENT,
};
