<!--
  Living document. Update this README at the end of every phase:
  move items from 🗓️ Planned to 🧪 Built and then to ✅ Done, add real screenshots, and remove anything
  that is no longer accurate. Never describe unfinished work as finished.
-->

<div align="center">

# JuriData

**Practice management for law and notary offices in Costa Rica.**
Cases, clients, custom legal workflows, court deadlines, Google Calendar, fees, and notarial protocol — in one bilingual web app.

![Status](https://img.shields.io/badge/status-in%20development-22395C)
![Version](https://img.shields.io/badge/version-0.1.0-6B6253)
![License](https://img.shields.io/badge/license-all%20rights%20reserved-1B1E22)
[![CI](https://github.com/OscarCH0609/JuriData/actions/workflows/ci.yml/badge.svg)](https://github.com/OscarCH0609/JuriData/actions/workflows/ci.yml)

[English](#overview) · [Resumen en español](#resumen-en-español)

</div>

---

> **Project status:** JuriData is being built in public, one phase at a time. Every phase ships as a pull request, a version tag, and a changelog entry, so the commit history documents how the product evolves. The feature list below marks what is ✅ done (shipped and verified), 🧪 built (code, unit tests, and build are in place, but it has not yet been verified end to end against a real database), and 🗓️ planned.

## Table of contents

- [Overview](#overview)
- [Why JuriData](#why-juridata)
- [Features](#features)
- [Built for Costa Rica](#built-for-costa-rica)
- [Roles and permissions](#roles-and-permissions)
- [Bilingual by design](#bilingual-by-design)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Security and privacy](#security-and-privacy)
- [Data model](#data-model)
- [Roadmap](#roadmap)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Development workflow](#development-workflow)
- [Screenshots](#screenshots)
- [License](#license)
- [Author](#author)
- [Resumen en español](#resumen-en-español)

## Overview

JuriData is a multi-tenant SaaS web application for solo lawyers, notaries, and small law offices. It replaces the mix of paper files, spreadsheets, and scattered calendars that many offices still rely on with one place to:

- keep a client database with conflict-of-interest checks,
- **design the office's own legal workflows** (stages, tasks, and deadlines) and open case files from them,
- calculate court deadlines in **business days**, using Costa Rican public holidays and court closures,
- sync hearings and deadlines with **Google Calendar**,
- track fees, expenses, payments, and client balances,
- prepare monthly summaries that support tax filings with Costa Rica's Ministry of Finance (TRIBU-CR),
- manage the **notarial protocol** and the fortnightly notarial index.

The first user is a practicing attorney in Puriscal, Costa Rica, whose day-to-day work in labor, constitutional, and administrative litigation shaped the requirements.

## Why JuriData

International tools such as Clio, MyCase, and PracticePanther are excellent, but they are built around U.S. procedure, U.S. billing, and English-first interfaces. Local legal tech in Costa Rica is focused on legal research and AI-powered consultation. JuriData targets the gap in between: **daily office management** that understands Costa Rican deadlines, notarial obligations, and tax realities, in Spanish and English, with a modern interface.

Design goals:

1. **The lawyer models the work, not the developer.** Workflows are data, not code. Each office builds and versions its own process templates.
2. **Zero manual database work.** Anyone with a Google account can sign up and set up an office from the UI. All schema changes ship as versioned migrations.
3. **Confidentiality first.** Client data is protected by row-level security, encrypted tokens, and strict secret hygiene in a public repository.
4. **Professional, not generic.** A design system built around a timeline of business-day deadlines, instead of a stock dashboard template.

## Features

### Foundations

| Feature                                                                                                                    | Status  |
| -------------------------------------------------------------------------------------------------------------------------- | ------- |
| Spanish and English interface, switchable instantly without a page reload                                                  | ✅ Done |
| "Deadline timeline" design system: layered light surfaces, Onest, practice-area colors, WCAG AA contrast verified by tests | ✅ Done |
| Responsive layout with a "spine" sidebar, mobile menu, skip link, and keyboard navigation                                  | ✅ Done |
| Secret scanning in a pre-commit hook and in CI; security headers                                                           | ✅ Done |
| CI on every pull request: format, lint, type check, unit and end-to-end tests, build                                       | ✅ Done |

> The module pages exist as empty placeholders that say which phase delivers them.

### Accounts and offices

| Feature                                                               | Status   |
| --------------------------------------------------------------------- | -------- |
| Sign in with Google (self-service sign-up)                            | 🧪 Built |
| Guided onboarding: create an office in one step                       | 🧪 Built |
| Invite assistants by email; they join automatically when they sign in | 🧪 Built |
| Per-module permissions for assistants                                 | 🧪 Built |
| Settings: preferences, profile, office, team, integrations            | 🧪 Built |

### Clients

| Feature                                                                                              | Status   |
| ---------------------------------------------------------------------------------------------------- | -------- |
| Individuals and companies, with Costa Rican ID validation (cédula, cédula jurídica, DIMEX, passport) | 🧪 Built |
| Type an ID number and the name fills in (Ministry of Finance public taxpayer registry)               | 🧪 Built |
| Conflict-of-interest check against clients and opposing parties (accent- and case-insensitive)       | 🧪 Built |
| Reusable opposing parties and institutions                                                           | 🧪 Built |
| CSV import with preview                                                                              | 🧪 Built |

### Custom legal workflows

| Feature                                                                                                                         | Status   |
| ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Configurable practice areas per office                                                                                          | 🧪 Built |
| Visual template editor: ordered stages, tasks, deadlines in business or calendar days                                           | 🧪 Built |
| Custom fields per template (text, number, date, list)                                                                           | 🧪 Built |
| Template versioning: existing case files keep the version they started with                                                     | 🧪 Built |
| Starter templates (MEP teacher labor claim, amparo appeal, administrative litigation, property sale, special power of attorney) | 🧪 Built |

### Case files

| Feature                                                                       | Status   |
| ----------------------------------------------------------------------------- | -------- |
| Open a case file from any template, with automatic internal numbering         | 🧪 Built |
| "Foliated file" view: numbered stages with start date, deadline, and due date | 🧪 Built |
| Activity log and internal notes                                               | 🧪 Built |
| Search by title or number and filter by status                                | 🧪 Built |

### Calendar and deadlines

| Feature                                                                                          | Status   |
| ------------------------------------------------------------------------------------------------ | -------- |
| Month, week, and agenda views; hearings, deadlines, meetings, signings                           | 🧪 Built |
| Business-day deadline engine with Costa Rican holidays (including Holy Week) and custom closures | 🧪 Built |
| Standalone deadline calculator                                                                   | 🧪 Built |
| Automatic due dates when a stage is completed; email reminders                                   | 🧪 Built |
| Two-way Google Calendar sync with a dedicated "JuriData" calendar (15-minute polling)            | 🧪 Built |

### Fees, payments, and tax support

| Feature                                                                                  | Status   |
| ---------------------------------------------------------------------------------------- | -------- |
| Fees (VAT 13 %, configurable) and reimbursable expenses per client and case              | 🧪 Built |
| Payments via SINPE Móvil, bank transfer, cash, or card, including partial payments       | 🧪 Built |
| Printable client statements (save as PDF from the browser), in the client's language     | 🧪 Built |
| Fee agreements: flat, per stage, or contingency                                          | 🧪 Built |
| Fee and stamp-duty calculator with configurable tables                                   | 🧪 Built |
| Monthly VAT summary and annual income summary to support filings in TRIBU-CR; CSV export | 🧪 Built |

### Notarial protocol

| Feature                                                                          | Status   |
| -------------------------------------------------------------------------------- | -------- |
| Deed registry: number, volume, folio, act, parties, amount, fees, stamps, status | 🧪 Built |
| Gap-free numbering validation                                                    | 🧪 Built |
| Fortnightly notarial index with due dates on the dashboard and CSV export        | 🧪 Built |
| Shown only to users who practice as notaries                                     | 🧪 Built |

### Dashboard

| Feature                                                                                           | Status   |
| ------------------------------------------------------------------------------------------------- | -------- |
| Today's and this week's deadlines, upcoming hearings, overdue tasks, balances due, cases by stage | 🧪 Built |

## Built for Costa Rica

- **Business-day deadlines.** Court deadlines skip weekends, national holidays (Holy Thursday and Good Friday are computed each year), and office-defined closures such as the Judiciary's collective vacation.
- **TRIBU-CR.** Since October 2025, Costa Rica's tax filings go through TRIBU-CR, which cross-checks electronic invoices against declarations. TRIBU-CR has no public filing API, so JuriData prepares accurate monthly summaries (VAT form 150, income) for the lawyer or their accountant to file. Electronic invoicing (v4.4) is on the post-1.0 roadmap.
- **Notarial obligations.** The fortnightly notarial index is due within five business days after the 15th and the last day of each month. JuriData builds the index from the deed registry and reminds the notary before the deadline.
- **Local payment methods** such as SINPE Móvil, and amounts in colones (₡) or U.S. dollars.
- **Data protection** aligned with Costa Rica's Law 8968 on personal data.

## Roles and permissions

| Role                             | What they can do                                                                              |
| -------------------------------- | --------------------------------------------------------------------------------------------- |
| **Lawyer (office admin)**        | Everything: configure the office, manage the team, see financial reports                      |
| **Assistant**                    | Work on clients, case files, calendar, and billing, limited to the modules the lawyer enables |
| **Client** _(planned, post-1.0)_ | View the status of their own case files and shared documents through a client portal          |

Every table carries an `office_id` and is protected by Postgres **row-level security**. Users can never read or write data from another office, even with a crafted request.

## Bilingual by design

The whole interface is available in **Spanish and English** and can be switched at any time from _Settings → Preferences_, without signing out.

- Built with `next-intl`, without locale prefixes in URLs.
- The language preference is stored in the user profile, so it follows the user across devices.
- No hard-coded UI strings: every string lives in `messages/es.json` and `messages/en.json`, and CI fails if a key is missing in either language.
- Dates, numbers, currency, and plurals are formatted per locale.
- A legal glossary keeps translations consistent (_expediente_ → case file, _escritura_ → public deed, _recurso de amparo_ → amparo appeal).

## Architecture

```mermaid
flowchart LR
  U[Browser<br/>Next.js App Router<br/>React 19] -->|Server Actions / Route Handlers| S[Next.js server<br/>on Netlify]
  S -->|supabase-js + RLS| DB[(Supabase Postgres)]
  S --> ST[(Supabase Storage)]
  U -->|Google OAuth| A[Supabase Auth]
  A --> DB
  S -->|Calendar API<br/>encrypted tokens| G[Google Calendar]
  GH[GitHub Actions] -->|CI: lint · typecheck · test · build · gitleaks| GH
  GH -->|supabase db push on merge| DB
  GH -->|deploy| S
```

Key decisions (recorded as ADRs in [`docs/adr/`](docs/adr/)):

- **Server-first.** Data access runs in Server Components and Server Actions. The browser never receives the Supabase service-role key or OAuth tokens.
- **Multi-tenancy in the database.** Isolation is enforced by RLS policies built on `is_member(office_id)` and `is_admin(office_id)` helpers, not only by application code.
- **Snapshots for workflows.** A case file copies its template's stages when it is opened, so editing a template never rewrites history.
- **Money in exact decimals.** Amounts are `numeric(14,2)` in Postgres and are added in integer cents in TypeScript; colones and dollars are never mixed.
- **Rules enforced by the database.** Gap-free deed numbering, cross-office links, and immutable template versions are checked by triggers, so a bug in the UI cannot break them.
- **Free-tier friendly background work.** Email reminders, Google Calendar polling, and the Supabase keep-alive run as scheduled GitHub Actions that call protected endpoints.
- **Migrations as the only path to schema changes.** Local development uses the Supabase CLI; production migrations run from GitHub Actions on merge.

## Tech stack

| Layer                | Technology                                                                   |
| -------------------- | ---------------------------------------------------------------------------- |
| Framework            | Next.js 16 (App Router), React 19, TypeScript (strict)                       |
| Styling              | Tailwind CSS v4 with custom design tokens; Onest typeface and Phosphor icons |
| Data and auth        | Supabase: Postgres, Row Level Security, Auth (Google), Storage               |
| Forms and validation | React Hook Form, Zod                                                         |
| Internationalization | next-intl                                                                    |
| Dates                | date-fns                                                                     |
| Testing              | Vitest (unit), pgTAP (row-level security), Playwright (end-to-end)           |
| CI/CD                | GitHub Actions, gitleaks, Dependabot                                         |
| Hosting              | Netlify (free tier)                                                          |

The project runs entirely on free tiers.

## Security and privacy

JuriData handles information protected by attorney–client privilege, and this repository is public. Security is a requirement in every phase, not a final step.

- **Secrets never reach Git.** A strict `.gitignore` covers environment files, private keys and certificates (including the Ministry of Finance signing key), Google credentials, Supabase local state, backups, and data exports. Only `.env.example` with empty placeholders is committed.
- **Secret scanning** with gitleaks in a pre-commit hook and in CI, plus GitHub secret scanning and push protection.
- **Row-level security on every table**, with automated tests proving that one office cannot access another office's data.
- **Server-only credentials.** Only public Supabase values use the `NEXT_PUBLIC_` prefix; the service-role key and Google tokens stay on the server, and tokens are encrypted at rest.
- **Validation on the server** with Zod for every input, even when the client also validates.
- **No personal data in logs** or error messages.
- **Fictional data only** in seeds, tests, and screenshots.
- **Incident rule:** a leaked credential is rotated immediately; removing it from history is not enough.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Data model

Simplified overview (the full schema lives in `supabase/migrations/`):

```mermaid
erDiagram
  OFFICES ||--o{ OFFICE_MEMBERS : has
  PROFILES ||--o{ OFFICE_MEMBERS : joins
  OFFICES ||--o{ CLIENTS : owns
  OFFICES ||--o{ PRACTICE_AREAS : defines
  OFFICES ||--o{ PROCESS_TEMPLATES : designs
  PROCESS_TEMPLATES ||--o{ TEMPLATE_VERSIONS : versions
  CLIENTS ||--o{ CASE_FILES : has
  TEMPLATE_VERSIONS ||--o{ CASE_FILES : instantiates
  CASE_FILES ||--o{ CASE_STAGES : tracks
  CASE_FILES ||--o{ CASE_ACTIVITY : logs
  OFFICES ||--o{ EVENTS : schedules
  CASE_FILES ||--o{ EVENTS : links
  CLIENTS ||--o{ CHARGES : billed
  CLIENTS ||--o{ PAYMENTS : pays
  OFFICES ||--o{ DEEDS : records
```

> Table names are shown in English for readability; the actual schema uses Spanish domain names (for example `despachos`, `expedientes`, `escrituras`).

## Roadmap

| Phase | Scope                                                                                | Version | Status |
| ----- | ------------------------------------------------------------------------------------ | ------- | ------ |
| 0     | Foundations: public repo, CI, secret scanning, design system, Spanish/English switch | v0.1.0  | ✅     |
| 1     | Google sign-in, self-service office setup, team and permissions, Settings            | v0.2.0  | 🧪     |
| 2     | Clients, conflict checks, and custom workflow templates                              | v0.3.0  | 🧪     |
| 3     | Case files, calendar, and business-day deadlines                                     | v0.4.0  | 🧪     |
| 4     | Two-way Google Calendar sync                                                         | v0.5.0  | 🧪     |
| 5     | Fees, payments, and tax-support reports                                              | v0.6.0  | 🧪     |
| 6     | Notarial protocol, dashboard, and 1.0 launch                                         | v1.0.0  | 🧪     |

After 1.0: client portal, document generation from templates, electronic invoicing (v4.4), and an AI assistant for case summaries and drafts.

See [docs/ROADMAP.md](docs/ROADMAP.md) for detailed scope and acceptance criteria (in Spanish) and [CHANGELOG.md](CHANGELOG.md) for what each release shipped.

## Getting started

**Requirements:** Node.js 24 (see `.nvmrc`), npm, and [gitleaks](https://github.com/gitleaks/gitleaks) (the pre-commit hook refuses to commit without it).

```bash
git clone https://github.com/OscarCH0609/JuriData.git juridata
cd juridata
npm install                     # also installs the Git hooks (Husky)
npm run dev                     # http://localhost:3000
```

The app needs a Supabase database. Locally that means Docker and the Supabase CLI (`npx supabase start`, then copy the printed URL and publishable key into `.env.local`); Google sign-in, Google Calendar, and email reminders each need a one-time setup. [`docs/configuracion-inicial.md`](docs/configuracion-inicial.md) covers every step, and `.env.example` lists every variable.

### Scripts

| Command             | Description                                               |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Start the development server                              |
| `npm run build`     | Production build                                          |
| `npm run lint`      | ESLint                                                    |
| `npm run typecheck` | TypeScript check                                          |
| `npm run test`      | Unit tests (Vitest)                                       |
| `npm run test:e2e`  | End-to-end tests (Playwright); set `PORT` if 3000 is busy |
| `npm run format`    | Format the codebase with Prettier                         |

## Project structure

```
src/
  app/(app)/           office routes (require sign-in)
  app/api/             route handlers: ID lookup, reminders, Calendar sync, CSV exports
  features/<module>/   components, server actions, Zod schemas, queries
  lib/                 shared utilities (deadlines, formatting, Supabase clients)
  i18n/                next-intl configuration
messages/              es.json, en.json
e2e/                   Playwright end-to-end tests
tests/                 cross-cutting unit tests (translations, contrast)
docs/                  roadmap, phase specs, ADRs, glossary, setup guide
```

## Development workflow

- **One phase at a time.** Each phase starts with a written spec (`docs/specs/`) that is reviewed before any code is written.
- **Branch per phase** (`fase/NN-name`), small commits following Conventional Commits (checked by commitlint), a pull request with green CI, a squash merge, and a version tag.
- **Quality gates** on every pull request: lint, type check, tests, build, and secret scanning.
- **Documentation as part of done:** changelog, README, and roadmap are updated before a phase is closed.

## Screenshots

> All screenshots use fictional data. Module screens are added as each phase ships.

| Base layout (Spanish)                                                             | Same page in English                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ![JuriData base layout in Spanish, with the icon sidebar](docs/img/layout-es.png) | ![The same page after switching to English](docs/img/layout-en.png) |

| Design system tokens                                                                        | Mobile menu                                        |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| ![Deadline timeline, color tokens, typography, controls, and statuses](docs/img/diseno.png) | ![Mobile navigation menu](docs/img/menu-movil.png) |

## License

Copyright © 2026 Óscar David Charpentier Zúñiga. **All rights reserved.**

The source code is public so it can be viewed as part of the author's portfolio. It is **not open source**: no permission is granted to use, copy, modify, distribute, or deploy it without prior written consent. See [LICENSE](LICENSE).

## Author

**Óscar David Charpentier Zúñiga** — Software Engineering student at ULACIT, San José, Costa Rica.

- GitHub: [@OscarCH0609](https://github.com/OscarCH0609)
- LinkedIn: [oscar-charpentier-zuniga](https://www.linkedin.com/in/oscar-charpentier-zuniga)

---

## Resumen en español

**JuriData** es una aplicación web para despachos de abogados y notarios en Costa Rica. Reúne clientes con control de conflictos, **procesos personalizables** que cada despacho diseña a su medida, expedientes, plazos calculados en días hábiles con los feriados de Costa Rica, sincronización con Google Calendar, honorarios y pagos (incluido SINPE Móvil), reportes de apoyo para TRIBU-CR y el protocolo notarial con su índice quincenal.

La interfaz funciona completa en español e inglés, y el idioma se cambia en cualquier momento desde Configuración. Cualquier persona con cuenta de Google puede registrarse y crear su despacho sin pasos técnicos. El abogado administra el despacho e invita asistentes con permisos por módulo, y hay un portal para clientes planeado.

El proyecto se construye por fases públicas: cada una queda registrada como un pull request, un tag de versión y una entrada en el changelog. El código es público como portafolio, pero **no es de código abierto**: todos los derechos están reservados.
