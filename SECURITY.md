# Security policy

JuriData is designed to handle information protected by attorney–client privilege and by Costa Rica's Law 8968 on personal data. Security reports are taken seriously and handled with priority.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report vulnerabilities privately through GitHub's **[private vulnerability reporting](https://github.com/OscarCH0609/JuriData/security/advisories/new)** (repository → _Security_ → _Report a vulnerability_).

Please include:

- a description of the issue and its potential impact,
- steps to reproduce it (a proof of concept if possible),
- the affected version, commit, or URL.

Never include real personal data in a report. If you accidentally accessed someone else's data while testing, stop, do not keep a copy, and mention it in the report.

## What to expect

| Step                            | Target time                                 |
| ------------------------------- | ------------------------------------------- |
| Acknowledgement of your report  | 3 business days                             |
| Initial assessment and severity | 7 business days                             |
| Fix for critical issues         | As soon as possible, usually within 30 days |

You will be kept informed of progress and credited in the advisory if you wish.

## Supported versions

JuriData is in active development (0.x). Only the latest release on `main` receives security fixes.

## Scope

In scope: this repository's code, its CI configuration, and the deployed application.

Out of scope: denial-of-service attacks, social engineering, and vulnerabilities in third-party services (Netlify, Supabase, Google), which should be reported to those vendors.

## Commitments in this repository

- Secrets are never committed: gitleaks runs in a pre-commit hook and in CI, alongside GitHub secret scanning and push protection.
- Any leaked credential is considered compromised and rotated immediately; removing it from Git history is not enough.
- Every database table is protected by row-level security, with tests that prove one office cannot access another office's data (from Phase 1 on).

---

## Resumen en español

Para reportar una vulnerabilidad, **no abras un issue público**: usá el reporte privado de vulnerabilidades de GitHub (_Security_ → _Report a vulnerability_). Incluí una descripción, los pasos para reproducirla y la versión afectada, sin datos personales reales. Respondemos en 3 días hábiles como máximo.
