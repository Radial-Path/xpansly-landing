# Xpansly landing page

Marketing site for xpansly.ai (MVP beta and early-access recruitment).
Next.js App Router + TypeScript, CSS Modules on a token layer, React Three Fiber for the 3D mark,
GSAP ScrollTrigger + Lenis for scroll. Static export.

```bash
npm ci
npm run dev      # http://localhost:3000
npm run build    # static site in ./out
npm run lint
```

## Where things live
- `src/styles/tokens.css`: colours, type scale, glass recipe and the responsive scale system
  (`--u` = one Figma pixel at the breakpoint's reference width: 390 / 834 / 1440).
- `src/styles/base.css`: text style classes (`.t-display`, `.t-h1` ...), `.container`, `.grid`, `.glass`.
- `src/components/ui`: Button, Chip, TextField / SelectField, Section.
- `src/components/sections/*`: one folder per page section.
- `src/components/sections/Problem/three`: the 3D cube mark (`config.ts` switches chrome / glass).
- `src/config/site.ts`: metadata, section anchors, `ctaFormMode` ("full" or "email").
- `src/lib/forms.ts`: work email validation and submission to Radial Path’s dedicated Xpansly form in HubSpot.
- `docs/spec`: Figma specs per section; `docs/xpansly-dither-cube-scroll-brief.md`: 3D brief.

## Production on Cloudflare

Push reviewed changes to `codex/cloudflare-landing` in `Radial-Path/xpansly-landing` to release the landing page. The `Publish xpansly.ai` workflow runs lint, form tests and a root-path export with Node 24. A separate job deploys only the resulting `out/` artifact to the existing `xpansly-landing` Worker. The workflow checks the live homepage against the uploaded file.

The GitHub environment `production` allows only that branch. It uses the variable `CLOUDFLARE_ACCOUNT_ID` and the environment secret `CLOUDFLARE_API_TOKEN` for this Worker. Keep website routes and HTTPS redirects in Cloudflare. Never put a token in the Next.js app. To roll back, revert the release commit on the production branch and verify the new run.

The hero asks for work email only. The footer requires name, work email, company and role in `full` mode. Both use the same RP HubSpot form. Keep only `email` required in HubSpot so the hero works. The footer splits the name at the first space into `firstname` and `lastname`, omitting the latter for single names. It sends `company` and the selected `xpansly_role` without changing job titles. Keep `ROLES` in sync with the exact dropdown values in HubSpot. Each submission includes its on-page consent notice and makes no newsletter subscription changes. Run `node --test --test-concurrency=2 tests/*.test.mjs` to test with mocked submissions.

Keep `xpansly.ai` registered under additional site domains in Radial Path’s HubSpot account. For a new domain, check a consented test under the Xpansly form’s Submissions and Spam tabs. An HTTP success response alone does not prove a contact reached the CRM.

The repository root contains an upstream prototype built for a different path. Sync upstream changes into `main`, then review and merge the relevant changes into the production branch. Avoid serving the root files directly.

## Prototype on GitHub Pages
Every push to `main` runs `.github/workflows/deploy-pages.yml`, which builds the site with
`NEXT_PUBLIC_BASE_PATH=/xpansly` and commits the output (`index.html`, `_next/`, `assets/` ...)
to the root of `main`, where GitHub Pages serves it: https://adhis-hertanto.github.io/xpansly/
Those root files are generated: edit `src/` and `public/`, not them. Pull before pushing,
since the workflow adds a commit after each push.
