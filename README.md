# Saif Nizam Alsadeq — Portfolio

Personal portfolio of **Saif Nizam Alsadeq**, Software Engineer and Founder of SAHM Technologies.
Live: https://saif-portfolio.saif-nizam2013.workers.dev

## Stack
- Static site in `public/` (HTML, CSS, vanilla JS) with GSAP + ScrollTrigger and Lenis for motion, served as Worker static assets.
- `src/worker.js` — Cloudflare Worker: serves assets and handles `/api/contact`.
- English / Arabic (RTL) via `public/assets/js/i18n.js`. English text lives in `index.html`; Arabic strings are keyed by `data-i18n`.
- Fonts (Inter, Cairo, JetBrains Mono) and libraries are self-hosted — no third-party requests.

## Develop
```bash
npm ci
npm run dev     # wrangler dev on http://localhost:8787
npm test        # worker + site checks (assets exist, CSP hash, Arabic coverage)
```

## Deploy
Pushing to `main` runs tests then `wrangler deploy` via GitHub Actions
(secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).

## Contact form
The form only appears when the Worker has its email secrets; otherwise visitors see the direct contact links.
To turn it on (one time):
```bash
npx wrangler secret put RESEND_API_KEY   # from resend.com
npx wrangler secret put FROM_EMAIL       # e.g. "Portfolio <hello@your-verified-domain.com>"
```
Messages go to `saif.nizam2013@gmail.com` (override with a `CONTACT_EMAIL` variable).

## Editing notes
- If you change the small inline `<script>` in `index.html`, update its `sha256` in `public/_headers` (the test will tell you).
- Adding a projects section later: add a `<section id="projects">` and a nav link; the design system classes (`.section-head`, `.display`, `.tags`) are reusable.
