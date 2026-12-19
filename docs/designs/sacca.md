# SACCA: Sistema Administrativo y Contable para Cajas de Ahorro

*   **Author:** OpenCode Agent / User
*   **Status:** Implemented (Release 1 — acceso interno)
*   **Date:** 2026-11-25 (actualizado: 2026-11-26)

--------------------------------------------------------------------------------

## Overview

SACCA is a full-stack web application intended to replace manual savings balance and loan tracking for a Savings and Social Provision Fund (Caja de Ahorros) in Venezuela, aligned with SUDECA (Superintendencia de Cajas de Ahorro) regulations. The application is for the exclusive use of the savings fund and serves internal users (bancos, board, auditor, super administrator).

## The User Experience (UI/UX)

*   **Tailwind CSS** is the styling mechanism for the application UI, per the stack approved in `specs.md`.
*   **Mobile-first** design so internal users can review balances from field devices.
*   **BCV rate toggle** in the header to switch between VES and USD views.
*   **Shadcn/UI** components for a consistent, accessible UI.
*   **TanStack Query + Zod** for data fetching and validation.

## The Problem

The fund currently tracks savings balances and loan installments in spreadsheets and on paper. Manual tracking can lead to errors and lacks a durable audit trail. The team wants a web application that replaces this manual tracking with exact money handling and an accurate audit trail.

## Goals

*   Replace manual savings and loan balance tracking with a web application.
*   Provide internal operational access to balances and statements in the first release.
*   Keep money calculations exact and maintain an accurate audit trail.

## Non-Goals

*   Direct banking API wire transfers.
*   Multi-country legal frameworks in v1.

## Open Questions

*   **Question 1 (resuelto):** plan de migración desde planillas/papel → ver
    `docs/designs/sudeca-mapping-and-migration.md` (6 fases con conciliación doble vía).
*   **Question 2 (resuelto):** inmutabilidad del audit log a nivel de base de datos —
    triggers MySQL `trg_auditlog_before_update` y `trg_auditlog_before_delete` bloquean
    UPDATE y DELETE en la tabla `auditlog` (ver `scripts/protect-audit-log.sql`).
    Escritura solo permitida desde `lib/audit.ts` (`createAuditLog`).

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

### Context from specs.md

The source specification (`C:\Users\Edgar Rojas\dev\sacca-v2\specs.md`) defines the recommended stack and module boundaries:

*   **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + Shadcn/UI + TanStack Query + Zod.
*   **Backend:** Node.js (Next.js Route Handlers / Server Actions) with clean architecture.
*   **Database:** MySQL 8+ with strict `DECIMAL(18, 4)` for money; ORM Prisma or Drizzle.
*   **Auth/Security:** Auth.js / JWT with refresh tokens, RBAC, optional 2FA for admin roles.

### Architecture for the first release (internal operational access)

*   **Web client:** Next.js App Router pages/components for internal users; TanStack Query for server state; Zod for validation.
*   **API layer:** Next.js Route Handlers under `/api/v1/...` exposing balance and ledger endpoints; PDF generation via PDFKit/React-PDF.
*   **Data layer:** MySQL (XAMPP) con Prisma; `savings_accounts`, `savings_ledger`, `loans`,
    `loan_installments`; money via `DECIMAL(18, 4)`.

```text
Internal user (Bancos / Consejo / Auditoría) -> Next.js App Router -> Route Handlers (/api/v1/...) -> MySQL (savings_accounts, savings_ledger) -> PDF
```

*   **Base de datos:** MySQL 8 (XAMPP local, esquema `sacca`) con Prisma ORM; los campos
    monetarios usan `DECIMAL(18, 4)`.

### API surface for first release

*   Balance and ledger statement retrieval endpoints under `/api/v1/...`.
*   PDF statement generation endpoint.
*   BCV exchange rate endpoint (`/api/v1/internal/exchange-rates/latest`).
*   Loans portfolio endpoint (`/api/v1/internal/loans`) con agregación de cuotas.
*   Auth: `/api/auth/[...nextauth]` (NextAuth v5, credentials + `bcrypt`).

### Security (release 1)

*   Páginas `/internal/*` redirigen a `/?callbackUrl=...` si no hay sesión (middleware).
*   APIs `/api/v1/internal/*` responden `401` (sin sesión) / `403` (rol no interno).

### Decisions and trade-offs

*   The first release keeps backend logic minimal; loan and treasury modules are deferred per the narrowed scope decision.

### Compliance considerations

*   The design must account for the SUDECA chart of accounts when mapping ledger entries and financial reports.
*   Regulatory actions (Providencias, Circulares, Comunicados, Leyes) affecting accounting treatment must be tracked as design constraints.

--------------------------------------------------------------------------------

## Alternatives Considered

### Alternative A: Floating-point calculations (FLOAT/DOUBLE)

*   **Pros**: Simpler arithmetic; less explicit typing.
*   **Cons**: Rounding errors in financial audits.
*   **Reason for Rejection**: MySQL `DECIMAL(18, 4)` is mandated for all currency fields.

### Alternative B: Monolithic legacy server

*   **Pros**: Single deployable unit; simpler ops in small teams.
*   **Cons**: Slower UI responsiveness; heavier coupling.
*   **Reason for Rejection**: Modern Next.js + MySQL decoupled full-stack architecture chosen for rapid UI responsiveness and robust API contracts.

### Alternative C: Adopt existing core-banking or ledger software

*   **Pros**: Faster initial build; proven logic.
*   **Cons**: Longer adoption curve; may not match SUDECA-specific indexed operations.
*   **Reason for Rejection**: Custom build retained for now, pending cost/benefit validation during formal design.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Target Files to Create/Modify

#### 1. Database schema (Prisma/Drizzle) — Modify

*   **Type / Scope**: MySQL schema for `savings_accounts` and `savings_ledger`.
*   **Proposed Changes**: Define money fields with `DECIMAL(18, 4)`, enums for transaction types, timestamps.

#### 2. Internal operational pages — Create

*   **Type / Scope**: Next.js App Router pages/components for internal users (treasury, board, auditor) to review balances and ledger entries.
*   **Proposed Changes**: Balance display, ledger entries list, PDF generation entry point.

#### 3. Internal API routes — Create

*   **Type / Scope**: Next.js Route Handlers exposing balance and ledger endpoints.
*   **Proposed Changes**: Balance/ledger retrieval endpoints and PDF statement generation endpoint.

#### 4. Auth / RBAC — Modify

*   **Type / Scope**: Auth.js / JWT integration with RBAC for internal roles.
*   **Proposed Changes**: Role guards for internal operational endpoints.

### Verification Plan

*   **Build**: `npm run build`.
*   **Unit Tests**: Balance/ledger calculation and integrity tests.
*   **Static Analysis & Linting**: `eslint` / TypeScript checks.
*   **E2E / Integration**: Internal balance/ledger retrieval flow.

--------------------------------------------------------------------------------

## Goals

*   Replace manual savings and loan balance tracking with a web application.
*   Provide internal operational access to balances and statements in the first release.
*   Keep money calculations exact and maintain an accurate audit trail.

## Non-Goals

*   Direct banking API wire transfers.
*   Multi-country legal frameworks in v1.

## Open Questions

*   **Question 1 (resuelto):** plan de migración desde planillas/papel → ver
    `docs/designs/sudeca-mapping-and-migration.md` (6 fases con conciliación doble vía).
*   **Question 2 (resuelto):** inmutabilidad del audit log a nivel de base de datos —
    triggers MySQL `trg_auditlog_before_update` y `trg_auditlog_before_delete` bloquean
    UPDATE y DELETE en la tabla `auditlog` (ver `scripts/protect-audit-log.sql`).
    Escritura solo permitida desde `lib/audit.ts` (`createAuditLog`).
