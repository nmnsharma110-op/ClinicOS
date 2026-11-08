# ClinicOS Design System Specification

## Overview and Product Identity
ClinicOS is an independent dental practice operating system engineered for dental practices and multi-location clinic networks in Canada. It unifies clinical charting, patient relationship management, operatory scheduling, treatment planning, CDAnet EDI claims, provincial billing, and human-supervised operational agents.

This document defines the formal design system, UI specifications, interaction patterns, and accessibility standards for ClinicOS. It applies the principles of craftsmanship, purpose-driven hierarchy, and anti-slop discipline outlined in ANTISLOP.md.

---

## antislop Configuration and Dials
- Active Mode: During (Session Override)
- ENERGY Dial: 2 (Focused clinical clarity. Serious healthcare tool, calm surfaces, zero decorative noise).
- RHYTHM Dial: 2 (Consistent operational cadence. Predictable card layouts, structured data tables, clear visual hierarchy).
- MOTION Dial: 1 (Functional feedback only. 150ms to 200ms ease-out transitions on modals, dropdowns, and toasts. Respects prefers-reduced-motion).
- Copywriting Rule R-02 Compliance: Zero em dashes in all product copy, notifications, and labels. Colons, parentheses, and commas are used instead.

---

## 1. Typography and Font Hierarchy

### Font Families
- Primary Interface Font: `Plus Jakarta Sans`, sans-serif. Used for headings, navigation, form labels, dialogs, and body text. Chosen for high legibility at dense healthcare scale (11px to 14px) and crisp neutral letterforms.
- Monospace Data Font: `JetBrains Mono`, monospace. Used for Canadian Dental Association (CDA) procedure codes, FDI and Universal tooth numbers, provincial billing amounts, timestamps, claim transaction IDs, and cryptographic audit hashes.

### Type Scale
| Level | Font Size | Line Height | Weight | Tailwind Class | Tracking | Primary Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| H1 (Page Title) | 20px (1.25rem) | 28px (1.75rem) | Bold (700) | `text-xl font-bold` | `-0.02em` | Main view titles (Dashboard, Patients, Billing) |
| H2 (Section Title) | 15px (0.9375rem) | 22px (1.375rem) | Bold (700) | `text-sm font-bold` | `-0.01em` | Card group titles, table headers, tab headers |
| H3 (Subsection Title) | 13px (0.8125rem) | 18px (1.125rem) | Semibold (600) | `text-xs font-semibold` | `normal` | Sub-card labels, modal section heads, operatory names |
| Body Text | 12px (0.75rem) | 18px (1.125rem) | Regular (400) | `text-xs font-normal` | `normal` | Table rows, patient notes, descriptive copy |
| Body Medium | 12px (0.75rem) | 18px (1.125rem) | Medium (500) | `text-xs font-medium` | `normal` | Patient names, interactive table cells, tab labels |
| Microcopy / Meta | 11px (0.6875rem) | 16px (1rem) | Regular (400) | `text-[11px] text-slate-500` | `normal` | Timestamps, secondary patient identifiers, phone numbers |
| Badge Label | 10.5px (0.656rem) | 14px (0.875rem) | Semibold (600) | `text-[10px] font-semibold` | `+0.02em` | Status badges, category tags, insurance statuses |
| Monospace Data | 11px / 12px | 16px (1rem) | Medium (500) | `font-mono text-xs` | `normal` | Tooth numbers (11 to 48), fees ($185.00), EDI codes |

### Typography Rules
1. Never use all-caps for full sentences or headings. All-caps is reserved strictly for short acronyms (CDA, EDI, OHIP, MSP, FDI, CRA) and tiny table column labels (CODE, FEE, TAX).
2. Numerical amounts, phone numbers, and procedure codes must always be rendered in `font-mono` to prevent jitter during value changes and ensure tabular alignment.
3. Contrast ratios must meet or exceed 4.5:1 for normal text and 3:1 for large headings (WCAG AA).

---

## 2. Primary, Secondary, and Semantic Colours

ClinicOS uses a disciplined palette with 2 primary base tones, 1 active brand accent, and 5 clinical semantic colors.

### Base and Neutral Palette
- Sidebar and Shell Navy: `#020617` (Slate 950) with border `#1E293B` (Slate 800). Provides a dark, stable frame for prolonged clinical shifts.
- Main Workspace Background: `#F8FAFC` (Slate 50). Low-glare, calm backdrop that prevents eye strain during operatory use.
- Card Surface: `#FFFFFF` (Pure White). Clean surface with single-pixel border `#E2E8F0` (Slate 200).
- Secondary Card Fill: `#F1F5F9` (Slate 100). Subtle fill for table heads, nested panels, and disabled states.
- Primary Text: `#0F172A` (Slate 900). High contrast readability on white and slate-50 backgrounds.
- Secondary Text: `#64748B` (Slate 500). Used for labels, descriptions, and supporting clinical metadata.
- Tertiary Text / Dividers: `#94A3B8` (Slate 400). Used for placeholders, inactive icons, and subtle dividers.

### Primary Brand Accent
- Primary Blue: `#2563EB` (Blue 600). Used for primary buttons, active tabs, selected table rows, and key focal points.
- Blue Hover: `#1D4ED8` (Blue 700). Used for hover and active button states.
- Blue Subtle Surface: `#EFF6FF` (Blue 50). Used for active nav items, light highlights, and selected records.
- Blue Border: `#BFDBFE` (Blue 200). Used for active input borders and selected card outlines.

### Clinical and Semantic Indicators
- Healthy / Completed / Verified:
  - Text & Icon: `#16A34A` (Emerald 600)
  - Surface: `#ECFDF5` (Emerald 50)
  - Border: `#A7F3D0` (Emerald 200)
  - Usage: Intact tooth surface, confirmed appointment, paid invoice, approved agent action.
- Decay / Urgent Pathological / Overdue:
  - Text & Icon: `#DC2626` (Red 600)
  - Surface: `#FEF2F2` (Red 50)
  - Border: `#FECACA` (Red 200)
  - Usage: Carious lesion, severe medical allergy, overdue invoice, rejected claim.
- In-Progress / Treatment Planned / Pending Human Review:
  - Text & Icon: `#D97706` (Amber 600)
  - Surface: `#FFFBEB` (Amber 50)
  - Border: `#FDE68A` (Amber 200)
  - Usage: Planned restoration, pending AI approval, partial payment, scheduled hygiene recall.
- Restorative / Existing Filling / Amalgam / Composite:
  - Text & Icon: `#2563EB` (Blue 600)
  - Surface: `#EFF6FF` (Blue 50)
  - Border: `#BFDBFE` (Blue 200)
  - Usage: Existing restoration on odontogram, in-chair patient state.
- Missing / Extracted / Inactive:
  - Text & Icon: `#64748B` (Slate 500)
  - Surface: `#F8FAFC` (Slate 50)
  - Border: `#CBD5E1` (Slate 300)
  - Usage: Extracted tooth, cancelled booking, archived patient profile.
- Crown / Endodontic / Implant:
  - Text & Icon: `#7C3AED` (Purple 600)
  - Surface: `#FAF5FF` (Purple 50)
  - Border: `#DDD6FE` (Purple 200)
  - Usage: Crown restoration, root canal treatment, dental implant post.

---

## 3. Spacing and Layout System

### The 4px Base Grid
All paddings, margins, gaps, and dimensions adhere to multiples of 4px:
- `p-1` / `4px`: Micro gaps between icons and labels, badge internal paddings.
- `p-2` / `8px`: Compact button padding, small form control gaps.
- `p-3` / `12px`: Standard card inner padding on tablet, list item padding.
- `p-4` / `16px`: Standard card inner padding on desktop, modal header padding.
- `p-5` / `20px`: Page header padding, major section spacing.
- `p-6` / `24px`: Outer workspace padding on desktop screens.

### Elevation and Card Containers
- Border Rule: Every card, panel, and modal has an explicit `1px solid #E2E8F0` border.
- Shadow Rule: ClinicOS avoids puffy floating shadows (ANTISLOP R-12). It uses `shadow-xs` (`0 1px 2px 0 rgb(0 0 0 / 0.05)`) for resting cards and `shadow-sm` for active modals.
- Corner Radii:
  - Major Cards and Containers: `rounded-xl` (12px radius).
  - Inputs, Buttons, Table Rows, and Dropdowns: `rounded-lg` (8px radius).
  - Micro-tags and Badges: `rounded` (4px radius) or `rounded-md` (6px radius).
  - Pill shapes (`rounded-full`) are reserved strictly for circular icon containers and status dots. Buttons and cards must never be pill-shaped (ANTISLOP R-11).

---

## 4. Sidebar and Navigation

### Structure and Dimensions
- Width: Fixed 256px (`w-64`) on desktop viewports.
- Height: `100vh` full screen, sticky positioning.
- Background: `#020617` (Slate 950) with right border `#1E293B` (Slate 800).
- Scroll: Independent vertical scroll for navigation lists with custom slim scrollbars.

### Header and Branch Selector
- ClinicOS Brand Wordmark: Clean tooth-inspired SVG glyph with white text `ClinicOS` and blue accent dot.
- Multi-location Switcher: Dropdown allowing one-click switching between Canadian practice locations:
  - Toronto Bay St Dental Centre (Ontario ODA fee guide, HST 13%)
  - Vancouver Pacific Heights Dental (BC BCDA fee guide, GST 5%)
- Active Branch Pill: Indicates current location with quick provincial tax tag.

### Navigation Hierarchy
Items are grouped logically into clinical operations, practice administration, and intelligent automation:
1. Operations:
   - Dashboard (`LayoutDashboard`): Practice pulse, chair load, daily revenue.
   - Patients (`Users`): Patient roster, medical history, insurance profiles.
   - Appointments (`CalendarDays`): Operatory scheduling, multi-chair calendar.
   - Clinical Records (`FileHeart`): Odontogram, clinical charting, progress notes.
   - Treatment Plans (`FileSpreadsheet`): Phased care plans, acceptance tracking.
2. Communications & Financials:
   - Communications (`MessageSquare`): Patient two-way SMS, email recall reminders (badge: unread count).
   - Billing & Ledger (`Receipt`): CDAnet EDI 4.1 claims, patient co-pay, invoices.
   - Staff Management (`UserCheck`): Dentist and hygienist shifts, licensing credentials.
3. Automation & Intelligence:
   - AI Workforce (`Bot`): Operational agents, pending human approval queue (badge: pending count).
   - Automation (`Cpu`): Workflow engine, automated appointment reminders, post-op outreach.
   - Analytics (`BarChart3`): Practice production, collection ratios, hygiene recall rate.
   - Settings (`Settings`): Clinic configuration, CDA fee guides, Supabase connection status.

### Active and Hover States
- Normal State: `text-slate-400 hover:text-slate-100 hover:bg-slate-900/60 transition-colors`
- Active State: `bg-blue-600 text-white font-semibold shadow-xs`
- Badge Count: Displayed as a small high-contrast tag (`bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded-full text-[10px]`).

---

## 5. Dashboard and Data Visualization

### Design Philosophy
The dashboard is an operational cockpit for the clinical team, not a decorative marketing page. It prioritizes actionable information: today's patient arrivals, operatory chair occupancy, outstanding pre-determinations, and urgent clinical follow-ups.

### Key Metric Displays (KPIs)
- Presentation: High-density cards featuring clean numeric hierarchy.
- Layout: Metric value in 24px `font-bold text-slate-900`, contextual subtitle in 11px `text-slate-500`, and clinical delta in 10.5px green/amber text.
- No gratuitous gradients or abstract glowing cards (ANTISLOP R-01, R-13).

### Real-time Operatory Monitor
- Visual representation of each physical dental chair:
  - Operatory 1 (Dr. Robert Chen, Restorative)
  - Operatory 2 (Dr. Sarah Tremblay, Surgery & Endodontics)
  - Operatory 3 (Elena Rostova, RDH, Preventive Hygiene)
- Chair states: Ready for Patient (green), In Chair (blue), Turnover / Sanitation (amber), Booked (slate).

---

## 6. Patient Management and Clinical Records

### Patient Directory Grid
- Fast search filter by name, date of birth, OHIP/MSP number, or phone.
- Tabular display with sticky headers and distinct columns:
  - Patient Name and Chart Number (e.g. `PT-10492`)
  - Age / Gender
  - Contact Information
  - Primary Dental Insurance Carrier (e.g., Sun Life, Manulife, Canada Life)
  - Medical Alert Indicators (Penicillin allergy, Latex, Anticoagulant, Hypertension)
  - Last Visit Date and Next Scheduled Hygiene
  - Action trigger opening full patient chart

### Medical Alert Banner
- Prominent high-contrast red or amber badge group at the top of every patient profile:
  - `PENICILLIN ALLERGY` (Red 600 badge with alert icon)
  - `ANTICOAGULANT THERAPY` (Amber 600 badge)
- Medical alerts are persistent across all tabs (Chart, Treatment, Invoices, Notes).

### Interactive Dental Chart (Odontogram)
- Tooth Numbering Standard Toggle:
  - FDI Two-Digit World Notation (Canadian standard, e.g. `11` to `48` adult, `51` to `85` primary).
  - Universal Numbering System (US standard, e.g. `1` to `32` adult, `A` to `T` primary).
- Quadrant Layout:
  - Upper Right (Q1), Upper Left (Q2)
  - Lower Left (Q3), Lower Right (Q4)
- Anatomical Surface Breakdown:
  - Each tooth renders five distinct geometric interactive zones: Occlusal/Incisal (centre), Mesial, Distal, Buccal/Facial, Lingual/Palatal.
  - Interactive click on any zone allows charting specific restorations or caries.
- Visual Condition Key:
  - Sound / Virgin Tooth: White fill, slate-300 stroke.
  - Active Caries (Decay): Red fill (`#DC2626`) on affected surfaces.
  - Existing Composite / Amalgam: Solid blue fill (`#2563EB`).
  - Existing Crown / Inlay: Purple cross-hatch or solid purple boundary (`#7C3AED`).
  - Missing / Extracted: Solid diagonal grey line across the entire tooth geometry.
  - Implant Fixture: Titanium screw icon rendered below the root apex.
- Clinical Inspection Drawer:
  - Selecting any tooth displays its historical treatments, date completed, treating provider, and planned procedures.

---

## 7. Appointment Scheduling

### Multi-Chair Operatory Calendar
- Time Scale: 15-minute increments from 07:30 to 18:00.
- Operatory Column Splitting: Columns correspond to physical operatories and assigned clinical staff.
- Appointment Block Anatomy:
  - Patient Name (12px bold)
  - Procedure Description and CDA code (11px text)
  - Duration (e.g., 45 min)
  - Status Indicator (Confirmed, Arrived, In Chair, Completed, No Show)
  - Medical Alert tag icon if allergy present

### Booking and Rescheduling Flow
- Quick Modal Trigger (`Book Appointment`):
  - Patient selector with autocomplete.
  - Provider and Operatory assignment.
  - CDA Procedure Preset selector (Examination, Bitewing X-Rays, 3-Unit Scaling, Composite Filling).
  - Automated SMS confirmation dispatch toggle.

---

## 8. Billing, Payments, and Canadian Claims (CDAnet EDI)

### Canadian Dental Claims Workflow
ClinicOS is tailored for the Canadian healthcare and dental claims ecosystem:
- Electronic Data Interchange (CDAnet EDI Version 4.1):
  - One-click claim transmission to Canadian insurance carriers (Sun Life, Manulife, Great-West Life/Canada Life, Green Shield Canada, Pacific Blue Cross).
  - Direct adjudication responses: Explanation of Benefits (EOB) captured in real time.
- Fee Guide Compatibility:
  - Built-in suggested fee guides for the Ontario Dental Association (ODA) and British Columbia Dental Association (BCDA).
  - Code reference, tooth number requirement, surface count validation.
- Provincial Sales Tax Compliance:
  - Ontario: HST (13%) applied to non-exempt cosmetic procedures; zero-rated on basic preventive care.
  - British Columbia: GST (5%) applied where applicable.
  - CRA Business Number and Provider Billing Numbers displayed on all official receipts.

### Ledger and Invoice Details
- Split-Billing Display:
  - Total Fee (e.g. $285.00)
  - Primary Insurer Coverage (e.g. 80% paid by Sun Life: $228.00)
  - Patient Co-Pay Balance (e.g. $57.00)
- Payment Methods: Credit/Debit terminal integration, e-Transfer, cash, pre-authorized monthly payment plan.
- Invoice Status Badges:
  - `PAID` (Green)
  - `SUBMITTED TO CDANET` (Blue)
  - `PARTIALLY PAID` (Amber)
  - `OVERDUE` (Red)

---

## 9. CRM and Patient Communications

### Omnichannel Communication Timeline
- Unified message thread combining two-way SMS, email notifications, and automated phone appointment reminders.
- Sender distinction: Clear visual badge showing whether a message was sent by an automated workflow, an AI operational agent, or a front desk receptionist.
- Template library:
  - 6-month hygiene recall reminder.
  - Post-operative extraction care instructions.
  - Pre-medication reminder (e.g., amoxicillin prior to surgery).
  - Unpaid balance notice.

---

## 10. AI Agent Workforce Interfaces

### Architecture and Human Oversight
ClinicOS integrates AI operational agents designed to augment the practice team. In strict accordance with healthcare compliance and ANTISLOP principles, agents do not silently alter clinical records or billings without human supervision.

### Core Operational Agents
1. Clinical Triage Agent: Analyzes emergency patient messages and symptoms, suggests urgency priority (Immediate, Same-day, Routine).
2. CDA Claims Auditor: Scans treatment records before EDI submission to identify missing tooth surfaces, incorrect fee codes, or pre-authorization requirements.
3. Hygiene Recall Coordinator: Identifies unscheduled hygiene patients due for recare, drafts personalized SMS/email communications, and suggests open chair slots.
4. Operatory Schedule Optimizer: Monitors cancellations and automatically proposes short-notice fill candidates from the practice waitlist.

### Human-in-the-Loop Interaction Panel
- Pending Approvals Queue:
  - Action card with clear description: "CDA Claims Auditor detected missing lingual surface code for Tooth 26 restoration on invoice #INV-4921."
  - Action buttons: `Approve Action` (green), `Modify Details` (slate), `Dismiss` (subtle red).
  - Execution Log: Live running terminal showing verified agent actions with execution latency and cryptographic timestamps.

---

## 11. Buttons, Forms, Tables, and Modals

### Buttons
All buttons have explicit `cursor: pointer` affordance and distinct focus indicators:
- Primary Action Button:
  - Classes: `bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-lg px-4 py-2 text-xs shadow-xs transition-colors focus:ring-2 focus:ring-blue-500/20`
  - Used for: Save, Book Appointment, Transmit Claim, Approve.
- Secondary / Outline Button:
  - Classes: `bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold border border-slate-200 rounded-lg px-3.5 py-2 text-xs shadow-xs transition-colors`
  - Used for: Cancel, Filter, Export, Print.
- Destructive Button:
  - Classes: `bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold rounded-lg px-4 py-2 text-xs shadow-xs transition-colors`
  - Used for: Delete Record, Cancel Appointment, Reject Claim.
- Ghost Button:
  - Classes: `text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg px-3 py-1.5 text-xs transition-colors`
  - Used for: Table row quick actions, pagination controls.
- Disabled State:
  - Classes: `opacity-50 cursor-not-allowed pointer-events-none`

### Forms and Form Controls
- Labels: Always visible, 11.5px bold `text-slate-700 mb-1 block`.
- Inputs:
  - Standard text input: `bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all`
  - Error state input: `border-red-500 focus:border-red-500 focus:ring-red-500/20`
- Helper and Validation Text: 11px text below input (`text-slate-500` for helper, `text-red-600` for validation error).

### Data Tables
- Table Container: `border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs`
- Table Header: `bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[11px] tracking-wider py-2.5 px-4 text-left`
- Table Body Rows: `divide-y divide-slate-100 text-xs text-slate-700 hover:bg-slate-50/70 transition-colors`
- Numeric & Financial Columns: Right-aligned with `font-mono text-slate-800`.
- Empty state row: Centered informative message spanning all columns.

### Modals and Overlays
- Backdrop: `bg-slate-950/60 backdrop-blur-xs fixed inset-0 z-50 flex items-center justify-center p-4`
- Modal Shell: `bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150`
- Modal Header: `px-6 py-4 border-b border-slate-100 flex items-center justify-between`
- Modal Body: `p-6 overflow-y-auto space-y-4 text-xs`
- Modal Footer: `px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5`
- Accessibility: Escape key listener closes modal; focus is retained within modal while open.

---

## 12. Responsive Layouts

### Breakpoint Strategy
ClinicOS is designed for clinical workstations, operatory side-mount displays, and tablet mobility:
- Desktop Large (1280px and above): Full 256px vertical sidebar, multi-column dashboard, side-by-side odontogram and clinical notes drawer.
- Desktop Small / Tablet Landscape (1024px to 1279px): Collapsible sidebar with icon mode, two-column form grids, fluid table scrolling.
- Tablet Portrait (768px to 1023px): Off-canvas mobile navigation drawer, stacked clinical cards, touch-optimized odontogram with surface zoom.
- Mobile (< 768px):
  - Fixed top bar with practice switcher and hamburger trigger.
  - Slide-over drawer with full navigation hierarchy.
  - Minimum tap target of 44px by 44px for all buttons and interactive controls (ANTISLOP R-03).
  - No horizontal overflow. Dense tables utilize horizontal scroll containers with visual fade affordance.

---

## 13. Accessibility Standards (WCAG 2.1 AA)

### Core Rules
1. Color Contrast: Text against backgrounds maintains at least 4.5:1 contrast for normal body copy and 3:1 for large display text (ANTISLOP R-25).
2. Keyboard Operability:
   - All interactive controls (buttons, links, inputs, tabs, tooth surface selectors) are reachable via `Tab` and `Shift+Tab` in logical DOM order.
   - Modals trap focus and close upon pressing `Escape` (ANTISLOP R-32).
   - Custom focus indicators: Visible blue focus ring (`focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2`).
3. Screen Reader Semantics:
   - Landmark elements: `<header>`, `<nav>`, `<aside>`, `<main>`, `<footer>` used correctly.
   - Icon-only buttons have explicit `aria-label` tags (e.g. `aria-label="Close modal"`).
   - Interactive tooth elements have descriptive labels (e.g. `aria-label="Tooth 16 Upper Right First Molar, Occlusal surface"`).
4. Motion Sensitivity:
   - Non-essential animations are disabled when `prefers-reduced-motion: reduce` is active in user settings (ANTISLOP R-39).

---

## 14. UI States: Loading, Empty, Error, and Success

Every component and data-driven view in ClinicOS provides four distinct states (ANTISLOP R-27):

### 1. Empty State
- Displayed when a view has no records yet (e.g., brand new patient with no treatments or zero invoices).
- Elements:
  - Neutral icon in subtle circle container (`w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3`).
  - Clear heading explaining the state (e.g., "No Clinical Records Found").
  - Helpful context line describing how records are created.
  - Direct primary action button (e.g., `Add New Clinical Note`).

### 2. Loading State
- Displayed while asynchronous data or backend operations are processing.
- Implementation: Geometry-matched skeleton placeholders (`animate-pulse bg-slate-200 rounded`) matching the exact shape of headers, table rows, or odontogram arches.
- Avoids large jarring spinners in the center of the screen when inline content skeletons provide better orientation.

### 3. Error State
- Categorized into clear diagnostic conditions:
  - Backend Server Unavailable: Explains reverse proxy or port status.
  - Missing Configuration / API Keys: Directs user to configure keys in Settings.
  - Upstream Service Unreachable: Indicates DNS or network timeout with retry button.
  - Validation Rejection: Explains field-level requirements in red text.
- Provides actionable resolution buttons (e.g., `Retry Connection`, `Verify Credentials`).

### 4. Success State
- Transient feedback rendered via toast notifications (`ToastContainer`):
  - Emerald badge with check icon.
  - Concise title (e.g., "Claim Transmitted Successfully").
  - Description detailing the operation (e.g., "CDAnet acknowledged claim #CLM-9204 in 142ms").
- Auto-dismiss after 4 seconds with manual dismiss button.

---

## 15. Craftsmanship and Anti-Slop Verification Checklist

Before publishing any updates to ClinicOS, verify compliance against the five craftsmanship criteria:
- [x] C-1 (Intentionality): Every color, button, surface, and card serves a defined clinical or administrative purpose.
- [x] C-2 (Functional Completeness): Every button triggers an operational action or modal. Zero dead controls.
- [x] C-3 (Content-Driven Composition): Layouts are shaped around Canadian dental workflows (odontogram, CDAnet EDI, provincial taxes), not generic SaaS templates.
- [x] C-4 (Resilience): The UI behaves predictably in empty, loading, error, and mobile viewport states.
- [x] C-5 (Evidence Over Claims): Clinical records, provincial fee codes, and audit logs are verifiable and immutable. Zero fabricated buzzwords.
