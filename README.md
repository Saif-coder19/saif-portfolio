# Saif Nizam Alsadeq — Portfolio

Personal portfolio of **Saif Nizam Alsadeq**, Software Engineer and Founder of SAHM Technologies.
Live: https://saifalsadeq.pages.dev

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
- **Primary:** Cloudflare Pages project `saifalsadeq` → https://saifalsadeq.pages.dev. It is linked to this
  GitHub repo, so Cloudflare deploys every push to `main` itself (no build command, output `public/`).
  `functions/api/contact.js` runs the contact form.
- **Fallback:** GitHub Actions runs the tests and deploys the Worker `saif-portfolio` (workers.dev)
  with the same files (secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).

## Contact form
The form only appears when `RESEND_API_KEY` is set; otherwise visitors see the direct contact links and the "Send Me an Email" button.
Messages go to `saif.nizam2013@gmail.com`. Without a verified domain the sender is Resend's `onboarding@resend.dev`,
which only delivers to the Resend account owner's address — so create the Resend account with saif.nizam2013@gmail.com.
Set the key as an encrypted secret on the Pages project (Workers & Pages → saifalsadeq → Settings → Variables and Secrets),
or `npx wrangler pages secret put RESEND_API_KEY --project-name=saifalsadeq`. Optional: `FROM_EMAIL` once you verify a domain.

## Editing notes
- If you change the small inline `<script>` in `index.html`, update its `sha256` in `public/_headers` (the test will tell you).
- Adding a projects section later: add a `<section id="projects">` and a nav link; the design system classes (`.section-head`, `.display`, `.tags`) are reusable.
