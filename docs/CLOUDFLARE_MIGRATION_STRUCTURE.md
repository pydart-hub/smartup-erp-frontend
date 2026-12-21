# SmartUp ERP — Hostinger VPS to Cloudflare Migration Structure & Risk Analysis

> **Status:** Architectural Study & Risk Assessment (Not Implemented — Awaiting Command)  
> **Branch Strategy:**  
> - `main` = Active **Hostinger VPS Production** codebase (remains untouched & live)  
> - `cloudflare` = Parallel **Cloudflare Production Architecture** branch (built side-by-side without impacting VPS or production data)

---

## 1. Strategic Overview: Parallel `main` vs `cloudflare` Architecture

You want to migrate the SmartUp ERP hosting layer off **Hostinger VPS (`76.13.244.60`)** onto **Cloudflare**, without an immediate cutover, without touching live VPS operations, and **without touching or changing Frappe Cloud (`https://smartup.m.frappe.cloud`) data, schema, or behavior**.

- **Frappe Cloud stays 100% unchanged (untouched external backend):**
  - Frappe Cloud (`https://smartup.m.frappe.cloud`) is **not** being migrated or modified.
  - Zero changes to Frappe MariaDB tables, DocTypes, Custom Fields, User Permissions, Server Scripts, or existing `backend/` reference definitions.
  - All Frappe REST API contracts, payloads, filters, and workflows (`/api/proxy/[...path]`, `frappeAdmin.ts`, `invoiceService.ts`, `receiptService.ts`, `reconcileRazorpayPayment.ts`, `o2oStoredRate.ts`, `frappeLevelExam.ts`) stay **identical** to `main`.
- **`main` stays as Hostinger VPS production:**
  - [.github/workflows/deploy.yml](file:///d:/Stibe/smartup-erp-frontend/.github/workflows/deploy.yml) only triggers on pushes to `main`.
  - [scripts/deploy.sh](file:///d:/Stibe/smartup-erp-frontend/scripts/deploy.sh) hardcodes `BRANCH="main"` and reloads PM2 (`smartup-erp-1`..`smartup-erp-4`) + Nginx on `76.13.244.60`.
  - Live domain `smartuplearning.net` (and all subdomains) continues routing to Hostinger VPS.
- **`cloudflare` is the target Cloudflare production branch (NOT a staging branch):**
  - The `cloudflare` branch holds the real, production-grade Cloudflare Workers codebase (`wrangler.jsonc`, Workers bindings for Hyperdrive/R2/KV, edge-compatible modules, and Cloudflare CI/CD).
  - Until cutover day, `cloudflare` does not serve `smartuplearning.net` traffic and does not touch live VPS databases or live Frappe/Razorpay writes.
  - When ready to migrate, `cloudflare` becomes the live production deployment for `smartuplearning.net` (either deployed directly from `cloudflare` or merged into `main` once VPS is retired).

---

## 1A. Frappe Cloud Non-Modification & Safety Contract

To guarantee Frappe Cloud (`https://smartup.m.frappe.cloud`) data and existing ERP behavior remain 100% unaffected:

1. **Zero Frappe Schema or Data Changes:**
   - Do **not** alter DocTypes, Custom Fields, `backend/` Python/JSON specs, or Frappe API payloads.
   - Keep `/api/proxy/[...path]` (`src/app/api/proxy/[...path]/route.ts`) branch-scoping (`COMPANY_SCOPED_DOCTYPES`), User-Permission token passthrough, and `Sales User` branch rules identical to `main`.
2. **Watch Out for `generate_keys` During Login Testing (`src/app/api/auth/login/route.ts`):**
   - `/api/auth/login` calls `POST /api/method/frappe.core.doctype.user.user.generate_keys?user=<email>` on Frappe Cloud, which **rotates that user's `api_secret` in Frappe**.
   - **Rule:** Never test `/api/auth/login` on `cloudflare` with an active production staff user who is logged into Hostinger VPS (`main`), or it will invalidate their active VPS `smartup_session` API secret.
3. **Preserve `Expect: 100-continue` & MariaDB Concurrency Protections:**
   - As noted in `src/app/api/auth/login/route.ts` and `src/app/api/proxy/[...path]/route.ts`, Node `axios` can inject `Expect: 100-continue` which Frappe Cloud rejects with `HTTP 417`. Standardizing server-side `axios` calls (`assign-instructor-role`, `remove-accounts-permission`, `login`, `createServerFrappeClient`) on native `fetch()` keeps Frappe Cloud behavior safe and identical.
   - Client-side serialization (`enqueueCheckinTask` in `src/lib/api/employees.ts`) for `Employee Checkin` MariaDB `tabSeries` gap-lock protection runs in the browser and continues working unchanged through `/api/proxy/[...path]` on Workers.
4. **No Pre-Cutover Frappe Write/Sync Execution:**
   - Never invoke Frappe write endpoints (admissions, `executeCreateInvoices`, `reconcileRazorpayPayment`, `frappeLevelExamDoctypeSync` sync/create, `reset-parent-password`, `delete-student`, `discontinue-student`) from `cloudflare` pre-cutover verification.

---

## 2. Deep Codebase & Platform Inventory

### A. Application Modules (`src/app/` — 248 API Routes, 11 App Areas)

| Module | Routes & Pages | Current Backend / Data Store |
|---|---|---|
| **1. Core Offline ERP Dashboards** | `/dashboard/*` (16 roles: Director, Management, Branch Manager, GM, Curriculum Dept, Academic Planning, Mentor, HR Manager, Class Incharge, Instructor, Sales User, Batch Coordinator, Teacher, Parent, Admin, Content Admin) | **Frappe Cloud** (`https://smartup.m.frappe.cloud`) via REST API + Next.js API routes |
| **2. Subdomain Router & RBAC** | `src/proxy.ts` (`enquiry.`, `levelup.`, `scholar.`, `diagnosis.`, `predictor.`) | Cookie-based `smartup_session` + host-header rewrites |
| **3. Public / Scholarship / Diagnosis Exams & Grade Predictor** | `/scholar`, `/diagnosis`, `/exam-site`, `/plus-two-predictor`, `/api/public-exam/*`, `/api/scholar/*`, `/api/predictor/*` | **PostgreSQL #1** (`STANDALONE_DATABASE_URL`, `prisma/schema.prisma`) |
| **4. LevelUp GCC Exams & Registrations** | `/levelup`, `/api/levelup/*` | **PostgreSQL #2** (`LEVELUP_DATABASE_URL`, `prisma/levelup.prisma` → `src/generated/levelup-client`) |
| **5. CBSE Crash Course Enquiry CRM** | `/enquiry`, `/api/enquiry/*` | **PostgreSQL #3** (`ENQUIRY_DATABASE_URL`, `prisma/enquiry.prisma` → `src/generated/enquiry-client`) |
| **6. Parent Level / Diagnosis Exams (Hybrid Store)** | `/dashboard/parent/level-exams/*`, `/dashboard/branch-manager/level-exams/*`, `/dashboard/general-manager/level-exams/*`, `/api/level-exams/*` | **Dual Stores:**<br>1. `frappeLevelExamStore.ts` + `frappeLevelExamDoctypeSync.ts` (Frappe DocTypes + `docs/Level Test/JSON/`)<br>2. `localLevelExamStore.ts` (`src/data/level-exams/*.json`) & `src/lib/level-exams/storage.ts` (`os.tmpdir()` / `pg`) |
| **7. Branch Monthly Targets** | `/api/director/monthly-targets/*` | **Local JSON File:** `src/data/branch-monitoring/targets.json` (`branchTargetStore.ts`) |
| **8. Payments, Receipts & Webhooks** | `/pay/[token]`, `/api/pay/*`, `/api/payments/*`, `/api/razorpay/webhook`, `/api/cofee/webhook` | **Razorpay** (per-branch keys), **CoFee**, **Frappe Cloud**, **Meta WhatsApp**, **3-Account SMTP** |
| **9. AI & MCP Endpoints** | `/mcp`, `/api/mcp`, `/api/ai/*`, `.well-known/ai-plugin.json` | `src/lib/server/aiErpEngine.ts` → Frappe Cloud REST API |
| **10. Exports & Report Sharing** | `/api/director/export-students`, `/api/director/fees-overview-export`, `/api/director/share-report-whatsapp`, `/api/public/reports/download/[token]` | `exceljs`, `jspdf`, Meta WhatsApp Media Upload + **In-Memory `Map`** (`report-token-store.ts`) |
| **11. Demo & Frappe Reference Schemas** | `/demo/*`, `backend/*` (Frappe DocType JSONs & Python reference methods for `level_exam`, `work_assignment`, `sales_admission_entry`) | Static demo UI (`backend/` is reference metadata for Frappe Cloud, not executed on Next.js server) |

### B. What Currently Runs on Hostinger VPS (`76.13.244.60`)

1. **Compute:** Nginx (`least_conn` reverse proxy) → 4 PM2 Next.js `16.1.6` processes (`3001`, `3005`, `3006`, `3007`).
2. **Databases:** 3 local PostgreSQL databases (`STANDALONE_DATABASE_URL`, `ENQUIRY_DATABASE_URL`, `LEVELUP_DATABASE_URL`).
3. **Local Disk State:** `src/data/branch-monitoring/targets.json`, `src/data/level-exams/*.json`, `docs/Level Test/JSON/*.json`, and `os.tmpdir()`.
4. **Already External (Not on Hostinger VPS):** Frappe Cloud (`smartup.m.frappe.cloud`), Razorpay, Meta WhatsApp Cloud API, CoFee, Gmail SMTP.

---

## 3. Code & Infrastructure Changes Required on `cloudflare` Branch

Cloudflare Workers run in V8 isolates (`workerd`) with **no persistent disk, no `child_process`, no global TCP connection pooling across requests, and no native C++ Node addons**.

| # | Component & Exact Files | VPS / Node.js Pattern (Current) | Cloudflare Production Pattern (`cloudflare` Branch) |
|---|---|---|---|
| **1** | **Next.js 16 Runtime** (`next.config.ts`, `src/proxy.ts`) | `next build` + `next start` across 4 PM2 Node processes | **`vinext` + Cloudflare Workers** (primary check via `npx vinext check`), with **`@opennextjs/cloudflare`** as fallback if `vinext` lacks parity on any of the 248 routes. Static assets (`public/`, client bundles) served via **Workers Static Assets**. |
| **2** | **3 PostgreSQL Databases** (`prisma/*.prisma`, `src/lib/public-exam/db.ts`, `src/lib/enquiry/db.ts`, `src/lib/levelup-exam/db.ts`) | Local VPS PostgreSQL + `globalThis` `PrismaClient` singletons | **Managed PostgreSQL** (e.g., Neon / Supabase — or VPS Postgres during transition) accessed via **3 Cloudflare Hyperdrive bindings** + `@prisma/adapter-pg` (`maxUses: 1`) instantiated per request. Zero SQL/schema dialect rewrite needed. |
| **3** | **Local Filesystem JSON Stores** (`branchTargetStore.ts`, `localLevelExamStore.ts`, `storage.ts`, `frappeLevelExamDoctypeSync.ts`) | `fs/promises` read/write/rename on `src/data/` & `os.tmpdir()` | • Move `targets.json` (`branchTargetStore`) into **PostgreSQL** (new Prisma model) or **Cloudflare KV / D1**.<br>• Move `localLevelExamStore` runtime & uploaded exam JSONs into **PostgreSQL + Cloudflare R2**.<br>• Import static question banks (`docs/Level Test/JSON/*.json`) as bundled JSON/TS modules (read-only, zero `fs` calls). |
| **4** | **PowerShell `.docx` Parser** (`src/lib/server/levelExamDocParser.ts`) | Writes `.docx` to `os.tmpdir()` and calls `execFile("powershell", ... Expand-Archive ...)` | Replace with pure-JS in-memory unzip + XML text extraction (`fflate` or `jszip` directly on `await file.arrayBuffer()`). Works cross-platform and inside Workers. |
| **5** | **In-Memory Report Download Store** (`report-token-store.ts`, `share-report-whatsapp/route.ts`, `public/reports/download/[token]/route.ts`) | In-memory `Map<string, CachedReportFile>` + `setInterval` | Store temporary report buffers in **Cloudflare R2** (with 1-hour object lifecycle / expiry metadata) or **Cloudflare KV** (`expirationTtl: 3600`). |
| **6** | **SMTP Email Failover** (`src/lib/utils/email.ts`) | `nodemailer` + `dns.setDefaultResultOrder("ipv4first")` with `_1`/`_2`/`_3` SMTP failover | Replace `nodemailer` with an **HTTP transactional email provider** (e.g., Resend / Brevo) as primary, or **`worker-mailer`** over `cloudflare:sockets` (`nodejs_compat`) to keep multi-account SMTP failover. |
| **7** | **Razorpay Integration** (`src/lib/utils/razorpay.ts`, `src/app/api/razorpay/webhook/route.ts`, `src/app/api/pay/*`) | `razorpay` Node SDK + Node `crypto` | Replace `new Razorpay(...)` with lightweight native `fetch()` calls to `https://api.razorpay.com/v1/*` + Web Crypto (`crypto.subtle`) / guarded `timingSafeEqual`. |
| **8** | **Unused Native Addon** (`package.json`) | `"canvas": "^3.2.3"` listed in `dependencies` (never imported in `src/`) | Remove `"canvas"` from `package.json` on the `cloudflare` branch (prevents native build/bundle failure). |
| **9** | **Runtime Env / Secrets Reads** (`aiErpEngine.ts`, `receiptService.ts`, `invoiceService.ts`, `o2oStoredRate.ts`, `razorpay/webhook/route.ts`, etc.) | Top-level `const FRAPPE_API_KEY = process.env.FRAPPE_API_KEY` + hardcoded fallback values in `aiErpEngine.ts` | Read env/secrets dynamically inside handlers (via `process.env` with `nodejs_compat` or `env` binding from `cloudflare:workers`), remove hardcoded fallback secrets in `aiErpEngine.ts`, and store all secrets in Cloudflare Worker Secrets. |

---

## 4. Target Cloudflare Production Architecture

```text
                                 Internet (Users, Parents, Students, Webhooks)
                                                      │
                                          Cloudflare Edge (DNS + SSL + WAF)
                                                      │
                              ┌───────────────────────┴───────────────────────┐
                              │  smartuplearning.net + 5 Subdomains           │
                              │  (enquiry, levelup, scholar, diagnosis,       │
                              │   predictor)                                  │
                              └───────────────────────┬───────────────────────┘
                                                      ▼
                                      Cloudflare Worker (`cloudflare` branch)
                                      ├─ Workers Static Assets (`public/`, JS/CSS)
                                      ├─ `src/proxy.ts` (subdomain & auth routing)
                                      ├─ 248 Next.js API Routes + App Router Pages
                                      ├─ Cloudflare Smart Placement (close to backend)
                                      └─ Workers Logs & Traces (Observability)
                                                      │
            ┌────────────────────┬────────────────────┼────────────────────┬────────────────────┐
            ▼                    ▼                    ▼                    ▼                    ▼
   Cloudflare R2          Cloudflare KV     3x Cloudflare Hyperdrive   External SaaS      Email Transport
   • Temp report files    • Fast tokens /   • STANDALONE_DB (Postgres) • Frappe Cloud     • HTTP Email API
   • Uploaded .docx /       config state    • LEVELUP_DB (Postgres)    • Razorpay REST      or worker-mailer
     exam JSON imports                      • ENQUIRY_DB (Postgres)    • Meta WhatsApp      (3-acct failover)
                                                      │                • CoFee Webhook
                                                      ▼
                                            Managed PostgreSQL
                                            (Neon / Supabase / Cloud SQL)
```

---

## 5. Target Repository Structure (`main` vs `cloudflare`)

```text
smartup-erp-frontend/
│
├── [Branch: main] ──► Hostinger VPS Production (UNTOUCHED)
│   ├── .github/workflows/deploy.yml       # Triggers ONLY on push to main
│   ├── scripts/deploy.sh                  # Pulls main, runs prisma db push, reloads PM2
│   ├── ecosystem.config.js                # 4 PM2 instances (3001, 3005, 3006, 3007)
│   └── ... (existing Node.js / VPS code unchanged)
│
└── [Branch: cloudflare] ──► Cloudflare Production Architecture (PARALLEL)
    ├── .github/workflows/deploy-cloudflare.yml  # Triggers ONLY on push to cloudflare
    ├── cloudflare.config.ts                    # Worker, compatibility_date, nodejs_compat,
    │                                           # assets, smart placement, observability, R2/KV/Hyperdrive
    ├── vite.config.ts                          # vinext() + @cloudflare/vite-plugin
    ├── .npmrc                                  # legacy-peer-deps=true for R3F + React 19.3
    ├── next.config.ts                          # Cloudflare-compatible config
    ├── package.json                            # Removes unused `canvas`; adds `vinext`, `@vinext/cloudflare`,
    │                                           # `cf`, `vite`, `@cloudflare/vite-plugin`, `fflate`, `@prisma/adapter-pg`
    ├── prisma/
    │   ├── schema.prisma                       # Added BranchTarget / LevelExam models if moving off JSON
    │   ├── enquiry.prisma                      # Hyperdrive / driver-adapter compatible
    │   └── levelup.prisma                      # Hyperdrive / driver-adapter compatible
    └── src/
        ├── proxy.ts                            # Multi-subdomain routing (main + preview hostnames)
        ├── lib/
        │   ├── public-exam/db.ts               # Per-request Hyperdrive + PrismaPg (`maxUses: 1`)
        │   ├── enquiry/db.ts                   # Per-request Hyperdrive + PrismaPg (`maxUses: 1`)
        │   ├── levelup-exam/db.ts              # Per-request Hyperdrive + PrismaPg (`maxUses: 1`)
        │   ├── reports/report-token-store.ts   # R2 / KV backed download tokens
        │   ├── server/branchTargetStore.ts     # Postgres / KV backed monthly targets
        │   ├── server/localLevelExamStore.ts   # Postgres / R2 + static JSON imports
        │   ├── server/levelExamDocParser.ts    # Pure-JS `fflate`/`jszip` parser
        │   ├── server/aiErpEngine.ts           # Dynamic env reads (no hardcoded secrets)
        │   ├── utils/email.ts                  # HTTP email API / `worker-mailer`
        │   └── utils/razorpay.ts               # Native `fetch()` + Web Crypto
        └── app/
            └── ... (248 API routes + UI pages updated for dynamic env & bindings)
```

---

## 6. Comprehensive Risk Assessment (Before Implementation)

### A. Production Safety & Data Integrity Risks

| # | Risk | Severity | What Could Go Wrong | Mitigation |
|---|---|---|---|---|
| **1** | **Accidental Mutations to Live Frappe Cloud** | **CRITICAL** | Frappe Cloud (`smartup.m.frappe.cloud`) is shared by both VPS and Cloudflare. Running write/admission/invoice/discontinuation flows during pre-cutover verification on `cloudflare` would alter live student and accounting records. | Enforce strictly read-only verification against Frappe while running pre-cutover checks on `cloudflare`; never run test invoice creation, payment reconciliation, or discontinuation endpoints against live Frappe records. |
| **2** | **Accidental Writes to Live VPS PostgreSQL** | **HIGH** | Running `prisma db push` or testing `/scholar`, `/levelup`, or `/enquiry` writes from `cloudflare` before cutover would pollute or alter live VPS database tables. | Keep VPS PostgreSQL strictly bound to `main`/VPS. Connect `cloudflare` pre-cutover deployments only to isolated test/cloned databases until cutover day, then migrate VPS Postgres data cleanly (`pg_dump` / `pg_restore`). |
| **3** | **Live Razorpay / CoFee Webhook & WhatsApp Side Effects** | **HIGH** | Configuring live Razorpay keys or pointing production webhooks (`/api/razorpay/webhook`, `/api/cofee/webhook`) to the `cloudflare` deployment prematurely would trigger duplicate Payment Entries or send live WhatsApp/email receipts to parents. | Keep live Razorpay/CoFee webhooks pointed solely at Hostinger VPS until cutover; use Razorpay test keys while validating `cloudflare` prior to cutover. |
| **4** | **Data Loss on `src/data/` JSON Migration** | **HIGH** | `src/data/branch-monitoring/targets.json`, `src/data/level-exams/catalog.json`, `src/data/level-exams/runtime.json`, and `src/data/level-exams/imports/` hold live operational data on the VPS disk. Switching DNS without exporting these from the VPS disk loses director targets and uploaded exams. | Before cutover, pull/seed the latest VPS `targets.json` and `level-exams/` JSON files into the new database/R2 store and verify parity. |

### B. Cloudflare Workers Runtime & Limit Risks

| # | Risk | Severity | What Could Go Wrong | Mitigation |
|---|---|---|---|---|
| **5** | **128 MB Memory & CPU Limits on Heavy Export Routes** | **HIGH** | `src/app/api/director/export-students/route.ts` and `src/app/api/director/fees-overview-export/route.ts` fetch large datasets from Frappe and build multi-sheet `ExcelJS` / `jsPDF` buffers in memory. Large student lists could exceed Workers' **128 MB per-isolate RAM limit** or CPU budget. | • Requires **Workers Paid plan** (Free plan 10ms CPU / 50 subrequests will fail).<br>• Load-test export routes with production-sized datasets before cutover.<br>• If memory exceeds 128 MB, move heavy export generation to client-side (like existing `XLSX.writeFile` pages) or a **Cloudflare Container**. |
| **6** | **Subrequest Limits (1,000/req on Paid Plan)** | **MEDIUM** | Routes that loop over Frappe documents (e.g., `frappeLevelExamDoctypeSync.ts`, `frappeLevelExamStore.ensureStudentSnapshots`, or multi-branch analytics) fire many `fetch()` calls per request. | Audit maximum subrequest count per route; batch/chunk Frappe queries (`frappe.client.get_list` via `POST` as documented in `tasks/lessons.md`) and avoid per-item serial loops inside a single HTTP request. |
| **7** | **Worker Bundle Size Limit (64 MiB Uncompressed)** | **MEDIUM** | `248` API routes + `3` Prisma clients + `exceljs` + `jspdf` + `xlsx` + `docs/Level Test/JSON/` could approach the **64 MiB uncompressed** Worker upload limit. | Remove unused `"canvas"`; ensure client-only 3D/animation libs (`three`, `@react-three/*`, `gsap`, `framer-motion`, `@lottiefiles/*`) never enter server chunks; monitor `npx wrangler deploy --dry-run` size on every milestone. |
| **8** | **Next.js `16.1.6` Adapter Parity (`vinext` vs OpenNext)** | **MEDIUM** | `vinext` is newer and may have edge-case gaps with Next.js `16.1.6` (`src/proxy.ts`, React `19.2.3`, custom Prisma generated paths, or App Router streaming). | Run `npx vinext check` first on the `cloudflare` branch. If any critical route or Prisma client fails under `vinext`, pivot immediately to **`@opennextjs/cloudflare`** (or **Cloudflare Containers** for unsupported routes). |
| **9** | **Public Video / Asset File Size (> 25 MiB Check)** | **LOW** | `public/` is ~29.93 MB total (Workers Static Assets caps **individual files** at 25 MiB). | Verify no single `.webm`/media file in `public/` exceeds 25 MiB; if any file does, serve it from Cloudflare R2. |

### C. Networking, Database, Auth & Third-Party Risks

| # | Risk | Severity | What Could Go Wrong | Mitigation |
|---|---|---|---|---|
| **10** | **Cross-Region Latency (Edge ↔ Frappe Cloud ↔ Postgres)** | **MEDIUM** | Workers normally execute closest to the end user, which can add network hops if a single API route makes 10–20 sequential calls to Frappe Cloud or Postgres in another region. | Enable **Workers Smart Placement** (`placement: { mode: "smart" }`) so SSR/API compute automatically runs near Frappe Cloud and Hyperdrive/Postgres. |
| **11** | **Prisma Multi-Client Bundling & Connection Exhaustion** | **MEDIUM** | Two schemas use custom `output` paths (`src/generated/enquiry-client`, `src/generated/levelup-client`), no `prisma/migrations` folder exists (`db push` workflow), and standard Prisma engines require native binaries that cannot run in `workerd`. | Standardize all 3 Prisma schemas on `@prisma/adapter-pg` + Hyperdrive (`maxUses: 1`, no Rust query engine binary in Worker) and test each client (`db`, `enquiryDb`, `levelupDb`) in `wrangler dev`. |
| **12** | **Gmail SMTP IP Blocks from Cloudflare Network** | **MEDIUM** | `src/lib/utils/email.ts` connects to Gmail SMTP (`smtp.gmail.com`) from fixed VPS IP `76.13.244.60`. Outbound SMTP from shared Cloudflare Workers egress IPs may be throttled or flagged by Gmail. | Prefer an **HTTP transactional email API** (Resend / Brevo / Postmark) with domain DKIM/SPF on `smartuplearning.net`, keeping SMTP (`worker-mailer`) only as fallback. |
| **13** | **Top-Level `process.env` Caching, Server `axios` & HMAC Length Checks** | **MEDIUM** | Multiple files read `process.env` at module load time, `razorpay/webhook/route.ts` iterates `Object.entries(process.env)` dynamically, `aiErpEngine.ts` has hardcoded fallback credentials, 5 auth/admin server routes still import `axios` (`login`, `logout`, `forgot-password`, `assign-instructor-role`, `remove-accounts-permission`), and `razorpay/webhook/route.ts` + `invoiceToken.ts` call `crypto.timingSafeEqual` without guarding equal byte length. | Read secrets dynamically per request; remove hardcoded secret fallbacks in `aiErpEngine.ts`; standardize server-to-Frappe calls on native `fetch()`; add byte-length guards before `timingSafeEqual`. |
| **14** | **Multi-Subdomain Cutover & Rollback Readiness** | **MEDIUM** | `src/proxy.ts` serves `smartuplearning.net` plus `enquiry.`, `levelup.`, `scholar.`, `diagnosis.`, and `predictor.` subdomains. Missing a subdomain route or `NEXT_PUBLIC_APP_URL` setting during cutover breaks WhatsApp PDF links (`generatePdfUrl`) or subdomain portals. *(Verified: largest file in `public/` is `3.15 MB`, safely under Workers' 25 MiB per-file asset limit.)* | Bind all 6 hostnames as Cloudflare Worker Custom Domains at cutover; keep Hostinger VPS (`76.13.244.60`) intact and warm for 7–14 days post-cutover for instant DNS rollback if needed. |

---

## 7. Final Step-by-Step Execution Plan (Awaiting Your Command)

1. **Step 1 — Protect `main` & Create `cloudflare` Branch**
   - Leave `main` untouched (keep or move the 2 untracked scripts `scripts/convert-aashiq-maths.mjs`, `scripts/convert-aiswarya-3subjects.mjs` out of `cloudflare` commits so `main` stays clean).
   - Create and push the `cloudflare` branch from `main`.
   - Verify `.github/workflows/deploy.yml` stays strictly scoped to `main` (Hostinger VPS unaffected).
2. **Step 2 — Cloudflare Runtime Audit & Scaffolding (`cloudflare` Branch Only)**
   - Run `npx vinext check` against Next.js `16.1.6` to verify compatibility across all `248` API routes (choose `vinext` or fallback `@opennextjs/cloudflare`).
   - Add `wrangler.jsonc` (`nodejs_compat`, `observability.enabled`, `observability.traces.enabled`, `placement.mode = "smart"`, R2, KV, 3x Hyperdrive placeholders) and `.github/workflows/deploy-cloudflare.yml` (triggered only on `cloudflare`).
   - Update `.gitignore` for `.wrangler/` / build artifacts.
3. **Step 3 — Refactor VPS/Node-Only Modules (`cloudflare` Branch Only, Zero Frappe Changes)**
   - Remove unused `"canvas"` from `package.json`.
   - Replace Windows PowerShell `.docx` parser (`src/lib/server/levelExamDocParser.ts`) with pure-JS `fflate`/`jszip`.
   - Replace in-memory `Map` (`src/lib/reports/report-token-store.ts`) with Cloudflare R2/KV.
   - Migrate disk JSON stores (`branchTargetStore.ts`, `localLevelExamStore.ts`, `storage.ts`, `frappeLevelExamDoctypeSync.ts`) off `fs` to PostgreSQL/R2 + bundled JSON imports.
   - Adapt `email.ts` (HTTP email API / `worker-mailer`), `razorpay.ts` (native `fetch()` + Web Crypto), server `axios` Frappe routes (native `fetch()`), `timingSafeEqual` guards (`razorpay/webhook`, `invoiceToken.ts`), and dynamic `process.env` reads (`aiErpEngine.ts`, etc.).
   - Switch all 3 Prisma clients (`public-exam/db.ts`, `enquiry/db.ts`, `levelup-exam/db.ts`) to per-request Hyperdrive + `@prisma/adapter-pg` (`maxUses: 1`).
4. **Step 4 — Local & Isolated Pre-Cutover Verification**
   - Run `npx tsc --noEmit`, `npx wrangler deploy --dry-run` (verify `< 64 MiB` upload), and test in `wrangler dev`.
   - Provision isolated non-production PostgreSQL DBs + R2 + KV + Razorpay test keys for pre-cutover testing.
   - Verify UI, `src/proxy.ts` subdomain routing, exports (RAM/CPU), `.docx` parsing, and read-only Frappe dashboards — **without** triggering `generate_keys` on active staff accounts or any Frappe write/sync/payment endpoints.
5. **Step 5 — Production Cutover (Only When You Explicitly Command It)**
   - Dump and restore the 3 VPS PostgreSQL DBs (`STANDALONE`, `ENQUIRY`, `LEVELUP`) + VPS `src/data/` JSON state (`targets.json`, `level-exams/`) into Managed Postgres + R2.
   - Set production Worker Secrets (live Razorpay keys, Frappe keys, email/WhatsApp credentials) and bind `smartuplearning.net` + all 5 subdomains (`enquiry.`, `levelup.`, `scholar.`, `diagnosis.`, `predictor.`).
   - Switch Cloudflare DNS from `76.13.244.60` to the Cloudflare Worker while keeping Hostinger VPS warm on standby for instant rollback.
