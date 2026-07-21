# Accounting Web

**Status:** Full AR/AP client on `zatgo_core` accounting hub  
**Kind:** Next.js  
**Backend:** ERPNext core via `zatgo_core.api.v1.accounting`  
**Package:** `@zatgo/accounting-web`  
**Stack:** [FRONTEND_STACK](../../../Docs/Foundation/FRONTEND_STACK.md)

## Auth

Sign in with ERPNext / Frappe **site URL + email/password**. Login runs on the Next.js server (`/api/erpnext/*`) via `@zatgo/erpnext` and stores an encrypted httpOnly cookie (`zatgo_acct_erpnext`).

Set `ERPNEXT_SESSION_SECRET` in production. For local dev, copy `.env.example` to `.env.local` and set `ALLOW_INSECURE_DEV_SECRETS=1`.

## Features

| Page | Purpose |
|------|---------|
| Dashboard | Open AR/AP, overdue, recent invoices |
| Customers / Suppliers | Parties |
| Customer invoices | Sales Invoice list / create / submit |
| Bills | Purchase Invoice list / create / submit |
| Payments | Receive against SI / pay against PI |
| Journals | Simple journal entry |
| Reports | Outstanding, GL, P&L |

## Run

```bash
pnpm install
pnpm --filter @zatgo/accounting-web dev
# → http://localhost:3008
```
