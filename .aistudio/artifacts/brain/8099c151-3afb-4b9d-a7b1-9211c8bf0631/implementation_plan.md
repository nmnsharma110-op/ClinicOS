# ClinicOS — Dental Practice Management Platform

ClinicOS is an enterprise-grade dental practice operating system built for Canadian dental practices and multi-location groups. It unifies clinical records, interactive adult/pediatric odontograms, appointment scheduling, treatment plans with cost estimation, billing & invoicing, staff roster & permissions, multi-channel communications, workflow automations, and an 8-agent AI workforce command centre.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural and UX choices have been confirmed and integrated into this implementation plan:

- **Confirmed Decision 1: Multi-Location Architecture**: Pre-configured with a dual-clinic Canadian network — **Downtown Toronto Flagship (Bay St, ON)** and **Pacific Heights Dental (Granville St, Vancouver, BC)**, supporting instantaneous global or location-filtered views.
- **Confirmed Decision 2: Odontogram Charting System**: Dual-standard tooth notation supporting live switching between **FDI World Dental Federation (ISO 3950 Canadian standard)** and **Universal Numbering System (1–32 adult, A–T primary)** with interactive tooth surface charting (Mesial, Distal, Occlusal/Incisal, Buccal, Lingual).
- **Confirmed Decision 3: AI Workforce Simulation**: Interactive Agent Command Centre featuring all 8 specialized agents with human-in-the-loop approval queues, real-time activity execution triggers, tool permissions, and Canadian dental safety guardrails (clinical record immutability).

---

## 1. Overview & Core Concept

- **What It Does**: A complete, high-fidelity practice operating system combining patient CRM, appointment scheduling (Day, Week, Month), interactive dental charting (adult 32 / primary 20 teeth), treatment planning with Canadian fee guide estimates, invoice/payment recording, multi-channel simulated inbox (SMS, WhatsApp, Email, Web Chat), role-based staff management, workflow automation engine, and autonomous AI agents.
- **Target Audience**: Canadian dental surgeons, hygienists, clinic managers, receptionists, billing coordinators, and multi-location dental practice executives.
- **Key Value**: Eliminates fractured software silos by uniting clinical documentation, scheduling, patient communication, and practice intelligence under a unified, high-performance interface.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Executive Dashboard Flow**:
   - Practice leaders assess day-of operations: 6 KPI metrics calculated dynamically from data (Appointments, Checked-in, New Registrations, Cancellations, Monthly CAD Revenue, Outstanding Balances).
   - Interactive appointment timeline, revenue trends by procedure category, urgent administrative tasks, and an AI Operations Briefing generator.

2. **Patient CRM & Clinical Records Flow**:
   - Filterable, searchable patient roster with location, balance, and next appointment indicators.
   - Comprehensive Patient Profile: Personal Info, Medical & Dental History, Clinical Notes (supporting draft & dentist digital sign-off), Interactive Odontogram, Treatment Plans, Invoices, and simulated communications.
   - Odontogram: Visual tooth grid (Maxillary/Mandibular arches) with condition tags (decay, restoration, crown, root canal, missing, implant), surface selection, and procedure assignment.

3. **Multi-View Scheduling Flow**:
   - Day (operatory/chair columns), Week, and Month calendar grids.
   - Live booking modal with patient autocomplete, practitioner selector, operatory room assignment, Canadian procedure codes, duration, and status transitions (Scheduled -> Checked In -> In Progress -> Completed).

4. **Treatment Planning & Canadian Billing Flow**:
   - Multi-phase treatment plans with priority ratings, tooth mapping, patient acceptance status, and automated itemized estimates.
   - Invoicing and payment simulator with CAD currency, Canadian tax handling, receipt generation, and ledger balance tracking.

5. **AI Workforce Command Centre & Automation**:
   - 8 specialized agents (*ClinicOS Orchestrator, AI Receptionist, Scheduling Agent, Patient Relationship Agent, Administrative Agent, Billing Agent, Staff Coordinator, Analytics Agent*).
   - Interactive execution drawer: inspect prompt triggers, verify tool capabilities, simulate execution events, and approve pending human-in-the-loop actions.
   - Automation centre with customizable triggers (appointment reminders, post-op recalls, overdue balance alerts) with simulated execution runs.

### Visual Identity & Theme

- **Aesthetic Direction**: High-contrast, clean enterprise healthcare aesthetic inspired by Linear and Stripe. Dark navy vertical navigation contrasting with crisp white structural canvases and soft neutral backgrounds.
- **Color Palette**:
  - Primary Navy: `#172554` (Sidebar, brand marks, primary headers)
  - Accent Cobalt: `#2563EB` & `#3B82F6` (Primary action triggers, active tabs, focused elements)
  - Background Neutral: `#F8FAFC` (Canvas backdrop)
  - Structural Surfaces: `#FFFFFF` (Card surfaces, data grids)
  - Semantic Status: Success (`#16A34A`), Warning (`#F59E0B`), Danger (`#DC2626`), Neutral Slate (`#64748B`, `#0F172A`)
- **Typography & Hierarchy**:
  - Display & Headings: `Plus Jakarta Sans` for clean, professional authority
  - Body & Form Controls: `Plus Jakarta Sans` / `Inter` fallback for dense scannability
  - Numerical Values, Timestamps & Codes: Tabular figures (`font-mono tabular-nums`)
- **Anti-Slop Discipline**:
  - Clean unboxed metadata with bullet `·` separators; no decorative pill sandwiches or floating badges.
  - Zero fake status tickers or ornamental pulse dots.
  - Strict 60-30-10 color allocation with single-elevation depth and 1px hairline borders (`border-slate-200`).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Client-Side Persistent Store with Structured Domain Services**
  - *Chosen Approach*: Reactive local state engine with `localStorage` persistence, initial seeded Canadian dental dataset, and modular service abstractions (`patientService`, `appointmentService`, `clinicalService`, `billingService`, `agentService`).
  - *Why*: Provides instant sub-millisecond page transitions, zero external network fragility, and strict isolation while mirroring a real REST/GraphQL API layer for future cloud migration.
  - *Alternatives Considered*: In-memory only state (loses data on refresh) or external mock APIs (adds network latency and dependency risks).

- **Decision 2: Interactive SVG/Canvas Odontogram Component**
  - *Chosen Approach*: Vector-based anatomical dental arch layout rendering all 32 permanent teeth and 20 primary teeth with quadrant splits and anatomical tooth surfaces (buccal, lingual, occlusal, mesial, distal).
  - *Why*: Essential for genuine dental clinic software; allows dentists and hygienists to click specific teeth or surfaces to log pathologies or planned restorations.
  - *Alternatives Considered*: Static tooth lists or text-only inputs, which feel generic and non-clinical.

- **Decision 3: Healthcare Safety & Non-Diagnostic AI Guardrails**
  - *Chosen Approach*: Explicit UI and state-level separation where AI agents only handle administrative logistics, scheduling proposals, patient communication drafting, and billing triage. Clinical diagnostic sign-off is strictly restricted to licensed dental professionals with digital signing timestamps.
  - *Why*: Adheres to strict professional dental standards and healthcare regulatory safety.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ClinicOS Web Application                        │
├────────────────────────────────────────────────────────────────────────┤
│ Top Bar: Clinic Switcher (Toronto/Vancouver) │ Patient Search │ Alerts │
├─────────────────┬──────────────────────────────────────────────────────┤
│ Persistent Nav  │ Main Content Viewport (12 Dedicated Functional Pages) │
│ • Dashboard     │ ┌──────────────────────────────────────────────────┐ │
│ • Patients      │ │  Dashboard / Patient CRM / Calendar / Odontogram │ │
│ • Appointments  │ │  Treatment Plans / Unified Inbox / Billing       │ │
│ • Clinical Recs │ │  Staff Roster / AI Workforce / Automations       │ │
│ • Treatment     │ │  Practice Analytics / Organisation Settings      │ │
│ • Communications│ └──────────────────────────────────────────────────┘ │
│ • Billing       │                                                      │
│ • Staff         ├──────────────────────────────────────────────────────┤
│ • AI Workforce  │ Modal Layer: New Patient, Book Appt, Odontogram Note,│
│ • Automation    │ Treatment Estimate, Agent Simulation Drawer, Invoice │
│ • Analytics     │                                                      │
│ • Settings      │                                                      │
├─────────────────┴──────────────────────────────────────────────────────┤
│ Data Layer: Reactive Clinic Store (localStorage + Seed Demo Generator)  │
│ [Organisations, Locations, Patients, Appointments, Charts, Invoices]   │
└────────────────────────────────────────────────────────────────────────┘
```

### Core Entities & Domain Model

- **Organisation & ClinicLocation**: Multi-tenant structure with Canadian addresses, timezones, operatories, and active tax rules.
- **Patient**: Full demographic, emergency contact, Canadian health card / insurance fields, medical flags, allergies, and communication consent.
- **Appointment**: Patient ID, Practitioner ID, Operatory/Room, Service code, CAD fee, Start/End times, Status progression.
- **DentalChart & Odontogram**: Tooth number (FDI 11–48 / Universal 1–32), surface maps, restoration states, mobility, furcation, periodontal pocket depths.
- **ClinicalRecord**: Exam date, attending dentist, Chief Complaint, Subjective/Objective notes, Signed status, immutable audit timestamp.
- **TreatmentPlan**: Multi-phase procedures, tooth references, fee estimates, insurance coverage calculations, patient signature/acceptance state.
- **Invoice & Payment**: Itemized line items, subtotal, GST/HST, payment transactions, and remaining balance.
- **AI Workforce Agent**: Role profile, allowed actions, autonomy level, pending approvals queue, activity logs.

---

## 5. Implementation Sequence

1. **Initial Shell & Data Infrastructure**:
   - Seed data generator with realistic Canadian clinic records (Toronto Bay St & Vancouver Pacific Heights).
   - Persistent store with reactive CRUD hooks and event dispatching.
   - App layout: Dark navy sidebar, top bar with location switcher, breadcrumbs, search, and notification center.
2. **Dashboard & Metric Engine**:
   - Dynamic KPI computation, appointment stream, revenue distribution, and AI Operations Brief.
3. **Patient Management & Profile Subsystems**:
   - Patient directory with real-time search, filters, pagination, and registration modal.
   - Comprehensive 11-tab Patient Profile with clinical history, documents, and ledger.
4. **Interactive Dental Odontogram & Clinical Records**:
   - Interactive 32/20-tooth odontogram with FDI / Universal toggle, surface-level condition selection, and note sign-off workflows.
5. **Multi-View Appointment Calendar**:
   - Day (operatory columns), Week, and Month views with drag/status update and booking modal.
6. **Treatment Plans, Billing & Invoices**:
   - Treatment plan builder with CAD cost estimates, phases, and acceptance logging.
   - Invoices, payments, and printable receipt preview.
7. **Simulated Communications & AI Workforce Command Centre**:
   - Multi-channel inbox (SMS, WhatsApp, Email, Web Chat) with staff assignments and human takeover.
   - 8 AI Agents dashboard with interactive simulation triggers and approval queue.
8. **Workflows, Analytics & Settings**:
   - Visual automation triggers and execution simulator.
   - Practice analytics with date filtering and Canadian clinic benchmarking.
   - Multi-location settings, fee catalogue, staff access controls, and audit logs.
