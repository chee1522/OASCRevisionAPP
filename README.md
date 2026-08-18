# OASC Revision — site package

This folder is a complete, ready-to-publish static site (no build step, no
server required — any static host will do).

## Structure

```
index.html                 the app itself
site.css                    shared stylesheet for the static/legal pages below
cookie-consent.js           shared cookie-consent logic used by the static pages
about.html                  About + independence/accuracy disclaimer
contact.html                 Contact page (fill in your email)
privacy.html                 Privacy Policy (fill in the [bracketed] parts)
cookie-policy.html           Cookie Policy — explains the 3 consent categories
terms.html                   Terms & Conditions
manifest.json               PWA manifest (Android "Add to Home Screen", install prompt)
favicon.ico                  16/32/48px favicon
icons/
  master-1024.png          full-resolution logo (source file, not linked from HTML)
  favicon-16.png / favicon-32.png
  icon-192.png / icon-512.png       (Android / PWA)
  apple-touch-icon-120/152/167/180.png   (iOS home screen icon, all standard sizes)
robots.txt                   allows search engines to crawl the site
sitemap.xml                   sitemap covering the app + every static page
ads-txt-instructions.txt      step-by-step for turning on Google AdSense later
```

## Cookie consent

Every page shows a cookie banner on first visit with three choices —
**Accept All**, **Reject Non-Essential**, and **Manage Preferences** (a
modal with three toggles: Strictly Necessary, Functional, Advertising).
The choice is remembered — via `window.storage` when previewed inside a
Claude artifact, or `localStorage` once the site is deployed on its own
domain (see `cookie-consent.js`) — and can be changed at any time via the
**Cookie Settings** link in the footer of any page.

- On `index.html`, "Functional" consent gates whether flashcard progress
  is loaded/saved at all — reject it and progress simply won't be
  remembered between visits.
- "Advertising" consent doesn't do anything yet, because AdSense isn't
  switched on. It's wired up and ready for when it is.

## Deploying it

Any static host works. The simplest free options:

- **GitHub Pages** — push this folder to a repo, enable Pages in settings, done.
- **Netlify / Vercel** — drag-and-drop this folder in their dashboard.

Once live, update the three placeholder URLs (`https://example.com/`) in
`index.html`, `robots.txt`, and `sitemap.xml` to your real domain.

## About the iOS "Add to Home Screen" icon

The icon only appears correctly once the site is hosted at a real, public
URL — **not** when opened from a Claude.ai preview/artifact link. That's
because Safari fetches the `<link rel="apple-touch-icon">` tag from the
live page itself when you tap Share → Add to Home Screen, and a chat
preview link isn't the same address the icon tags point to.

Once deployed:
1. Open the real URL in Safari on an iPhone/iPad.
2. Tap the Share icon → **Add to Home Screen**.
3. The badge-and-wings icon (from `icons/apple-touch-icon-180.png`) will
   be used automatically, and the app opens without Safari's address bar
   (because of `apple-mobile-web-app-capable`).

Android behaves the same way via the `manifest.json`, and additionally
offers a proper "Install app" prompt in Chrome.

## Turning on Google AdSense later

See `ads-txt-instructions.txt` — the `<head>` of `index.html` already has
a clearly marked, commented-out spot for your AdSense script once you
have a publisher ID, and `privacy.html` already has the required
disclosure language stubbed in.
