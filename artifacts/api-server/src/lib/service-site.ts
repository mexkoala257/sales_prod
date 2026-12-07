import type { ServiceSiteContent } from "@workspace/db";

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeLinkHref(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return ["https:", "http:", "tel:", "mailto:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function isSafeAssetUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  return isHttpUrl(value);
}

/**
 * Validates URL fields inside a store's service-site configuration so unsafe
 * schemes (such as javascript:) cannot be persisted or rendered in links/iframes.
 */
export function validateServiceSiteContent(
  content: ServiceSiteContent | null | undefined,
): string | null {
  if (!content) return null;

  if (content.bookingEmbedUrl && !isHttpsUrl(content.bookingEmbedUrl.trim())) {
    return "Booking embed URL must be a valid https:// URL.";
  }
  if (content.facebookUrl && !isHttpUrl(content.facebookUrl.trim())) {
    return "Facebook URL must start with https:// or http://.";
  }
  if (content.instagramUrl && !isHttpUrl(content.instagramUrl.trim())) {
    return "Instagram URL must start with https:// or http://.";
  }
  if (content.heroSecondaryCtaHref && !isSafeLinkHref(content.heroSecondaryCtaHref.trim())) {
    return "Secondary CTA link must be a relative path or an https://, http://, tel:, or mailto: link.";
  }
  if (content.aboutImageUrl && !isSafeAssetUrl(content.aboutImageUrl.trim())) {
    return "About portrait image URL must be a relative path or an https:// URL.";
  }
  if (content.faviconUrl && !isSafeAssetUrl(content.faviconUrl.trim())) {
    return "Favicon URL must be a relative path or an https:// URL.";
  }

  return null;
}
