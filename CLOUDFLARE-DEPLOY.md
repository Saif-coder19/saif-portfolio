# Cloudflare Pages deployment

This repository deploys static files from `public/` and keeps Pages Functions in the repository-root `functions/` directory.

GitHub Actions deploys to the existing Cloudflare Pages project `saif-portfolio` on pushes to `main`.

Required GitHub Actions secrets: `CLOUDFLARE_API_TOKEN` (Cloudflare Pages edit token) and `CLOUDFLARE_ACCOUNT_ID`.

Required Pages Function variables/secrets for the contact form: `RESEND_API_KEY`, `CONTACT_EMAIL`, and `FROM_EMAIL`.
