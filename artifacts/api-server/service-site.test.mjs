import assert from "node:assert/strict";
import test from "node:test";
import { validateServiceSiteContent } from "./src/lib/service-site.ts";

test("accepts valid mRae service site content with relative assets and HTTPS Acuity embed", () => {
  const err = validateServiceSiteContent({
    addressLine1: "5201 S Solberg Ave, Suite 105",
    addressLine2: "Sioux Falls, SD 57108",
    phone: "(605) 215-1579",
    email: "megan.raelmt@mraemassage.com",
    facebookUrl: "https://www.facebook.com/mRaeMassage",
    faviconUrl: "/brands/mrae/favicon.png",
    heroSecondaryCtaLabel: "Contact Us",
    heroSecondaryCtaHref: "tel:16052151579",
    aboutImageUrl: "/brands/mrae/therapist.jpg",
    bookingEmbedUrl: "https://app.squarespacescheduling.com/schedule.php?owner=26688303&calendarID=7094615",
  });
  assert.equal(err, null);
});

test("rejects non-HTTPS booking embed URLs", () => {
  assert.match(
    validateServiceSiteContent({ bookingEmbedUrl: "http://example.com/book" }) ?? "",
    /https/i,
  );
  assert.match(
    validateServiceSiteContent({ bookingEmbedUrl: "javascript:alert(1)" }) ?? "",
    /https/i,
  );
});

test("rejects unsafe schemes in secondary CTA, social, and asset URLs", () => {
  assert.ok(validateServiceSiteContent({ heroSecondaryCtaHref: "javascript:alert(1)" }));
  assert.ok(validateServiceSiteContent({ facebookUrl: "javascript:alert(1)" }));
  assert.ok(validateServiceSiteContent({ aboutImageUrl: "data:text/html,<script>alert(1)</script>" }));
  assert.ok(validateServiceSiteContent({ faviconUrl: "//evil.example.com/icon.png" }));
});
