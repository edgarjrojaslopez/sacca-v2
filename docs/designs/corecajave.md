# CoreCajaVE: Sistema Integral de Administración de Caja de Ahorros (Venezuela)

* **Author:** OpenCode Agent / User
* **Date:** 2026-11-25

## Overview

CoreCajaVE is a full-stack web application designed to automate the accounting, operational, and financial management of a Savings and Social Provision Fund (Caja de Ahorros) in Venezuela, fully aligned with SUDECA (Superintendencia de Cajas de Ahorro) regulations.

## Analysis

The application incorporates complex domain requirements specific to the Venezuelan financial landscape:
1. **Bimonthly & Indexed Operations:** Dual tracking in Bolívares (`VES`) and US Dollars (`USD` / Account Unit) with daily official exchange rate integration from Banco Central de Venezuela (`BCV`) for revaluation of member balances (`haberes`), loan installments, and statements.
2. **Savings Structure:** Strict separation of *Aporte Socio* (payroll deduction), *Aporte Patronal* (employer contribution), and *Ahorro Voluntario* (voluntary savings).
3. **Role-Based Access Control (RBAC):** Distinct portals for Socio (Member), Bancos (Banking Operations), Consejo de Administración (Approver), Consejo de Vigilancia (Auditor), and Super Administrador.
4. **Robust Technical Stack:** Next.js (App Router), TypeScript, Tailwind CSS, Shadcn/UI, Prisma/Drizzle with MySQL 16+ (`DECIMAL(18, 4)` for precise monetary calculations), and secure authentication/audit logging.

Multi-lens review of the anchored hypothesis (manual multi-lens pass; automated Goldfish delegation was unavailable in this session):

1. **Contrarian / YAGNI:** The core problem is manual tracking of savings balances and loan installments. The strongest objection is scope. The anchored hypothesis already implies a large system (members, treasury, loans, approvals, audit). The weakest point: the immediate pain may be addressed by a read-only member portal first, before payroll and loan workflows are built. Whether the full scope is justified is unresolved.
2. **Cost, Quota & Token Economics:** The concept targets a single fund, so peak QPS, memory, and database load should be low. The main cost risk is custom-build versus adopting existing core-banking or ledger software. LLM token budget for development should be tracked.
3. **UX & Developer Ergonomics:** The member portal must be mobile-first for SUDECA context. Developer ergonomics require stable error codes (e.g., `422 Unprocessable Entity`) and versioned API contracts.
4. **Migration & Backward Compatibility:** Moving from spreadsheets/paper to MySQL requires a data migration, validation, and cutover plan; rollback means reverting to manual records until verified.
5. **Observability & SRE:** An immutable audit log (old/new values, entity, action) and tracing for ledger writes are required; oncall triage at 3 AM needs actionable telemetry.
6. **Long-Term Tech Debt & Maintenance:** The loan lifecycle state machine and automatic guarantee blocking need explicit design to avoid brittle transitions.

Key objections and open risks from the review:

- **Scope risk:** The full-featured system may exceed the actual first demand; the read-only member portal may deliver the core value sooner.
- **Migration risk:** No clear plan yet for migrating spreadsheet/paper records into MySQL with verification before cutover.
- **Audit risk:** Audit immutability requirements add implementation complexity that is easy to get wrong.

Key decisions from ideation:

- Decision: narrow scope to a read-only member portal first, before payroll, loan, and audit modules.
- Proceed with formal design architecture (`/egm-draft` intake) using `specs.md` and `concepts_brief.md` as the primary sources.

Pending next steps:

1. Resolve migration plan from spreadsheets/paper to MySQL with verification before cutover.
2. Validate audit immutability implementation before proceeding to formal design.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  - Member dashboard for balance consultation, statement downloads, and loan/withdrawal simulation & requests.
  - Operational Bancos portal for payroll batch imports, BCV rate registration, and payment reconciliation.
  - Approval workflow for loans and withdrawals by the Board of Administration.
  - Immutable audit logging and read-only auditing tools for the Surveillance Council.
* **Out-of-Scope Non-Goals:**
  - Direct banking API wire transfers (handled via batch file generation for bank clearing houses and manual/automated confirmation).
  - Multi-country legal frameworks in v1 (strictly tailored to Venezuelan SUDECA regulations).

## Alternatives Weighed

- **Floating-point calculations (`FLOAT`/`DOUBLE`):** Rejected due to rounding errors in financial audits. Strictly mandated MySQL `DECIMAL(18, 4)` for all currency fields.
- **Monolithic legacy server:** Rejected in favor of a modern Next.js + MySQL decoupled full-stack architecture to ensure rapid UI responsiveness and robust API contracts.

## Key Decisions & Staging for Next Steps

- Conducted multi-lens review for the anchored hypothesis (manual multi-lens pass; automated Goldfish delegation was unavailable in this session).
- Decision: narrow scope to a read-only member portal first, before payroll, loan, and audit modules.
- Proceed with formal design architecture (`/egm-draft` intake) using `specs.md` and `concepts_brief.md` as the primary sources.

Pending next steps:

1. Resolve migration plan from spreadsheets/paper to MySQL with verification before cutover.
2. Validate audit immutability implementation before proceeding to formal design.
