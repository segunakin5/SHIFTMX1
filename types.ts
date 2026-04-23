
export type Role = 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
export type EmploymentStatus = 'FT' | 'PT' | 'CONTRACT';

export type Modality =
  | 'XRAY' | 'CT' | 'MRI' | 'ULTRASOUND' | 'NUC_MED'
  | 'CATH_LAB' | 'IR' | 'MAMMOGRAPHY' | 'DEXA' | 'FLUORO' | 'GENERAL'
  | 'TRANSPORTER';

export interface Employee {
  id: string;
  name: string;
  role: Role;
  group: string; // Traveler, Evening, Nights, CI, Lead, Per Diem, Half Code, etc.
  department: string;
  avatar: string;
  skills: string[];
  status: EmploymentStatus;
  primaryModality?: Modality;
  modalities?: Modality[];
}

export type AvailabilityStatus = 'OPEN' | 'BUSY' | 'NONE';

// Coverage kind for open/pickable shifts. Lets PickX distinguish whole-shift
// giveaways from partial coverage (late arrivals, early departures, emergency relief).
export type CoverageKind = 'FULL' | 'PARTIAL_LATE' | 'PARTIAL_EARLY' | 'GIVEAWAY' | 'EMERGENCY';

export interface Shift {
  id: string;
  employeeId: string; // "unassigned" for free shifts
  date: string; // ISO format
  startTime?: string; // e.g. "08:00"
  endTime?: string; // e.g. "16:00"
  displayTime?: string; // e.g. "8:30-5P"
  code?: string; // e.g. "VSC", "MPC", "DTN/VMC"
  type: 'Morning' | 'Day' | 'Evening' | 'Night' | 'Special';
  status?: 'HOLIDAY' | 'OFF' | 'VAC' | 'SL' | 'LOA' | 'ORIENTATION' | 'CONTRACT_END';
  location: string;
  notes?: string;
  availabilityStatus?: AvailabilityStatus;
  claimedBy?: string;
  // Interop fields for external scheduling systems
  sourceSystem?: string;       // e.g. 'kronos', 'qgenda', 'csv', 'manual'
  externalId?: string;         // ID from the source scheduling system
  department?: string;         // Shift-level dept (may differ from employee dept)
  payCode?: string;            // Pay code from source (REG, OT, HOL, etc.)
  durationHours?: number;      // Duration when start/end not available
  importedAt?: string;         // ISO timestamp of import
  modality?: Modality;         // Imaging modality assignment
  // PickX coverage metadata
  coverageKind?: CoverageKind;   // Distinguishes full shift vs partial/giveaway
  giveAwayReason?: string;       // Reason entered when foregoing a shift
  giveAwayBy?: string;           // Original employee id (for audit / communication)
  partialStartTime?: string;     // HH:mm when coverage begins (for PARTIAL_LATE)
  partialEndTime?: string;       // HH:mm when coverage ends (for PARTIAL_EARLY)
  approvalStatus?: 'PENDING' | 'APPROVED' | 'DENIED'; // supervisor approval state
}

export type TradeApprovalMode = 'manual' | 'auto' | 'hybrid';
export type RTOApprovalMode = 'manager_only' | 'lead_or_manager';
export type PayPeriodType = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';

export interface SwapConfig {
  minLeadTimeHours: number;
  allowHolidaySwaps: boolean;
  allowCrossGroupSwaps: boolean;
  nonTradableLocations: string[];
  // Governance expansion
  tradeApprovalMode: TradeApprovalMode;
  rtoApprovalMode: RTOApprovalMode;
  payPeriodType: PayPeriodType;
  payPeriodAnchor: string;          // ISO date string
  allowSameDayTrades: boolean;
  maxTradesPerPeriod: number;       // 0 = unlimited
  minRestHours: number;
  maxHoursPerDay: number;
  holidaySignupEnabled: boolean;
  holidaySignupDeadlineHours: number;
  blackoutDates: string[];          // ISO date strings
  // GiveAway / partial coverage policies
  allowGiveAways: boolean;             // permit employees to forego shifts
  giveAwayApprovalRequired: boolean;   // requires supervisor approval before posting to PickX
  giveAwayMinLeadHours: number;        // how early must a giveaway be posted
  maxGiveAwaysPerPeriod: number;       // 0 = unlimited
  allowPartialCoverage: boolean;       // permit late arrivals / early departures to be posted
  partialShiftMinHours: number;        // shortest partial coverage that can be posted
  lateArrivalGraceMinutes: number;     // grace before counting as late arrival
  requireReasonForGiveAway: boolean;   // mandate a written reason
  // On-call & callout policies
  onCallAutoActivateAllowed: boolean;  // lead may auto-activate on-call without manager
  calloutRequiresCoverage: boolean;    // block acceptance until a replacement is found
}

export enum TradeStatus {
  PROPOSED = 'PROPOSED',
  ACCEPTED_BY_B = 'ACCEPTED_BY_B',
  REJECTED_BY_B = 'REJECTED_BY_B',
  APPROVED_BY_MANAGER = 'APPROVED_BY_MANAGER',
  REJECTED_BY_MANAGER = 'REJECTED_BY_MANAGER',
  AUTO_APPROVED = 'AUTO_APPROVED',
  AUTO_DENIED = 'AUTO_DENIED',
}

export interface TradeRequest {
  id: string;
  initiatorId: string; // Employee A
  targetShiftId: string; // The shift A wants from B
  initiatorShiftId: string; // The shift A offers in return
  targetEmployeeId: string; // Employee B
  status: TradeStatus;
  timestamp: number;
  aiAnalysis?: string;
}

export interface TradeOverride {
  id: string;
  tradeId: string;
  overriddenBy: string;
  originalStatus: string;
  newStatus: string;
  reason: string;
  createdAt: string;
}

export type HolidaySignupStatus = 'PENDING' | 'ASSIGNED' | 'PASSED';

export interface HolidaySignup {
  id: string;
  shiftId: string;
  employeeId: string;
  priorityRank: number;
  status: HolidaySignupStatus;
  createdAt: string;
}

export type TimeOffType = 'VACATION' | 'FMLA' | 'PTO' | 'UTO' | 'SL' | 'JURY_DUTY' | 'BEREAVEMENT';

export interface TimeOffRequest {
  id: string;
  employeeId: string;
  type: TimeOffType;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'DENIED';
  timestamp: number;
}

export interface Notification {
  id: string;
  recipientId: string;
  message: string;
  title: string;
  type: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE'
    | 'SHIFT_CLAIM' | 'SHIFT_REMINDER' | 'DEADLINE_ALERT' | 'EQUIPMENT_ALERT'
    | 'MEETING_REMINDER' | 'CALLOUT_ALERT' | 'ONCALL_ALERT' | 'SCHOOL_UPDATE';
  tradeId?: string;
  read: boolean;
  timestamp: number;
}

export interface NotificationPreferences {
  dailyShiftReminder: boolean;
  reminderTiming: 'evening_before' | '2h_before' | '1h_before' | '30m_before';
  tradeNotifications: boolean;
  rtoNotifications: boolean;
  shiftClaimNotifications: boolean;
  scheduleChangeAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string;   // HH:mm
  deadlineAlerts: boolean;
  equipmentAlerts: boolean;
  meetingReminders: boolean;
  calloutAlerts: boolean;
}

/**
 * Feature-level opt-ins.
 *
 * REQUIRED features (always on, cannot be disabled):
 *   • Schedule view, Bulletin Board (operational policy delivery),
 *     Trades, RTO, Notifications inbox.
 *
 * OPTIONAL features (any employee can opt out):
 *   • Social Lounge, PickX announcements (open-shift fanout),
 *     Meeting invites digest, Social Lounge auto-posts (birthdays etc.),
 *     Accepting 1:1 DMs, Kudos cross-post-to-Bulletin.
 */
export interface FeaturePreferences {
  /** Hide the Social Lounge entirely (nav + notifications). */
  socialLoungeEnabled: boolean;
  /** Receive pings when new open/free shifts are posted to PickX. */
  pickXAnnouncements: boolean;
  /** Receive "new meeting" notifications. (Meetings page still visible.) */
  meetingInvitesEnabled: boolean;
  /** Show Social Lounge auto-posts about you (birthday / anniversary / welcome). */
  socialAutoPostsAboutMe: boolean;
  /** Allow other users to start 1:1 DMs with you. */
  socialAcceptDMs: boolean;
  /** When I'm the recipient of Kudos, also cross-post to the Bulletin Board. */
  kudosCrossPostOptIn: boolean;
  /** Email copy of Bulletin posts (in addition to in-app). */
  bulletinEmailDigest: boolean;
  /** Receive pings when someone posts a Stock Alert for a modality I care about. */
  stockAlertsOptIn: boolean;
}

/* ── Equipment & Service ──────────────────────────────────── */

export type EquipmentStatus = 'OPERATIONAL' | 'DOWN' | 'PARTIAL' | 'MAINTENANCE' | 'DECOMMISSIONED';
export type ServiceRequestStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_PARTS' | 'RESOLVED' | 'ESCALATED';
export type ServiceRequestPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface Equipment {
  id: string;
  name: string;
  assetTag?: string;
  modality: Modality;
  location: string;
  roomNumber?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  status: EquipmentStatus;
  notes?: string;
  lastService?: string;
  nextPmDue?: string;
}

export interface ServiceRequest {
  id: string;
  equipmentId?: string;
  equipmentRef?: string;      // free-text reference (e.g. "CT-2", "Room 4 portable")
  referenceNumber?: string;   // external biomed/vendor ticket number
  reportedBy: string;
  assignedTo?: string;
  title: string;
  description: string;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  biomedTicket?: string;
  vendorRef?: string;
  resolution?: string;
  resolvedAt?: string;
  createdAt: string;
}

/** Status-board post — anyone can record a heads-up about a piece of equipment. */
export interface EquipmentUpdate {
  id: string;
  equipmentRef: string;
  status: EquipmentStatus;
  note?: string;
  postedBy?: string;
  department?: string;
  createdAt: string;
}

export type EquipmentPostMode = 'ALL_STAFF' | 'MANAGER_ONLY' | 'ALLOWLIST';

export interface EquipmentPostPolicy {
  department: string;
  servicePostMode: EquipmentPostMode;
  servicePostAllowlist: string[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface ServiceRequestComment {
  id: string;
  serviceRequestId: string;
  authorId: string;
  body: string;
  isBiomed: boolean;
  createdAt: string;
}

/* ── Stock Alerts (supply status postings) ────────────────── */

/**
 * Lightweight "heads-up" postings for consumable supplies.
 *
 * Any team member (e.g. a CT tech who notices contrast running low) can post a
 * Stock Alert. Managers and opted-in department members are notified. This is
 * intentionally NOT a full inventory system — ShiftMX does not track on-hand
 * counts, reorder automation, or lot numbers. A future phase may integrate with
 * Central Supply for auto-replenish.
 */
export type StockAlertSeverity = 'LOW' | 'CRITICAL' | 'OUT';
export type StockAlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';

export interface StockAlert {
  id: string;
  /** Free-text item description — staff type what they see ("Isovue 370 100mL"). */
  itemName: string;
  /** Optional modality affinity for filtering / routing. */
  modality?: Modality;
  /** Department this alert applies to. */
  department: string;
  severity: StockAlertSeverity;
  /** Optional location hint — "CT1 cabinet", "Fluoro supply", etc. */
  location?: string;
  /** Optional context — "~3 bottles left", "found 2 expired". */
  notes?: string;
  postedBy: string;
  postedAt: string;
  status: StockAlertStatus;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  /** Optional resolution note — "reordered via Central Supply ticket #1234". */
  resolutionNote?: string;
}

/* ── Callouts & On-Call ───────────────────────────────────── */

export type CalloutType = 'CALLOUT' | 'LATE_ARRIVAL' | 'SICK_CALL' | 'NO_SHOW' | 'LEFT_EARLY';
export type OnCallStatus = 'STANDBY' | 'ACTIVATED' | 'RELEASED';

export interface Callout {
  id: string;
  employeeId: string;
  shiftId?: string;
  type: CalloutType;
  date: string;
  reportedAt: string;
  reportedBy?: string;
  coverageShiftId?: string;
  coveredBy?: string;
  notes?: string;
}

export interface OnCallAssignment {
  id: string;
  employeeId: string;
  modality?: Modality;
  startDatetime: string;
  endDatetime: string;
  status: OnCallStatus;
  activatedAt?: string;
  notes?: string;
}

/* ── Meetings ─────────────────────────────────────────────── */

export type MeetingType =
  | 'DEPARTMENT' | 'MODALITY' | 'LEADERSHIP' | 'UNION'
  | 'SAFETY' | 'QA' | 'EDUCATION' | 'HUDDLE' | 'INSERVICE' | 'OTHER';

export interface Meeting {
  id: string;
  title: string;
  type: MeetingType;
  modality?: Modality;
  scheduledStart: string;
  scheduledEnd: string;
  /** Deprecated alias for scheduledStart used by prototype pages. */
  datetime?: string;
  /** Optional duration hint (derived from scheduledStart/End in production). */
  durationMinutes?: number;
  /** Whether attendance is mandatory. UI-level flag; not yet persisted. */
  isMandatory?: boolean;
  location?: string;
  virtualLink?: string;
  agenda?: string;
  minutes?: string;
  createdBy: string;
  recurringRule?: string;
}

export interface MeetingAttendee {
  id: string;
  meetingId: string;
  employeeId: string;
  rsvp: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'TENTATIVE';
  attended?: boolean;
}

/* ── Lunch / Break Schedule ───────────────────────────────── */

export interface BreakSchedule {
  id: string;
  employeeId: string;
  shiftId?: string;
  date: string;
  breakType: 'LUNCH' | 'BREAK_1' | 'BREAK_2' | 'BREAK' | 'RELIEF';
  startTime: string;
  endTime: string;
  /** Who assigned this break (supervisor override). UI-only; not yet persisted. */
  assignedBy?: string;
  /** Optional duration hint. UI-only; derive from start/end in production. */
  durationMinutes?: number;
}

/* ── Time Log (exception & post-hoc corrections) ─────────────
 *  Complements UKG/Kronos — this is NOT the system of record for
 *  payroll. It captures the edge cases that today are recorded on
 *  paper: missed lunches, skipped breaks, and forgotten punches.
 *  Supervisors acknowledge entries and export a CSV to hand off to
 *  timekeeping for batch reconciliation.
 * ---------------------------------------------------------------- */

export type TimeLogKind =
  | 'MISSED_LUNCH'
  | 'MISSED_BREAK'
  | 'MISSED_PUNCH_IN'
  | 'MISSED_PUNCH_OUT'
  | 'TIME_CORRECTION';

export type TimeLogStatus = 'PENDING' | 'ACKNOWLEDGED' | 'EXPORTED';

export interface TimeLogEntry {
  id: string;
  employeeId: string;
  shiftId?: string;
  /** ISO date of the shift the entry relates to (YYYY-MM-DD). */
  date: string;
  kind: TimeLogKind;
  /** Actual clock time the employee claims (HH:MM). Required for
   *  MISSED_PUNCH_IN, MISSED_PUNCH_OUT, TIME_CORRECTION. */
  actualTime?: string;
  /** Short reason chosen from a fixed list (e.g. "Patient care",
   *  "Covering callout", "Forgot to clock"). */
  reason: string;
  /** Free-form detail. */
  notes?: string;
  status: TimeLogStatus;
  /** Supervisor who acknowledged the entry. */
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  /** Set when included in a CSV export handed to timekeeping. */
  exportedAt?: string;
  createdAt: string;
  createdBy: string;
}

/* ── Deadline Tracking ────────────────────────────────────── */

export type DeadlineCategory =
  | 'CE_CREDITS' | 'RADIATION_BADGE' | 'CPR_BLS' | 'LICENSE'
  | 'EDUCATION_MODULE' | 'COMPETENCY' | 'HEALTH_SCREENING'
  | 'TB_TEST' | 'FIT_TEST' | 'ANNUAL_REVIEW' | 'OTHER';

export type DeadlineStatus = 'UPCOMING' | 'DUE_SOON' | 'PENDING' | 'OVERDUE' | 'COMPLETED' | 'WAIVED';

export interface EmployeeDeadline {
  id: string;
  employeeId: string;
  category: DeadlineCategory;
  title: string;
  dueDate: string;
  status: DeadlineStatus;
  completedDate?: string;
  documentUrl?: string;
  notes?: string;
  reminderDays: number[];
}

/* ── School / Clinical Education ──────────────────────────── */

export type StudentStatus = 'ACTIVE' | 'COMPLETED' | 'WITHDRAWN' | 'ON_HOLD';
export type CompetencyStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'PENDING_SIGNOFF' | 'SIGNED_OFF' | 'COMPETENT' | 'NEEDS_REVIEW';

/* ── Bulletin Board ───────────────────────────────────────── */

export type BBCategory =
  | 'ANNOUNCEMENT'   // Official department news
  | 'SAFETY'         // Patient / staff safety
  | 'EQUIPMENT'      // Scanner / room status
  | 'SOFTWARE'       // Epic, PACS, RIS upgrades & downtime
  | 'HOSPITAL'       // Hospital-wide: security, shelter-in-place, transport, infra
  | 'MEETING'        // Deep-linked to MeetingsPage
  | 'OPS'            // Scheduling signals / coverage
  | 'EDUCATION'      // CEU, training, student arrivals
  | 'KUDOS'          // Recognition
  | 'SOCIAL';        // Birthdays, potlucks, morale

export type BBPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';
export type BBStatus   = 'DRAFT' | 'PENDING_APPROVAL' | 'PUBLISHED' | 'ARCHIVED';
// Airport-monitor inspired lifecycle state (what's on the board right now)
export type BBBoardStatus = 'SCHEDULED' | 'ACTIVE' | 'UPDATED' | 'CLEARED' | 'URGENT';

export interface BulletinAudience {
  modalities?: Modality[];
  shifts?: ('DAY' | 'EVE' | 'NIGHT')[];
  locations?: string[];
  // Empty / undefined → entire department
}

export interface BulletinAttachment {
  name: string;
  url: string;
  type?: 'pdf' | 'image' | 'link' | 'other';
}

export interface BulletinAck {
  userId: string;
  ackedAt: string;
}

export interface BulletinComment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface BulletinReaction {
  userId: string;
  emoji: '👍' | '❤️' | '🙏' | '👀' | '🎉';
}

export interface BulletinPost {
  id: string;
  orgId?: string;
  departmentId?: string;
  category: BBCategory;
  title: string;
  body: string;

  // Authorship
  authorId: string;          // 'SYSTEM' for auto-generated
  authorRole?: Role | 'SYSTEM';

  // Lifecycle
  status: BBStatus;
  boardStatus?: BBBoardStatus; // What the airport monitor shows
  createdAt: string;
  publishedAt?: string;
  updatedAt?: string;
  archivedAt?: string;
  approvedBy?: string;

  // Targeting
  audience?: BulletinAudience;

  // Urgency
  priority: BBPriority;
  pinUntil?: string;          // ISO — pin to top of board
  effectiveAt?: string;       // When the event starts (e.g., scheduled downtime)
  expiresAt?: string;         // Auto-archive after

  // Engagement rules
  requiresAck: boolean;
  allowComments: boolean;
  allowReactions: boolean;

  // Relations
  attachments?: BulletinAttachment[];
  linkedEntityType?: 'MEETING' | 'EQUIPMENT' | 'RTO' | 'SHIFT' | 'SERVICE_REQUEST';
  linkedEntityId?: string;    // e.g., meetingId when category = MEETING

  // Engagement state (denormalized for fast rendering)
  acks?: BulletinAck[];
  reactions?: BulletinReaction[];
  commentCount?: number;
}

export interface BulletinConfig {
  bulletinEnabled: boolean;
  staffCanPostSocial: boolean;        // staff → KUDOS, SOCIAL without approval
  staffCanProposeOther: boolean;      // staff → other categories queue for approval
  defaultAckCategories: BBCategory[]; // categories where requiresAck defaults true
  autoArchiveDays: number;            // post auto-archives after N days
  maxPinned: number;                  // cap on simultaneous pinned posts
  allowComments: boolean;             // dept-wide kill switch
  allowReactions: boolean;
  moderationMode: 'pre' | 'post';     // pre-moderate vs. publish-and-review
  preShiftDigestEnabled: boolean;     // email/in-app digest of posts since last shift
  phiKeywordWarning: boolean;         // warn composer on PHI-like terms
}

/* ── Social Lounge ─────────────────────────────────────────
 * Separate from the Bulletin Board: interpersonal, morale-focused.
 * Lobby = dept-wide feed (threaded). Lounge = modality chat. Crew = shift chat. DM = 1:1.
 */

export type SocialRoomType = 'LOBBY' | 'LOUNGE' | 'CREW' | 'DM';
export type SocialPostKind = 'TEXT' | 'IMAGE' | 'GIF' | 'POLL' | 'KUDOS' | 'AUTO';
export type SocialReactionEmoji = '👍' | '❤️' | '🙏' | '👀' | '🎉' | '🔥' | '😂' | '💯';
export type SocialReportStatus = 'OPEN' | 'REVIEWED' | 'ACTIONED' | 'DISMISSED';
export type PresenceStatus = 'ON_SHIFT' | 'ON_BREAK' | 'OFF_DUTY' | 'PTO';

export interface SocialRoom {
  id: string;
  orgId?: string;
  departmentId?: string;
  type: SocialRoomType;
  name: string;                    // e.g. "Radiology Lobby", "CT Lounge", "Night Crew"
  modality?: Modality;             // for LOUNGE
  shiftPattern?: 'DAY' | 'EVE' | 'NIGHT' | 'WEEKEND';  // for CREW
  dmMemberIds?: [string, string];  // for DM only
  description?: string;
  retentionDays: number;           // 0 = indefinite
  quietHoursStart?: string;        // 'HH:MM' 24h
  quietHoursEnd?: string;
  createdAt: string;
  archivedAt?: string;
}

export interface SocialMembership {
  roomId: string;
  userId: string;
  role: 'MEMBER' | 'MODERATOR';
  joinedAt: string;
  mutedUntil?: string;
  lastReadAt?: string;
  notificationsEnabled: boolean;
}

export interface SocialPollOption {
  id: string;
  label: string;
  voteUserIds: string[];           // denormalized for fast UI
}

export interface SocialPollPayload {
  question: string;
  options: SocialPollOption[];
  allowMultiple: boolean;
  closesAt?: string;
}

export interface SocialImagePayload { url: string; width?: number; height?: number; caption?: string; }
export interface SocialGifPayload   { url: string; provider: 'tenor' | 'giphy'; altText?: string; }
export interface SocialKudosPayload { recipientId: string; recipientName: string; note?: string; crossPostBulletinId?: string; }
export interface SocialAutoPayload  { kind: 'BIRTHDAY' | 'ANNIVERSARY' | 'WELCOME'; subjectUserId: string; years?: number; }

export interface SocialPost {
  id: string;
  roomId: string;
  parentPostId?: string;           // for Lobby threaded replies
  authorId: string;                // 'SYSTEM' for AUTO posts
  kind: SocialPostKind;
  body?: string;                   // present for TEXT + captions
  payload?: SocialPollPayload | SocialImagePayload | SocialGifPayload | SocialKudosPayload | SocialAutoPayload;
  mentions?: string[];             // user ids
  hashtags?: string[];
  createdAt: string;
  editedAt?: string;
  deletedAt?: string;              // soft-delete via moderation
  archivedAt?: string;             // retention cutoff
  reactions?: SocialReaction[];
  replyCount?: number;
}

export interface SocialReaction {
  postId: string;
  userId: string;
  emoji: SocialReactionEmoji;
  createdAt: string;
}

export interface SocialReport {
  id: string;
  postId: string;
  reporterId: string;
  reason: string;
  status: SocialReportStatus;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface SocialConfig {
  socialEnabled: boolean;
  autoPostBirthdays: boolean;
  autoPostAnniversaries: boolean;
  autoPostWelcome: boolean;
  retentionDays: number;
  quietHoursStart: string;         // 'HH:MM'
  quietHoursEnd: string;
  profanityWarning: boolean;
  phiHardBlock: boolean;
  allowGifs: boolean;
  allowImages: boolean;
  allowPolls: boolean;
  kudosCrossPostToBulletin: boolean;
}

export interface School {
  id: string;
  name: string;
  program?: string;
  /** Prototype alias for `program`. */
  programType?: string;
  /** Prototype-only active flag; schools table has no column yet. */
  isActive?: boolean;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface Student {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  schoolId: string;
  programStart?: string;
  programEnd?: string;
  /** Prototype alias for `programStart`. */
  startDate?: string;
  /** Prototype alias for `programEnd`. */
  endDate?: string;
  status: StudentStatus;
  clinicalInstructorId?: string;
}

export interface StudentPairing {
  id: string;
  studentId: string;
  techId: string;
  /** Prototype alias for `techId`. */
  ciEmployeeId?: string;
  date: string;
  /** Prototype-only span start. */
  startDate?: string;
  /** Prototype-only span end. */
  endDate?: string;
  modality?: Modality;
  assignedDuties?: string;
  notes?: string;
}

export interface StudentCompetency {
  id: string;
  studentId: string;
  competencyName: string;
  modality?: Modality;
  status: CompetencyStatus;
  attempts: number;
  signedOffBy?: string;
  signedOffAt?: string;
  notes?: string;
}

/* ── Resources Library ─────────────────────────────────────
 * Institutional knowledge layer — policies, external links, uploaded files,
 * in-app articles, training materials, downloadable forms, and a contact
 * directory. One discriminated table backs the whole Resources page.
 * Authored by supervisors (MANAGER/LEAD); employees read-only.
 */
export type ResourceKind =
  | 'POLICY'
  | 'LINK'
  | 'FILE'
  | 'ARTICLE'
  | 'TRAINING'
  | 'FORM'
  | 'CONTACT';

export type ResourceStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface Resource {
  id: string;
  orgId?: string;
  departmentId?: string;           // null/undefined => org-wide
  kind: ResourceKind;
  status: ResourceStatus;

  title: string;
  summary?: string;

  // POLICY / ARTICLE / TRAINING
  bodyMd?: string;

  // LINK / TRAINING (optional)
  url?: string;

  // FILE / FORM
  filePath?: string;               // storage object path in `resources` bucket
  fileMime?: string;
  fileSizeBytes?: number;

  // CONTACT
  contactName?: string;
  contactRole?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactPager?: string;

  tags: string[];
  pinned: boolean;

  // Forward-compat for v1.1 policy ack workflow. Not wired to UI yet.
  requiresAck: boolean;

  authorId: string;
  approvedBy?: string;

  createdAt: string;
  updatedAt?: string;
  publishedAt?: string;
  archivedAt?: string;
}

export interface ResourceView {
  id: string;
  resourceId: string;
  userId: string;
  viewedAt: string;
}


