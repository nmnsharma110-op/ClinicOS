# ClinicOS AI Agent Platform: Product and Engineering Plan

## Strategic direction

Position ClinicOS as an AI operations layer for dental clinics that already use a practice management system (PMS), rather than initially asking clinics to replace their PMS.

The first integration target is Open Dental. Do not promise support for other PMS vendors until API access, commercial terms, and technical constraints have been verified.

## First product: Recall Agent

### Outcome
Help a clinic identify patients due for recall, prepare compliant outreach, obtain staff approval, record communication outcomes, and measure appointments recovered.

### Initial workflow
1. Clinic administrator connects an Open Dental instance using a clinic-controlled API account.
2. Connector performs a read-only connection test and records the connected PMS/version and granted scopes.
3. Clinic configures recall eligibility rules, exclusions, quiet hours, communication channel, and approval requirements.
4. Scheduled sync imports only the minimum patient/recall/appointment fields needed.
5. Deterministic rules identify candidate patients. AI may draft message text but must not determine clinical eligibility.
6. Staff reviews and approves each outreach batch or message.
7. A separately configured communications provider sends the approved message.
8. Delivery, replies, opt-outs, booking outcomes, errors, and audit events are recorded.
9. Staff can pause the agent and inspect its activity at any time.

## Non-goals for the first release
- Replacing the clinic's PMS.
- Autonomous clinical decisions or diagnosis.
- Autonomous clinical record edits.
- Unreviewed outbound patient messaging.
- Insurance claim submission.
- Browser automation or screen scraping as a substitute for supported APIs.
- Supporting multiple PMS vendors before the first connector is reliable.

## Architecture

### 1. PMS connector layer
A provider-neutral interface with an Open Dental implementation first. Connector credentials must be encrypted server-side, never exposed to the browser, and scoped to the minimum permissions required. All requests need timeouts, rate limiting, retries with backoff, idempotency, and structured error handling.

### 2. Normalized operational data
Store the minimum data needed for the recall workflow. Keep source-system identifiers and tenant/location ownership. Track sync cursors and timestamps. Do not copy entire clinical charts or radiographs.

### 3. Workflow engine
Use deterministic, testable rules for eligibility, exclusions, deduplication, consent checks, quiet hours, frequency caps, and approval gates. AI is an assistive drafting/classification component, not the authority for actions.

### 4. Approval and execution
An approval must bind to an immutable action payload, target patient, channel, and expiry. Any change to the payload invalidates approval. Execution must re-check consent, opt-out, clinic rules, and current patient state. Record actor, approver, timestamps, provider response, and idempotency key.

### 5. Communications
Start with one provider/channel only after clinic discovery. Respect Canadian anti-spam requirements, consent records, opt-outs, and applicable provincial privacy laws. Never assume a phone number implies SMS consent.

### 6. Observability and controls
Per-clinic agent pause switch, per-workflow kill switch, usage limits, run history, failure queue, audit trail, and manual retry. Alert on repeated failures and stale synchronization.

## Implementation phases

### Phase 0: Discovery and technical verification
- Inspect current AI Workforce, Supabase schema/RLS, server routes, auth, and communications.
- Confirm Open Dental API availability, authentication model, endpoint coverage, commercial terms, and test environment.
- Interview clinics using Open Dental to validate recall workflow and willingness to pilot.
- Do not use production patient data for development.

### Phase 1: Safe connector foundation
- Server-side connector credential storage.
- Open Dental read-only connection test.
- Tenant isolation and authorization tests.
- Connector health/status UI.
- Mock connector and contract tests.
- No patient messaging and no writes.

### Phase 2: Recall candidate engine
- Import minimum necessary synthetic/test patient and recall data.
- Deterministic eligibility and exclusion rules.
- Candidate list with source record links and reason codes.
- Sync deduplication, stale-data handling, and audit events.

### Phase 3: Human-approved outreach
- Message templates and AI drafting.
- Consent and opt-out enforcement.
- Staff approval bound to immutable message payload.
- Communications provider integration.
- Delivery/reply logging and booking outcome measurement.

### Phase 4: Pilot
- Two or three clinics, initially in supervised mode.
- Measure eligible patients found, approved messages, delivery, replies, bookings, staff time saved, false positives, and cost per clinic.
- Do not expand until safety and reliability thresholds are met.

### Phase 5: Expand
Only after evidence from the first connector and pilots: cancellation recovery, front-desk assistant, then additional PMS connectors based on customer demand and vendor access.

## Current codebase reality

The existing AI Workforce has agent profiles, status/configuration persistence, proposal generation, and review persistence. Proposal approval currently records a decision; it does not execute the proposed steps. Simulation UI is not real execution.

Treat these as foundations only. Do not present the current AI Workforce as production-ready autonomous agents.

## Release gates

- No production database mutation during development/testing.
- Synthetic staging data only until clinic-approved pilot agreements and safeguards exist.
- RLS and cross-tenant isolation tests pass.
- Credentials are server-side and encrypted.
- Approval payload immutability and idempotency tests pass.
- Consent, opt-out, quiet hours, frequency caps and audit logging are verified.
- Failure handling and kill switches are tested.
- Privacy/security and Canadian legal review completed before handling real patient data.
- No claims of PIPEDA/PHIPA compliance without qualified review.

## Decision rule

Build one reliable Open Dental Recall Agent and validate willingness to pay before building additional agents or connectors. If supported API access is commercially or technically blocked, reassess the target workflow and vendor rather than resorting to fragile screen scraping.
