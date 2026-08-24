---
name: Private B2B artwork previews
description: Rules for rendering B2B artwork that is protected by the buyer's bearer-token session.
---

Private B2B artwork must be requested through the authenticated API client and rendered from a browser Blob URL. Do not pass its protected API URL directly to an `img` element.

**Why:** The app keeps B2B authentication in a bearer token. Browser image elements cannot attach that token, so a direct URL returns an authorization failure even though the artwork can still be selected by its metadata.

**How to apply:** Reuse the authenticated Blob-preview component anywhere a B2B artwork thumbnail or full preview is shown, including pickers, attached-artwork summaries, and order views. Revoke object URLs when the component changes or unmounts.