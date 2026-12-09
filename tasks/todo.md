# Task: Setup Google Tag Manager (`GTM-PPCRHD8L`) on Enquiry Landing Page

## Status: COMPLETED & VERIFIED

## Scope
- Replaced `MetaPixelProvider` and `MetaLeadEvent` in `/enquiry` with Google Tag Manager (`GTM-PPCRHD8L`) so Meta Pixel, GA4, and other tags are managed centrally inside GTM (Option B).
- Preserved `MetaPixelProvider` and `MetaLeadEvent` for `/levelup`.
- Excluded `/enquiry/admin` (and `/admin` on `enquiry.*` subdomain) from GTM script injection and `dataLayer` events.

## Checklist
- [x] 1. Created `src/lib/analytics/gtm.ts` (`GTM_ID`, `dataLayer` helper, non-PII deduplicated `trackGtmEnquiryLead`, admin route exclusion).
- [x] 2. Created `src/components/analytics/GtmProvider.tsx` and `src/components/analytics/GtmLeadEvent.tsx`.
- [x] 3. Updated `src/app/enquiry/layout.tsx` to replace `<MetaPixelProvider />` with `<GtmProvider />`.
- [x] 4. Updated `src/components/enquiry/ThankYouView.tsx`, `types.ts`, `receipt.ts`, `HeroRegistrationSection.tsx`, `EnquiryHeader.tsx`, `PlansSection.tsx`, and `FaqSection.tsx` for `GtmLeadEvent` and non-PII funnel events.
- [x] 5. Added `NEXT_PUBLIC_GTM_ID=GTM-PPCRHD8L` to `.env.local` and verified `tsc --noEmit` (`0`), `eslint` (`0`), and `next build` (`0`, 396 pages).

---

# Task: Fix Branch Transfer Execution Failure & Recover `STU-SU THP-26-009` (`SBT-00025`)

## Status: COMPLETED & VERIFIED

## Checklist
- [x] 1. Fix `src/app/api/transfer/execute/route.ts`: exclude Crash Course / One-to-One / Subject-wise / disabled / batchless Student Groups in Step 7, add `Student Batch Name` fallback, fix `Course Enrollment.custom_batch_name` patching (`assignedBatchCode`), and clear `new_program_enrollment`/`new_sales_order` links on prior transfers in Pre-step to prevent `LinkExistsError`.
- [x] 2. Fix `src/app/api/transfer/request/route.ts`: compute `amount_already_paid` across all branches for the student's customer within the target `Academic Year` (handling multi-hop and return transfers).
- [x] 3. Fix `src/app/api/transfer/respond/route.ts`: preserve detailed `transfer_log` written by `/api/transfer/execute` when execution fails.
- [x] 4. Run `npx tsc --noEmit` and `npx next build` to verify TypeScript and production build.
- [x] 5. Update `SBT-00025` (`amount_already_paid = 23700`, `adjusted_amount = 0`) and re-execute transfer for `STU-SU THP-26-009`.
- [x] 6. Verify `STU-SU THP-26-009` final Frappe state (Student, SBT-00025, Program Enrollment, Course Enrollments, Student Group, Sales Orders/Invoices, Payment Entries).

## Review
- `npx tsc --noEmit`: passed with exit code 0.
- `npx next build`: passed with exit code 0 (397/397 static pages + dynamic API routes).
- `SBT-00025` executed via `POST /api/transfer/execute` (HTTP 200): cleared `SBT-00023.new_program_enrollment`, deleted `PEN-10th--009` & `PEN-10th-Palluruthy 26-27-009`, created & submitted `PEN-10th-Thopumpadi 26-27-009` (`student_batch_name: "Thopumpadi 26-27"`) with 11 Course Enrollments, added `STU-SU THP-26-009` to `Thopumpadi-10th State-A`, skipped duplicate SO/SI (`adjusted_amount: 0`), and marked `SBT-00025` `Completed`.

---

# Task: Categorize Branch Manager Student Attendance Groups (Regular → One to One → Crash Course)

## Status: COMPLETED & VERIFIED

## Checklist
- [x] 1. Update `src/app/dashboard/branch-manager/attendance/students/page.tsx` to classify groups into disjoint buckets (`Regular`, `Subject-Wise`, `One to One`, `Crash Course`) using `isCrashCourseStudentGroup` and `isOneToOneStudentGroup`.
- [x] 2. Render dashboard sections in exact order: Regular Student Groups first, (Subject-Wise if any), One to One second, Crash Course last.
- [x] 3. Extract shared `AttendanceGroupCard` and `CollapsibleGroupSection` helpers to remove card/section duplication.
- [x] 4. Verify with `npx tsc --noEmit` and `npx next build`.

## Review
- `npx tsc --noEmit`: exited `0`.
- `npx eslint src/app/dashboard/branch-manager/attendance/students/page.tsx`: exited `0` (0 warnings/errors).
- `npx next build`: exited `0` (397/397 static pages + dynamic routes compiled).
