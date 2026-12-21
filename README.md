# mentix.ai — Mentix company website

Source for the new Mentix Inc. website (Astro + React, static output). It is
designed as the parent-company site: the thesis, the live showcase of featured
Mantis Spaces, the platform, the Mantis product demo, research, and contact.

## Stack

- Astro 5 with React 19 islands, Lenis smooth scroll, TypeScript
- Static build (`dist/`), no server runtime required
- Self-hosted fonts: Hanken Grotesk (OFL) and Space Mono (`MantisMono`, OFL)
- No analytics, trackers, or third-party requests at runtime

## Commands

```bash
npm install
npm run dev       # http://127.0.0.1:4400
npm run build     # writes dist/
npm run preview   # serves dist/ on http://127.0.0.1:4400
npm run verify:showcase -- --base https://mantis.csail.mit.edu
```

`verify:showcase` checks the seven approved showcase Spaces after a database or
deployment change: each public preview must load with the same sampled points
and labels, and each Space must be listed on the target site's front page.

## Structure

- `src/pages/index.astro` — the landing page (Hero, stack, thesis, showcase,
  platform mosaic, Mantis section, research, contact CTA, footer)
- `src/pages/privacy.astro`, `src/pages/404.astro` — simple pages
- `src/components/Hero.tsx` — point-cloud canvas and glass hero
- `src/components/ShowcaseExplorer.tsx` — seven-Space preview window (real
  preview payloads, hover labels, keyboard navigation)
- `src/components/WorkspaceDemo.tsx` — illustrative Mantis workspace demo on
  the COVID-19 PBMC Space; grounded in the real preview labels and counts
- `src/components/PlatformMosaic.tsx` — platform capability cards, with a
  live mini map, model selector, and animated workflow/CLI visuals
- `src/scripts/motion.ts` — Lenis, scroll reveals, word highlight, count-up
  stats, trace figure draw-in
- `src/data/spaces/*.json` — snapshot of the seven featured Spaces and their
  public preview payloads (fetched read-only from mantis.csail.mit.edu on
  2026-12-20), with metadata

## Content decisions to confirm before launch

- Contact email: `hello@mentix.ai` is a placeholder; update it in
  `src/pages/index.astro`, `src/pages/privacy.astro`, and `src/components/CopyEmail.tsx`
  usage once the mailbox is confirmed.
- Research wording: the site says Mantis grew out of research at MIT CSAIL and
  that Mentix Inc. is an independent company that MIT does not sponsor or
  endorse. Confirm with the team before publishing.
- Integrations: Google Workspace and Microsoft 365 are marked "in progress".
  Move them to a live state only after the connectors are deployed.
- Open Graph image: add one once final brand art is approved.

## Deploying

Run `npm run build` and serve `dist/` from any static host or CDN. Point
`mentix.ai` (GoDaddy DNS) at that host only after the team agrees on the
hosting target; do not change the existing MX records.
