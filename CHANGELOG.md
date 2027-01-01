# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `LineaDePlazos` component: deadlines drawn as bars over business days, collapsing to a dated list on small screens. Shown with fictional data on `/diseno` until real deadlines exist.
- Module icons (Phosphor) in the navigation and empty module pages.

### Changed

- New "deadline timeline" design system (ADR 0006) replaces "sober editorial": layered light surfaces, Onest typeface, one blue accent, and a fixed color per practice area.

## [0.1.0] - Phase 0: Foundations

### Added

- Next.js 16 (App Router), React 19, and strict TypeScript project, with ESLint, Prettier, and Tailwind CSS v4.
- "Sober editorial" design system: color tokens, Spectral and Public Sans typefaces (self-hosted), focus styles, and reduced-motion support.
- Base layout with a "spine" sidebar, a mobile menu, a skip link, and empty pages for every module (dashboard, clients, workflows, case files, calendar, billing, reports, notarial protocol, settings).
- Spanish and English interface with `next-intl` (no locale prefix in URLs). The language follows the `NEXT_LOCALE` cookie, then the browser language, then Spanish, and changes instantly without a full page reload.
- Translated 404 page and per-page titles.
- Internal design-system page (`/diseno`), available only in development.
- Security headers (HSTS, `nosniff`, frame denial, referrer and permissions policies) and `noindex` until launch.
- Secret scanning with gitleaks in a pre-commit hook (Husky) and in CI; ESLint and Prettier on staged files (lint-staged); Conventional Commits enforced with commitlint.
- GitHub Actions CI: format, lint, type check, unit tests, build, end-to-end tests, and gitleaks, with least-privilege permissions and actions pinned by commit SHA.
- Dependabot for npm packages and GitHub Actions.
- Tests: Spanish/English key parity, language resolution, WCAG AA contrast of the color tokens, and Playwright end-to-end tests for layout, language switching, keyboard navigation, and the mobile menu.
- Documentation: `SECURITY.md`, `CONTRIBUTING.md`, legal glossary, architecture decision records (ADR 0001–0003), and the GitHub and Netlify setup guide.

### Changed

- The amber status color is `#885E1B` instead of `#9A6B1F`, which did not meet the WCAG AA contrast ratio on the paper background.

[Unreleased]: https://github.com/OscarCH0609/JuriData/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/OscarCH0609/JuriData/releases/tag/v0.1.0
