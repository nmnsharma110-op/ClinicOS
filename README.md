# ClinicOS

**AI workforce for dental clinics.**

ClinicOS connects to the dental practice management software a clinic already uses and provides specialised AI agents that perform authorised administrative work.

ClinicOS is not a replacement dental practice management system. The connected PMS remains the source of truth for patient, appointment, clinical and billing records.

## Product direction

- Voice and chat interaction.
- Shared agent runtime and tool execution.
- Open Dental as the first planned PMS integration.
- Patient Recall Agent as the first agent.
- Human approval before external actions.
- Auditable, recoverable background execution.
- Additional agents and PMS connectors added only after the first workflow is validated.

## Current foundation

The active application shell is an AI workforce command centre with:

- Overview
- Assistant
- AI agents
- Tasks and approvals
- Automations
- Integrations
- Performance
- Workspace settings

The current UI is a foundation, not a live agent runtime. The Open Dental connector, voice interaction, messaging execution and production approval engine are not yet implemented. No live patient data is processed by this UI foundation.

Legacy dental-management source files are retained temporarily for rollback and selective reuse. They are not part of the active product navigation.

## Technology

- React + TypeScript
- Express / Node.js
- Supabase Auth and PostgreSQL
- Gemini initially, behind a provider-independent model gateway
- Open Dental REST API as the first connector target

## Development

Prerequisites: Node.js and Bun (or the package manager used by the repository lockfile).

```bash
bun install
bun run dev
bun run lint
bun run build
```

## Safety principles

- The connected PMS remains the system of record.
- Credentials stay server-side and are never sent to the model.
- The model cannot access the database directly.
- All tools enforce clinic and user permissions.
- External actions require explicit staff approval in the initial release.
- Use synthetic test records until security, privacy, vendor and clinic approvals are complete.
- No claim of Canadian healthcare privacy compliance is made without qualified review.

## First milestone

Connect an authorised Open Dental test environment, retrieve the minimum recall data required, identify candidates using deterministic rules, generate staff-reviewed drafts, and verify all actions through an audit trail.
