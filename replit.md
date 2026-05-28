# Global Supply Chain Track & Trace Portal

A full-stack logistics SaaS platform for tracking shipments, uploading XML shipping documents, detecting billing discrepancies, and monitoring data anomalies.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm --filter @workspace/portal run dev` — run the React frontend (served at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned by Replit)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- **Frontend**: React 18 + Vite, Tailwind CSS v4, Wouter (routing), TanStack Query
- **Backend**: Express 5, Multer (file uploads), fast-xml-parser (XML validation/parsing)
- **DB**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — Database schema (shipments, alerts, uploadLogs)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not hand-edit)
- `lib/api-zod/src/generated/` — Generated Zod validation schemas (do not hand-edit)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/xmlService.ts` — XML validation, parsing, billing & consistency checks
- `artifacts/portal/src/pages/` — React pages (Dashboard, Shipments, Upload, Alerts, Logs)
- `artifacts/portal/src/components/Layout.tsx` — App shell with sidebar navigation
- `sample/sample_shipment.xml` — Sample XML file for testing the upload feature

## Architecture decisions

- **Contract-first API**: OpenAPI spec drives codegen for both frontend hooks and backend Zod validators — no type drift between layers.
- **PostgreSQL over MongoDB**: Consistent with the monorepo's Drizzle ORM setup; relational queries for stats aggregation are simpler and faster.
- **In-memory multer storage**: XML files are processed in-memory (no temp files on disk) for simpler cleanup and better Replit compatibility.
- **Conflict-upsert on upload**: Re-uploading an XML with the same `ShipmentId` updates the existing record rather than erroring — allows re-processing corrected files.
- **Billing check formula**: Calculates expected cost at $5.50/kg; flags if invoiced amount differs from expected by more than 10%.

## Product

- **Dashboard** (`/`) — Stats cards (total, pending, in-transit, delivered, exceptions, billing flags, consistency flags) + recent activity table
- **Shipment Tracking** (`/shipments`) — Searchable, filterable table of all shipments with status badges and flag indicators; row click opens detail panel with full shipment info + status update
- **XML Upload** (`/upload`) — Drag-and-drop XML uploader with inline validation feedback; shows billing/consistency flags detected after processing
- **Alerts** (`/alerts`) — Tabbed view of billing discrepancy alerts and consistency anomaly alerts with severity indicators
- **Upload Logs** (`/logs`) — History of all upload attempts (success/failed) with error messages

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after editing `openapi.yaml`
- Always run `pnpm run typecheck:libs` after editing any file in `lib/db/src/schema/` before running the api-server typecheck
- Always run `pnpm --filter @workspace/db run push` after schema changes
- The `multer` file filter accepts only `.xml` files — test uploads must use the `.xml` extension

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
