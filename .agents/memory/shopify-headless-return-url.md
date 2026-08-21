---
name: Shopify headless "Return to store" URL — what works and what doesn't
description: Neither _return_to cart attributes nor ?return_to= query params work in Shopify's new /cart/c/... checkout format. Only the hydrogen-redirect-theme works.
---

# Shopify Headless Return-to-Store URL

## The rule
Do **not** attempt to control the "Back to store" / "Return to store" link in Shopify's checkout via:
- `_return_to` cart attribute in `cartCreate`
- `?return_to=<url>` appended to the `checkoutUrl`

Neither approach works with Shopify's new `/cart/c/{token}` checkout URL format (Storefront API, 2024-07+).

**Why:** The `_return_to` attribute is a Shopify Liquid theme convention — Shopify's own checkout server does not read it from the Storefront API cart. The `?return_to=` query parameter was supported on the old `/checkouts/{token}` format but is not honoured on the new one-page checkout URL. Shopify also blocks external redirects for security reasons.

**How to fix it (without Shopify Plus):** Install Shopify's `hydrogen-redirect-theme` (https://github.com/Shopify/hydrogen-redirect-theme) on the Shopify Online Store. This minimal theme immediately redirects anyone landing on `.myshopify.com` to the configured headless domain (e.g. `doodleworkssf.com`). It is the officially recommended solution for headless storefronts.

**Shopify Plus only:** Checkout UI Extensions allow replacing the checkout header with a custom component that reads cart attributes, enabling true per-brand return URLs.

**Multi-brand caveat:** The redirect theme sends all `.myshopify.com` traffic to one configured domain. Brands sharing a single Shopify store will all bounce to that one domain. Acceptable for small deployments; a smart cart-lookup API endpoint could solve this if needed.
