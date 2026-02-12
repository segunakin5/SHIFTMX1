# ShiftMX — Standard Operating Procedures (SOP)

> **Version**: 1.0  
> **Effective**: February 11, 2026  
> **Department**: Radiology  
> **System**: ShiftMX — Smart Shift Exchange Platform

---

## Table of Contents

1. [Role Definitions](#1-role-definitions)
2. [Permission Matrix](#2-permission-matrix)
3. [Shift Trade Exchange Workflow](#3-shift-trade-exchange-workflow)
4. [Time-Off Request (RTO) Workflow](#4-time-off-request-rto-workflow)
5. [Free Shift Pick Workflow](#5-free-shift-pick-workflow)
6. [Personnel Assignment Workflow](#6-personnel-assignment-workflow)
7. [Availability & Notes Workflow](#7-availability--notes-workflow)
8. [Notification Routing](#8-notification-routing)
9. [Governance Settings](#9-governance-settings)
10. [Route Protection & Access Control](#10-route-protection--access-control)
11. [Employee Groups](#11-employee-groups)
12. [Implementation Gap Register](#12-implementation-gap-register)

---

## 1. Role Definitions

ShiftMX defines six employee roles. Roles determine what actions a user can perform and which pages they can access.

| Role | Scope | Primary Responsibility |
|------|-------|------------------------|
| **EMPLOYEE** | Own schedule | Work assigned shifts, request time off, propose trades, pick free shifts |
| **TRAVELER** | Own schedule | Same as Employee; contract-based, typically fills short-term gaps |
| **CI** | Own schedule | Same as Employee; clinical instructor with teaching duties |
| **PER_DIEM** | Own schedule | Same as Employee; part-time / on-call eligible |
| **LEAD** | Department scheduling | Day-to-day shift operations — **approves/denies shift trades**, assigns personnel, configures trade governance |
| **MANAGER** | Department HR & strategic | **Approves/denies time-off requests and free-shift claims**, all Lead capabilities as fallback |

### Role Hierarchy

```
MANAGER (inherits all Lead capabilities)
  └─ LEAD
       └─ EMPLOYEE / TRAVELER / CI / PER_DIEM (identical permissions)
```

**Key distinction**: Leads handle operational scheduling decisions (trade approvals, personnel assignment, governance config). Managers handle HR-adjacent decisions (time-off approval, shift claim approval) and can act as Lead when needed.

### Employment Status

Orthogonal to role — describes the employment contract type:

| Status | Description |
|--------|-------------|
| **FT** | Full-time |
| **PT** | Part-time |
| **CONTRACT** | Traveler / contract worker |

---

## 2. Permission Matrix

| Action | Employee / Traveler / CI / Per Diem | Lead | Manager |
|--------|-------------------------------------|------|---------|
| View department schedule | ✅ | ✅ | ✅ |
| View own shifts highlighted | ✅ | ✅ | ✅ |
| Set own availability (Open / Busy) | ✅ | ✅ | ✅ |
| Add notes to own shift | ✅ | ✅ | ✅ |
| Propose shift trade | ✅ | ✅ | ✅ |
| Accept / Decline incoming trade | ✅ (if target) | ✅ (if target) | ✅ (if target) |
| **Approve / Deny** accepted trade | ❌ | **✅** | **✅** |
| Submit time-off request | ✅ | ✅ | ✅ |
| **Approve / Deny** time-off request | ❌ | ❌ | **✅** |
| Claim free shift | ✅ | ✅ | ✅ |
| **Approve / Deny** free-shift claim | ❌ | ❌ | **✅** |
| Reassign any shift (personnel) | ❌ | **✅** | **✅** |
| View Management Dashboard | ❌ | **✅** | **✅** |
| Configure Governance settings | ❌ | **✅** | **✅** |
| Export personal schedule (.ics) | ✅ | ✅ | ✅ |
| Export full manifest (.csv) | ✅ | ✅ | ✅ |
| Access `/dashboard` URL | **403** | ✅ | ✅ |
| Access `/settings` URL | **403** | ✅ | ✅ |

---

## 3. Shift Trade Exchange Workflow

### Flow Summary

```
Employee A proposes → Employee B accepts/declines → Lead/Manager approves/denies → shifts swap
```

### State Machine

```
PROPOSED ─────┬──→ ACCEPTED_BY_B ──┬──→ APPROVED_BY_MANAGER  (shifts swapped)
              │                    └──→ REJECTED_BY_MANAGER   (no change)
              └──→ REJECTED_BY_B                              (no change)
```

### Step-by-Step

| Step | Actor | Action | Resulting Status | Notifications Sent |
|------|-------|--------|------------------|-------------------|
| 1 | Employee A | Right-click target employee's shift → "Initiate Exchange" → review AI analysis → confirm | `PROPOSED` | → Employee B: "Swap Proposal Received" |
| 2a | Employee B | Trades page → **Accept** | `ACCEPTED_BY_B` | → A: "Proposal Accepted" · → all Leads & Managers: "Action Required: Swap Approval" |
| 2b | Employee B | Trades page → **Decline** | `REJECTED_BY_B` | → A: "Proposal Declined" |
| 3a | Lead or Manager | Trades page → **Approve & Synch** | `APPROVED_BY_MANAGER` | → A & B: "Swap Fully Approved" (employee IDs swapped on both shifts) |
| 3b | Lead or Manager | Trades page → **Deny** (reason required) | `REJECTED_BY_MANAGER` | → A & B: "Swap Denied: {reason}" |

### Validation Gates (checked at proposal time)

All of the following must pass before a trade can be proposed:

| Gate | Configurable? | Default |
|------|--------------|---------|
| Target shift availability is not `BUSY` | No | Always enforced |
| Shift is not at a non-tradable location | Yes (Governance) | `['On-Call']` excluded |
| Cross-group swaps are permitted | Yes (Governance) | Allowed |
| Minimum lead time is met | Yes (Governance) | 24 hours |
| Holiday swaps are permitted | Yes (Governance) | Not allowed |
| AI conflict analysis result is not `BLOCKED` | No | Always enforced |

### AI Conflict Analysis

Before a trade proposal is submitted, the system analyzes the swap for scheduling conflicts:

| Result | Meaning | UI Behavior |
|--------|---------|-------------|
| `SAFE` | No conflicts detected | Green indicator, submit enabled |
| `WARNING` | Potential issues (fatigue, coverage gap) | Yellow indicator, submit enabled with caution |
| `BLOCKED` | Hard conflict (e.g., double-booking, certification gap) | Red indicator, **submit disabled** |

---

## 4. Time-Off Request (RTO) Workflow

### Flow Summary

```
Employee submits → Manager approves/denies
```

### State Machine

```
PENDING ──┬──→ APPROVED
          └──→ DENIED
```

### Step-by-Step

| Step | Actor | Action | Resulting Status | Notifications Sent |
|------|-------|--------|------------------|-------------------|
| 1 | Any employee | RTO page → select type, dates, reason → submit | `PENDING` | → Self: "RTO Submitted, awaiting review" · → all Managers: "RTO Review Required" |
| 2a | **Manager** | RTO review UI → **Approve** (optional note) | `APPROVED` | → Employee: "RTO Approved" |
| 2b | **Manager** | RTO review UI → **Deny** (reason required) | `DENIED` | → Employee: "RTO Denied: {reason}" |

> **Note**: Only Managers can approve/deny RTOs. Leads cannot.

### Time-Off Types

| Type | Description |
|------|-------------|
| `VACATION` | Planned vacation leave |
| `PTO` | Paid time off (general) |
| `UTO` | Unpaid time off |
| `SL` | Sick leave |
| `FMLA` | Family and Medical Leave Act |
| `JURY_DUTY` | Jury duty service |
| `BEREAVEMENT` | Bereavement leave |

---

## 5. Free Shift Pick Workflow

### Flow Summary

```
Employee claims → Manager approves/denies
```

### State Machine

```
UNASSIGNED ──→ PENDING_APPROVAL ──┬──→ ASSIGNED (to claimant)
                                  └──→ UNASSIGNED (claim denied)
```

### Step-by-Step

| Step | Actor | Action | Result | Notifications Sent |
|------|-------|--------|--------|-------------------|
| 1 | Any employee | PickX page → "Claim Shift" → confirm in modal | Claim recorded as `PENDING_APPROVAL`; shift stays unassigned | → all Managers: "Shift Claim for Review" |
| 2a | **Manager** | Pending Claims UI → **Approve** | Shift `employee_id` set to claimant | → Employee: "Shift Claim Approved" |
| 2b | **Manager** | Pending Claims UI → **Deny** | Shift remains unassigned; claim discarded | → Employee: "Shift Claim Denied" |

> **Note**: Only Managers can approve/deny shift claims. Leads cannot. The shift remains unassigned and available to other claimants until a Manager acts.

---

## 6. Personnel Assignment Workflow

### Flow Summary

```
Lead/Manager assigns → done (no approval chain)
```

### Step-by-Step

| Step | Actor | Action | Result |
|------|-------|--------|--------|
| 1a | Lead or Manager | Dashboard → click shift cell → select employee from list | Shift `employee_id` updated immediately |
| 1b | Lead or Manager | Schedule → right-click shift → "Reassign Slot" → select employee | Shift `employee_id` updated immediately |
| — | Lead or Manager | Same modal → "Unassign / Open Slot" | Shift `employee_id` set to `unassigned` (becomes free shift) |

This is a direct supervisor action with no approval chain — it is the supervisor's operational prerogative.

---

## 7. Availability & Notes Workflow

All employees can manage their own shift metadata via the right-click context menu on the schedule grid.

### Availability Status

| Action | Context Menu Label | Effect on Shift | Visual |
|--------|--------------------|-----------------|--------|
| Mark open | "Mark Open for Trade" | `availability_status` = `OPEN` | Green pulsing badge |
| Mark busy | "Mark as Unavailable" | `availability_status` = `BUSY` | Red locked badge |
| Clear | "Clear Availability" | `availability_status` = `NONE` | No badge |

**Trade impact**: A shift marked `BUSY` **cannot** be targeted for a trade proposal. A shift marked `OPEN` signals willingness to swap.

### Shift Notes

| Action | Context Menu Label | Effect |
|--------|--------------------|--------|
| Add/Edit note | "Assign Status / Note" | Opens modal → free-text annotation saved to `shift.notes` |

Notes are visible to all department members viewing the schedule. Maximum 5,000 characters.

---

## 8. Notification Routing

### Notification Types

| Type | Purpose |
|------|---------|
| `TRADE_PROPOSAL` | Incoming trade proposal for a target employee |
| `TRADE_UPDATE` | Status change on a trade (accepted, declined, approved, denied) |
| `MANAGER_ACTION` | Supervisory action required (trade approval, shift claim, RTO review) |
| `RTO_UPDATE` | Time-off request status change |
| `SHIFT_CLAIM` | Free shift claim submitted or resolved |

### Routing Table

| Event | Recipients |
|-------|-----------|
| Trade proposed | Target employee |
| Trade accepted by target | Initiator + all Leads & Managers |
| Trade declined by target | Initiator |
| Trade approved by supervisor | Both trade parties |
| Trade denied by supervisor (with reason) | Both trade parties |
| RTO submitted | Self + all Managers |
| RTO approved / denied | Requesting employee |
| Free shift claimed | All Managers |
| Free shift claim approved / denied | Claiming employee |

### User Actions on Notifications

- Clicking a notification marks it as **read** (visual change, no further action)
- Notifications are never deleted, only accumulated
- Unread count displayed as a badge on the Alerts nav item

---

## 9. Governance Settings

Accessible from the **Governance** page (`/settings`). Available to **Leads** and **Managers** only.

These settings control the shift trade system and apply department-wide.

| Setting | Type | Default | Effect |
|---------|------|---------|--------|
| **Min Lead Time** | Number (hours) | `24` | Minimum hours before a shift start time that a trade can be proposed. Trades for shifts starting sooner than this threshold are blocked. |
| **Allow Holiday Swaps** | Boolean | `false` | Whether shifts with `HOLIDAY` status can be included in trade proposals. |
| **Allow Cross-Group Swaps** | Boolean | `true` | Whether employees from different groups (e.g., STAFF ↔ TRAVELER) can propose trades with each other. |
| **Non-Tradable Locations** | String list | `['On-Call']` | Shift locations excluded from the trade system entirely. Shifts at these locations cannot be proposed for exchange. |

Changes take effect **immediately** upon save and persist to the database.

> **Removed**: The `requireLeadApproval` flag has been deprecated. All trades require supervisor approval by policy.

---

## 10. Route Protection & Access Control

### Authentication

All routes require authentication. Unauthenticated users are redirected to the login page.

### Authorization (Role-Based Route Guards)

| Route | Minimum Role | Unauthorized Behavior |
|-------|-------------|----------------------|
| `/schedule` | Any authenticated | Normal access |
| `/rto` | Any authenticated | Normal access |
| `/pickx` | Any authenticated | Normal access |
| `/trades` | Any authenticated | Normal access |
| `/notifications` | Any authenticated | Normal access |
| `/dashboard` | Lead or Manager | **403 Access Denied page** |
| `/settings` | Lead or Manager | **403 Access Denied page** |

The 403 page displays a clear "Access Denied" message with a link back to the schedule.

### Navigation Visibility

Nav items for restricted pages are **hidden** from unauthorized roles (defense in depth — both hidden and guarded):

| Nav Item | Visible To |
|----------|-----------|
| Management (Dashboard) | Lead, Manager |
| Governance (Settings) | Lead, Manager |
| All others | All authenticated users |

---

## 11. Employee Groups

Groups organize employees by scheduling pattern and are used for display ordering and cross-group trade restrictions.

| Group | Typical Roles | Scheduling Pattern |
|-------|--------------|-------------------|
| **TRAVELER** | TRAVELER | Random days off; contract-aligned schedules |
| **STAFF** | EMPLOYEE | Fixed weekends off (Sat/Sun) |
| **LEAD** | LEAD | Fixed weekends off; supervisory duties |
| **CI** | CI | Fixed weekends off; teaching schedule |
| **EVENING** | EMPLOYEE | Fixed weekends off; evening shift pattern |
| **NIGHTS** | EMPLOYEE | Random days off; overnight shift pattern |
| **PER DIEM** | PER_DIEM | Random days off; as-needed scheduling |

### Group Display Order

The schedule grid displays groups in this fixed order:

```
TRAVELER → STAFF → LEAD → CI → EVENING → NIGHTS → PER DIEM
```

### Cross-Group Trade Impact

When **Allow Cross-Group Swaps** is disabled in Governance settings, employees can only propose trades with members of their **own** group. This prevents operational disruptions from cross-skill-level swaps (e.g., a Per Diem swapping with a Lead).

---

## 12. Implementation Gap Register

The following gaps exist between this SOP and the current codebase. Each is tracked for resolution.

| # | Gap | SOP Requirement | Current State | Priority |
|---|-----|----------------|---------------|----------|
| 1 | Role differentiation | MANAGER approves RTO & claims; LEAD approves trades | Both treated identically (`isManager` = LEAD or MANAGER) | **High** |
| 2 | Trade Deny button | Deny button with mandatory reason field | No Deny button rendered on Trades page | **High** |
| 3 | RTO approval UI | Manager review section with Approve/Deny + reason | No approval UI exists; only submission form | **High** |
| 4 | Free shift claim gating | Claim → `PENDING_APPROVAL` → Manager approves/denies | Immediate assignment, no approval step | **High** |
| 5 | Route protection | 403 page for unauthorized `/dashboard` and `/settings` access | No guard; any user can navigate via URL | **High** |
| 6 | Identity wiring | `AppContext` uses `AuthContext` user identity | Hardcoded `CURRENT_USER_ID = 'lead-01'` in constants | **High** |
| 7 | `requireLeadApproval` removal | Flag deprecated; trades always require approval | Flag exists in swap_config and Settings UI | **Medium** |
| 8 | Manager notification on RTO | Notify all Managers when RTO is submitted | Only self-notification sent | **Medium** |
| 9 | Shift claim notification type | Use `SHIFT_CLAIM` type for pick-related notifications | Uses `TRADE_UPDATE` type | **Medium** |
| 10 | PickConfirmModal cancel bug | Cancel resets `confirmingPickShiftId` | Cancel resets `assigningShiftId` (wrong state) | **Medium** |
| 11 | MANAGER in seed data | At least one employee with `role: 'MANAGER'` | Only LEAD roles exist; MANAGER role is unused | **Medium** |
| 12 | Dashboard coverage stat | Compute coverage percentage from shift data | Hardcoded `'94%'` string | **Low** |
| 13 | Dashboard placeholder buttons | Implement or remove "Auto-Fill Gaps" / "Publish Live" | Non-functional placeholder buttons | **Low** |

---

## Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-11 | ShiftMX Engineering | Initial SOP formalization |
