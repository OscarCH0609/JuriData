# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Phases 1–6 are implemented on `main` and pass lint, type check, unit tests (178), end-to-end tests for public pages, and the production build. The migrations run on a hosted Supabase development project, where sign-up, office creation, and the first client and case file have been tried. The pgTAP row-level security tests, Google sign-in, Google Calendar, and email reminders have **not** been verified yet, so no version tag has been created.

### Added

- **Accounts (phase 1):** Google sign-in through Supabase Auth with self-service sign-up, a welcome step that creates the office and seeds example workflows, email invitations for assistants who join automatically on sign-in, per-module permissions, and Settings (preferences with the language switcher, profile, office, team, practice areas, non-working days, rates, integrations). Row-level security on every table, with pgTAP tests.
- **Clients and workflows (phase 2):** individuals and companies with Costa Rican ID validation, automatic name lookup from the Ministry of Finance public taxpayer registry, accent-insensitive conflict checks, CSV import with preview, province and canton selectors, practice areas, and a versioned workflow template editor with custom fields and five starter templates.
- **Case files, calendar, and deadlines (phase 3):** case files created from templates with automatic numbering, the "foliated file" view with tasks and an activity log with internal notes, a Costa Rican business-day deadline library (holidays including Holy Week and office closures), automatic due dates when a stage is completed, month/week/list calendar views, a standalone deadline calculator, and daily email reminders (optional, through Resend).
- **Google Calendar (phase 4):** a separate Calendar consent, a dedicated "JuriData" calendar, AES-256-GCM encrypted tokens readable only by the server, instant push of changes made in JuriData, polling every 15 minutes with sync tokens for changes made in Google, and disconnecting revokes access.
- **Billing and tax support (phase 5):** charges (fees with configurable VAT and reimbursable expenses) and partial payments in colones or dollars, client statements with running balances and a printable version in the client's language, fee agreements, a tiered fee and stamp calculator with office-defined tables, and monthly VAT, office expense, and annual income support reports exportable to CSV.
- **Notarial protocol, dashboard, and launch (phase 6):** protocol volumes and deeds with gap-free numbering enforced by the database, the fortnightly notarial index with its five-business-day deadline and CSV export, a dashboard driven by each user's permissions, privacy policy and terms of use in both languages, and a scheduled workflow that keeps the free Supabase project from pausing.
- Required fields are marked with an asterisk in every form, with a note that explains it. Saving is blocked until they are complete, and each missing or invalid field shows its own message in red.
- The case file number is typed by the user and checked while typing. A number already used in the office is rejected in red, naming the case file that has it, and the database enforces it too. Upper or lower case and spaces make no difference.
- Case file finder in the navigation: an exact internal or court number opens the case file directly. The search also covers client and opposing party names, and every status unless one is chosen.
- Marital status and photos for clients, such as the front and back of an ID card. Photos are kept in a private storage bucket, limited by the same office and module permissions, opened only with temporary signed links, and re-encoded in the browser, which removes the location data that phones add.
- A back button on every screen that leads to the screen that contains it, built with Bootstrap's button and its arrow icon. It replaces the three separate "back" links that existed before.
- `LineaDePlazos` component: deadlines drawn as bars over business days, collapsing to a dated list on small screens. The dashboard draws real deadlines; `/diseno` shows fictional data.
- Module icons (Phosphor) in the navigation and empty module pages.

### Fixed

- Forms no longer lose what was typed when the server rejects it, such as the email after a failed sign-in.
- A list field without options could be saved in a workflow template, which made it impossible to fill in.
- The deadline and fee calculators cleared the form after calculating, so the result appeared next to different inputs.
- Stage deadlines never reached the calendar because the database rejected the save without any notice. A migration fixes it and adds the missing ones.
- Opening an email link twice no longer shows an error when the first visit already signed the person in, and an expired link now explains what to do.
- Creating a client or a workflow template failed when any optional field was left blank, and a blank stage deadline could have been saved as 0 days.
- Opening a protocol volume and creating a fee table always failed with a validation error.

### Changed

- Clients now need an ID, a phone number, and, for individuals, a marital status. Opposing parties and CSV imports still need only a name.
- Case file numbers are no longer generated, so the number prefix was removed from the office settings.
- Fee agreements ask for an amount or a percentage depending on the type of agreement.
- README rewritten, with screenshots of the real screens and a status for each area.
- The sign-in pages no longer show a sample case file, and Google sign-in is offered only when it is enabled in the Supabase project.
- The dashboard now shows deadlines and appointments on one business-day timeline, recently active case files with their progress, and payments collected per month. It replaces the separate overdue, upcoming, and by-stage lists.
- Amounts use the currency symbol (₡, $) instead of the currency code.
- New "deadline timeline" design system (ADR 0006) replaces "sober editorial": layered light surfaces, Onest typeface, one blue accent, and a color per practice area.
- The language switcher moved from the sidebar to Settings → Preferences.
- End-to-end tests now cover the sign-in redirect, protected API routes, legal pages, and language selection.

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
