<!--
  Living document. Update it whenever a feature changes state, and replace screenshots that no longer
  match the app. Never describe unfinished or unverified work as finished. Fictional data only.
-->

<div align="center">

# JuriData

**Practice management for law and notary offices in Costa Rica**

Case files, court deadlines in business days, calendar, billing, and notarial protocol, in Spanish and English.

[![CI](https://github.com/OscarCH0609/JuriData/actions/workflows/ci.yml/badge.svg)](https://github.com/OscarCH0609/JuriData/actions/workflows/ci.yml)
![Status: in development](https://img.shields.io/badge/status-in%20development-0B57D0)
![Next.js 16](https://img.shields.io/badge/Next.js-16-14171A)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-14171A)
![License: all rights reserved](https://img.shields.io/badge/license-all%20rights%20reserved-5B626A)

[Screens](#screens) · [Features](#features) · [Architecture](#architecture) · [Run it locally](#run-it-locally) · [Español](#en-español)

</div>

![JuriData dashboard: deadlines drawn as bars over business days, active case files, and the amount receivable](docs/img/dashboard.png)

## What it does

A small law office in Costa Rica often runs on paper files, a spreadsheet, and someone's personal calendar. A missed deadline can cost a client the case.

JuriData puts the work in one place. The lawyer designs each legal process once, as a list of stages with tasks and deadlines. Every new case file starts from that process, and completing a stage calculates the next due date, skipping weekends, national holidays, and the office's own closures.

The requirements come from the daily work of a practicing attorney in Puriscal, Costa Rica, in labor, constitutional, and administrative litigation.

## Screens

> Every name, case, and amount is fictional.

|                                                                                                                                                                         |                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Case file.** Numbered stages, like a foliated court file, with tasks and due dates.<br><br>![Case file with completed stages and one overdue](docs/img/case-file.png) | **Workflow template.** The office defines its own stages, tasks, and deadlines.<br><br>![Amparo appeal workflow template](docs/img/workflow.png) |
| **Deadline calculator.** Here, five business days that run across Holy Week.<br><br>![Deadline calculator result](docs/img/deadline-calculator.png)                     | **Billing.** What each client was charged, has paid, and still owes.<br><br>![Balances by client in colones](docs/img/billing.png)               |

<details>
<summary><strong>In Spanish and on a phone</strong></summary>
<br>

![Dashboard in Spanish](docs/img/escritorio.png)

<p>
  <img src="docs/img/movil-escritorio.png" width="32%" alt="Dashboard on a phone, with deadlines as a dated list">
  <img src="docs/img/movil-expediente.png" width="32%" alt="Case file on a phone">
  <img src="docs/img/movil-menu.png" width="32%" alt="Navigation menu on a phone">
</p>

</details>

## Features

**✅ Main flow tested in a browser**, from the form to the database, with fictional data. **🧪 Built**, but not yet tested against the real service it depends on.

| Area                  | What it includes                                                                                                                                           | Status |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| **Office and team**   | Email sign-up, office setup in one step, and settings for profile, practice areas, non-working days, and rates                                             | ✅     |
| **Clients**           | People and companies, marital status, private photos of the ID card, conflict-of-interest warning against opposing parties, CSV import with preview        | ✅     |
| **Workflows**         | Template editor with stages, tasks, and custom fields; versions, so open case files never change; five starter templates                                   | ✅     |
| **Case files**        | Number checked against existing files while typing, quick finder, stages with due dates, activity log, internal notes                                      | ✅     |
| **Calendar**          | Month, week, and list views; deadline calculator; stage deadlines added automatically                                                                      | ✅     |
| **Billing**           | Fees with VAT, reimbursable expenses, partial payments (SINPE Móvil, transfer, cash, card), fee agreements, printable statements, fee and stamp calculator | ✅     |
| **Reports**           | Monthly VAT, office expenses, and annual income, with CSV export, to support filings in TRIBU-CR                                                           | ✅     |
| **Notarial protocol** | Volumes and deeds with gap-free numbering, and the fortnightly index with its due date                                                                     | ✅     |
| **Google**            | Google sign-in, assistants who join by invitation with per-module permissions, and two-way Google Calendar sync                                            | 🧪     |
| **Automation**        | Daily email reminders and client name lookup by ID number                                                                                                  | 🧪     |

The app is not in production yet. See [what comes next](#roadmap).

## Designed for Costa Rica

- **Business days.** Holy Thursday and Good Friday are computed every year, and each office adds its own closures, such as the Judiciary's collective vacation.
- **Notarial index.** It is due within five business days after the 15th and the last day of each month. JuriData builds it from the deed registry.
- **Taxes.** TRIBU-CR has no public filing API, so the reports prepare the figures for the lawyer or accountant to check and file.
- **Two languages.** Every string exists in Spanish and English, and CI fails if one is missing. A [legal glossary](docs/glosario.md) keeps terms consistent. Client statements print in the client's language.

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>React 19"] -->|"Server Actions"| S["Next.js 16 server"]
  S -->|"queries under RLS"| DB[("Supabase<br/>Postgres + Auth + Storage")]
  S -->|"encrypted tokens"| G["Google Calendar"]
  A["GitHub Actions"] -->|"lint, types, tests, build, secret scan"| R["Pull request"]
  A -->|"scheduled: reminders and sync"| S
```

Decisions worth a look:

- **The database keeps offices apart.** Every table uses Postgres row-level security, so isolation does not depend on remembering a filter in the code. Client photos follow the same rule in a private storage bucket.
- **Case files keep their own history.** Opening a case copies the template's stages. Editing the template later changes nothing in existing cases.
- **Money is never a float.** Amounts are `numeric(14,2)` in Postgres and whole cents in TypeScript. Colones and dollars are never added together.
- **Critical rules live in Postgres.** Deed numbering and links between offices are checked by the database, so a bug in a form cannot break them.
- **Background work at no cost.** Reminders and calendar sync run as scheduled GitHub Actions that call protected endpoints.

The reasoning behind each choice is in the [architecture decision records](docs/adr/) (in Spanish).

<details>
<summary><strong>Data model</strong></summary>
<br>

Simplified, with names in English. The real schema uses Spanish domain names such as `despachos`, `expedientes`, and `escrituras`, and lives in [`supabase/migrations/`](supabase/migrations/).

```mermaid
erDiagram
  OFFICES ||--o{ OFFICE_MEMBERS : has
  PROFILES ||--o{ OFFICE_MEMBERS : joins
  OFFICES ||--o{ CLIENTS : owns
  OFFICES ||--o{ PROCESS_TEMPLATES : designs
  PROCESS_TEMPLATES ||--o{ TEMPLATE_VERSIONS : versions
  CLIENTS ||--o{ CASE_FILES : has
  TEMPLATE_VERSIONS ||--o{ CASE_FILES : starts
  CASE_FILES ||--o{ CASE_STAGES : tracks
  CASE_FILES ||--o{ CASE_ACTIVITY : logs
  CASE_FILES ||--o{ EVENTS : schedules
  CLIENTS ||--o{ CHARGES : billed
  CLIENTS ||--o{ PAYMENTS : pays
  OFFICES ||--o{ DEEDS : records
```

</details>

### Tech stack

| Layer         | Technology                                                                           |
| ------------- | ------------------------------------------------------------------------------------ |
| App           | Next.js 16 (App Router), React 19, TypeScript in strict mode                         |
| Interface     | Tailwind CSS v4 with its own design tokens, Bootstrap's back button, Onest, Phosphor |
| Data and auth | Supabase: Postgres, row-level security, Auth                                         |
| Forms         | React Hook Form and Zod, validated again on the server                               |
| Languages     | next-intl                                                                            |
| Tests         | Vitest, Playwright, pgTAP                                                            |
| CI            | GitHub Actions, gitleaks, Dependabot                                                 |

## Security

Client files are protected by attorney–client privilege, and this repository is public.

- Secrets stay out of Git. gitleaks scans every commit and every pull request.
- The service-role key and Google tokens never reach the browser, and tokens are encrypted with AES-256-GCM.
- Every input is validated on the server, and logs carry no personal data.
- Seeds, tests, and screenshots use fictional data only.

**Still open:** the pgTAP tests for row-level security are written for accounts and offices, but have not been run yet. They must pass before the app holds real client data.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Run it locally

You need Node.js 24, Docker, and [gitleaks](https://github.com/gitleaks/gitleaks), which the pre-commit hook uses.

```bash
git clone https://github.com/OscarCH0609/JuriData.git juridata
cd juridata
npm install
npx supabase start            # local database; prints the URL and publishable key
cp .env.example .env.local    # paste those two values here
npm run dev                   # http://localhost:3000
```

Google sign-in, Google Calendar, and email reminders are optional and need their own keys. The [setup guide](docs/configuracion-inicial.md) (in Spanish) covers each one.

| Command             | What it does                                       |
| ------------------- | -------------------------------------------------- |
| `npm run dev`       | Development server                                 |
| `npm run build`     | Production build                                   |
| `npm run lint`      | ESLint                                             |
| `npm run typecheck` | TypeScript check                                   |
| `npm run test`      | Unit tests                                         |
| `npm run test:e2e`  | Browser tests; set `PORT` if 3000 is busy          |
| `npm run db:test`   | Row-level security tests; needs the local database |

<details>
<summary><strong>Project structure</strong></summary>
<br>

```
src/
  app/(app)/           office screens, behind sign-in
  app/(publico)/       sign-in, sign-up, and legal pages
  app/api/             ID lookup, reminders, Calendar sync, CSV exports
  features/<module>/   components, server actions, schemas, and queries of each module
  components/ui/       shared interface pieces
  lib/                 deadlines, money, encryption, Supabase clients
messages/              es.json and en.json
supabase/              migrations and row-level security tests
e2e/, tests/           browser tests and cross-cutting unit tests
docs/                  roadmap, decisions, glossary, setup guide
```

</details>

## Roadmap

Phases 0 to 6, from the foundations to the notarial protocol, are built. Before version 1.0:

1. Run the row-level security tests.
2. Connect and test Google sign-in, invitations, Google Calendar, and email reminders.
3. Deploy with a production database, separate from development.
4. Pilot in a real office.

Later: client portal, documents from templates, electronic invoicing, and an assistant for summaries and drafts. The [full roadmap](docs/ROADMAP.md) (in Spanish) has the scope of each phase, and the [changelog](CHANGELOG.md) lists every change.

## En español

**JuriData** es una aplicación web para despachos de abogados y notarios en Costa Rica. Reúne clientes, expedientes, agenda, cobros, reportes de apoyo para TRIBU-CR y protocolo notarial.

El abogado diseña cada proceso una sola vez, con sus etapas, tareas y plazos. Cada expediente nuevo parte de ese proceso y, al completar una etapa, JuriData calcula el siguiente vencimiento en días hábiles, con los feriados de Costa Rica y los cierres del despacho.

**Estado:** los módulos principales están construidos y probados en el navegador con datos ficticios. Falta probar el ingreso con Google, las invitaciones, Google Calendar y los recordatorios por correo, y correr las pruebas de aislamiento entre despachos. Todavía no está en producción.

## Author and license

Built by **Óscar David Charpentier Zúñiga**, Software Engineering student at ULACIT, San José, Costa Rica.
[GitHub](https://github.com/OscarCH0609) · [LinkedIn](https://www.linkedin.com/in/oscar-charpentier-zuniga)

Copyright © 2026 Óscar David Charpentier Zúñiga. **All rights reserved.** The code is public as part of a portfolio, but it is not open source: using, copying, modifying, or deploying it requires written permission. See [LICENSE](LICENSE).
