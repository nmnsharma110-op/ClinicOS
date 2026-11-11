# ClinicOS AI Workforce Foundation

## Product boundary

ClinicOS is an AI workforce platform. It is not a replacement practice management system (PMS).

The clinic's connected PMS remains the source of truth. ClinicOS stores only the operational state required to run agents: connections, task state, approvals, action receipts, agent configuration, and audit events. Patient information should be fetched on demand or synchronised minimally.

## Locked product decisions

- Interaction: voice and chat.
- Initial autonomy: approval required before external actions.
- First PMS integration: Open Dental.
- First agent: Patient Recall Agent.
- Initial market: Canadian dental clinics.

## Runtime architecture

1. Interaction gateway: text, voice transcription, scheduled and external triggers.
2. Orchestrator: intent routing, agent configuration, task planning and execution loop.
3. Model gateway: Gemini initially, with a provider-neutral interface.
4. Tool registry: typed schemas, permissions, handlers, timeouts and structured results.
5. Policy engine: tenant access, role checks, consent, action limits and approval gates.
6. Connector adapters: provider-specific authentication and API translation.
7. Durable execution: task queue, retries, idempotency, checkpoints and recovery.
8. Persistence: agent configuration, tasks, approvals, action receipts, usage and audit events.
9. Observability: run status, tool latency, failures, cost and connector health.

## Core execution rule

The model proposes a tool call. The backend validates the schema, user, organisation, clinic, connection, permission and policy before executing it. The model never receives unrestricted SQL access, API credentials or a service-role key.

## Approval model

An approval is bound to an immutable action payload, target reference, channel or destination, approver, clinic, timestamp and expiry. Any change to the payload invalidates the approval. Immediately before execution, the backend rechecks current consent, opt-out status, patient state and clinic policy.

## Initial agent: Patient Recall

1. Read recall and patient data from Open Dental.
2. Apply deterministic clinic-approved eligibility rules.
3. Check consent, opt-outs, future appointments and frequency caps.
4. Generate message drafts with the model.
5. Present exact drafts for staff review.
6. Execute only approved messages through a separately configured provider.
7. Record provider response and delivery state.
8. Process replies and propose follow-up actions.
9. Require approval for bookings in the initial release.
10. Verify PMS changes and record audit receipts.

Clinical recall intervals are configured by the clinic and are not determined by the model.

## Open Dental connector boundary

Implement a provider-neutral interface with an Open Dental adapter. Validate developer access, customer API credentials, deployment mode, eConnector requirements, endpoint coverage, permissions and rate limits before implementation claims are made.

The initial connector should be read-only. Write capabilities are enabled separately only after approval controls and integration tests are complete.

## Security requirements

- Server-side encrypted credential storage.
- No secrets in browser storage, logs or model context.
- Tenant isolation and row-level security.
- Least-privilege PMS credentials.
- Role-based authorisation.
- Verified webhooks where supported.
- Data minimisation and retention controls.
- Immutable audit events for external actions.
- Kill switch per agent and per workflow.
- Synthetic staging data only until appropriate agreements and safeguards exist.
- Canadian privacy/legal review before processing real patient data.

## Current implementation status

The AI workforce UI shell is the first foundation increment. It does not yet implement a production agent runtime, live Open Dental connector, voice provider, messaging provider or external action execution. UI placeholders must not be presented as functioning integrations or completed work.

Legacy dental PMS pages and services remain in source temporarily for safe rollback and possible selective reuse. They are excluded from the active application shell.
