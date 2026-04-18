
import { Employee, Shift, Callout, OnCallAssignment, BulletinPost, BulletinConfig,
  SocialConfig, SocialRoom, SocialPost } from './types';

// Switching to ESTRADA (Lead) to show Manager Dashboard features
export const CURRENT_USER_ID = 'lead-01'; 

export const MOCK_EMPLOYEES: Employee[] = [
  // TRAVELER Group
  { id: 'trav-01', name: 'DELOIS', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=dels', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY'] },
  { id: 'trav-02', name: 'JOHN A.', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=jona', skills: ['X-Ray'], primaryModality: 'CT', modalities: ['CT', 'XRAY'] },
  { id: 'trav-03', name: 'KRISST', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=kris', skills: ['X-Ray'], primaryModality: 'MRI', modalities: ['MRI'] },
  { id: 'trav-04', name: 'KEREN', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=keren', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'FLUORO'] },
  { id: 'trav-05', name: 'ARTUR', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=artur', skills: ['X-Ray'], primaryModality: 'CT', modalities: ['CT'] },
  { id: 'trav-06', name: 'MATT', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=matt', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY'] },
  { id: 'trav-07', name: 'MICHAEL', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=mike', skills: ['X-Ray'], primaryModality: 'ULTRASOUND', modalities: ['ULTRASOUND'] },
  
  // STAFF Group
  { id: 'staff-01', name: 'BARELA', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=bar', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'FLUORO'] },
  { id: 'staff-02', name: 'BARILI', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=bari', skills: ['X-Ray'], primaryModality: 'CT', modalities: ['CT', 'XRAY'] },
  { id: 'staff-03', name: 'BELTRAN', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=bel', skills: ['X-Ray'], primaryModality: 'MRI', modalities: ['MRI'] },
  { id: 'staff-04', name: 'CARDENAS', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=card', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'CT'] },
  
  // LEAD Group
  { id: 'lead-01', name: 'ESTRADA', role: 'LEAD', group: 'LEAD', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=est', skills: ['Management', 'X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'CT', 'MRI'] },
  { id: 'lead-02', name: 'SEPULVEDA', role: 'LEAD', group: 'LEAD', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=sep', skills: ['Management', 'X-Ray'], primaryModality: 'CT', modalities: ['CT', 'XRAY'] },
  { id: 'mgr-01', name: 'THOMPSON', role: 'MANAGER', group: 'MANAGEMENT', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=thomp', skills: ['Management', 'Administration'] },
  
  // CI Group
  { id: 'ci-01', name: 'SALAZAR', role: 'CI', group: 'CI', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=sal', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'FLUORO'] },
  { id: 'ci-02', name: 'CHAVEZ', role: 'CI', group: 'CI', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=cha', skills: ['X-Ray'], primaryModality: 'CT', modalities: ['CT', 'XRAY'] },
  
  // EVENING / NIGHTS
  { id: 'eve-01', name: 'BUCKELHEIDE', role: 'EMPLOYEE', group: 'EVENING', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=buck', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'CT'] },
  { id: 'night-01', name: 'LEAL', role: 'EMPLOYEE', group: 'NIGHTS', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=leal', skills: ['X-Ray'], primaryModality: 'CT', modalities: ['CT', 'XRAY'] },
  { id: 'night-02', name: 'RICKS', role: 'EMPLOYEE', group: 'NIGHTS', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=rick', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY'] },
  
  // PER DIEM
  { id: 'pd-01', name: 'JANG', role: 'PER_DIEM', group: 'PER DIEM', status: 'PT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=jang', skills: ['X-Ray'], primaryModality: 'XRAY', modalities: ['XRAY', 'FLUORO'] },
  { id: 'pd-02', name: 'SPECKERT', role: 'PER_DIEM', group: 'PER DIEM', status: 'PT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=spec', skills: ['X-Ray'], primaryModality: 'MRI', modalities: ['MRI', 'XRAY'] },

  // TRANSPORTERS
  { id: 'tp-01', name: 'REYES', role: 'EMPLOYEE', group: 'TRANSPORTER', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=reyes', skills: ['Patient Transport'], primaryModality: 'TRANSPORTER', modalities: ['TRANSPORTER'] },
  { id: 'tp-02', name: 'OKONKWO', role: 'EMPLOYEE', group: 'TRANSPORTER', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=okon', skills: ['Patient Transport'], primaryModality: 'TRANSPORTER', modalities: ['TRANSPORTER'] },
  { id: 'tp-03', name: 'NGUYEN', role: 'EMPLOYEE', group: 'TRANSPORTER', status: 'PT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=nguy', skills: ['Patient Transport'], primaryModality: 'TRANSPORTER', modalities: ['TRANSPORTER'] },
];

export const MANIFEST_START_DATE = '2026-05-18';

const generateManifestShifts = (): Shift[] => {
  const shifts: Shift[] = [];
  const startDay = new Date(MANIFEST_START_DATE + 'T00:00:00'); 
  
  const shiftTimes = ['7:30-4P', '8:30-5P', '9-5:30P', '10-6:30P', '3-11:30P', '4P-12:30A', '11-7:30A'];
  const codes = ['VSC', 'MPC', 'DTN/VMC', 'ELM/MJ', 'DTN'];

  MOCK_EMPLOYEES.forEach((emp, empIdx) => {
    for (let week = 0; week < 6; week++) {
      const daysOffInWeek = [0, 6]; 
      
      if (emp.group === 'TRAVELER' || emp.group === 'NIGHTS' || emp.group === 'PER DIEM') {
        const d1 = Math.floor(Math.random() * 7);
        let d2 = Math.floor(Math.random() * 7);
        while (d2 === d1) d2 = Math.floor(Math.random() * 7);
        daysOffInWeek[0] = d1;
        daysOffInWeek[1] = d2;
      }

      for (let day = 0; day < 7; day++) {
        const d = (week * 7) + day;
        const currentDate = new Date(startDay);
        currentDate.setDate(startDay.getDate() + d);
        const dateStr = currentDate.toISOString().split('T')[0];
        
        const shift: Partial<Shift> = {
          id: `s-${dateStr}-${emp.id}`,
          employeeId: emp.id,
          date: dateStr,
          location: 'Main Hospital',
          type: 'Day'
        };

        if (daysOffInWeek.includes(day)) {
          shift.status = 'OFF';
          shift.type = 'Special';
        } else {
          const rand = Math.random();
          const isLead = emp.role === 'LEAD';

          if (!isLead && rand < 0.05) {
            shift.status = 'VAC';
            shift.type = 'Special';
          } else if (!isLead && rand < 0.07) {
            shift.status = 'SL';
            shift.type = 'Special';
          } else if (day === 1 && week === 0) { 
            shift.status = 'HOLIDAY';
            shift.type = 'Special';
          } else {
            shift.displayTime = shiftTimes[empIdx % shiftTimes.length];
            shift.code = codes[empIdx % codes.length];
            if (emp.role === 'CI') shift.type = 'Special';
            // Determine type based on displayTime
            if (shift.displayTime.includes('3-') || shift.displayTime.includes('4P')) shift.type = 'Evening';
            else if (shift.displayTime.includes('11-')) shift.type = 'Night';
            else shift.type = 'Day';
          }
        }
        shifts.push(shift as Shift);
      }
    }
  });

  return shifts;
};

export const MOCK_SHIFTS: Shift[] = generateManifestShifts();

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ─── PickX demo data ─── */
const _today = new Date();
const _dayStr = (offset: number) => {
  const d = new Date(_today);
  d.setDate(d.getDate() + offset);
  return d.toISOString().split('T')[0];
};
const _isoAt = (offset: number, h: number, m = 0) => {
  const d = new Date(_today);
  d.setDate(d.getDate() + offset);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

// Open shifts awaiting pickup — employeeId='unassigned' means the slot is open.
// Covers FULL shifts, GIVEAWAYS (with reason), and PARTIAL coverage
// (late arrivals / early departures / emergency relief).
export const MOCK_FREE_SHIFTS: Shift[] = [
  // CURRENT_USER (lead-01 ESTRADA) has one pending claim
  { id: 'free-01', employeeId: 'unassigned', date: _dayStr(2), displayTime: '7:30-4P', code: 'VSC', location: 'Main Hospital', type: 'Day', claimedBy: 'lead-01', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  // Fully open shifts, various days / modalities / shifts
  { id: 'free-02', employeeId: 'unassigned', date: _dayStr(1), displayTime: '8:30-5P', code: 'CT', location: 'Main Hospital', type: 'Day', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  { id: 'free-03', employeeId: 'unassigned', date: _dayStr(1), displayTime: '3-11:30P', code: 'XRAY', location: 'DTN', type: 'Evening', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  // GIVEAWAYS — originally owned by a specific employee, now foregone
  { id: 'free-04', employeeId: 'unassigned', date: _dayStr(2), displayTime: '11-7:30A', code: 'XRAY', location: 'VMC', type: 'Night', coverageKind: 'GIVEAWAY', giveAwayBy: 'night-01', giveAwayReason: 'Child sick, need backup coverage.', approvalStatus: 'APPROVED' },
  { id: 'free-05', employeeId: 'unassigned', date: _dayStr(3), displayTime: '9-5:30P', code: 'MRI', location: 'Main Hospital', type: 'Day', coverageKind: 'GIVEAWAY', giveAwayBy: 'staff-03', giveAwayReason: 'Family medical appointment.', approvalStatus: 'PENDING' },
  // PARTIAL coverage — LATE (need someone to cover the start of a shift)
  { id: 'free-06', employeeId: 'unassigned', date: _dayStr(0), displayTime: '7:30-4P', code: 'CT', location: 'Main Hospital', type: 'Day', coverageKind: 'PARTIAL_LATE', partialStartTime: '07:30', partialEndTime: '10:00', giveAwayBy: 'staff-02', giveAwayReason: 'Running late — car trouble.', approvalStatus: 'APPROVED' },
  { id: 'free-07', employeeId: 'unassigned', date: _dayStr(1), displayTime: '4P-12:30A', code: 'CT', location: 'ELM', type: 'Evening', coverageKind: 'PARTIAL_LATE', partialStartTime: '16:00', partialEndTime: '18:30', giveAwayBy: 'eve-01', giveAwayReason: 'Pharmacy pickup, will arrive by 6:30PM.', approvalStatus: 'APPROVED' },
  // PARTIAL coverage — EARLY (need someone to finish a shift)
  { id: 'free-08', employeeId: 'unassigned', date: _dayStr(0), displayTime: '3-11:30P', code: 'XRAY', location: 'DTN', type: 'Evening', coverageKind: 'PARTIAL_EARLY', partialStartTime: '19:30', partialEndTime: '23:30', giveAwayBy: 'staff-04', giveAwayReason: 'Leaving early for daughter recital.', approvalStatus: 'APPROVED' },
  // EMERGENCY — full coverage needed urgently (sick call, no-show)
  { id: 'free-09', employeeId: 'unassigned', date: _dayStr(0), displayTime: '10-6:30P', code: 'US', location: 'Main Hospital', type: 'Day', coverageKind: 'EMERGENCY', giveAwayReason: 'Staff sick call — urgent coverage needed.', approvalStatus: 'APPROVED' },
  // More FULL open shifts for variety
  { id: 'free-10', employeeId: 'unassigned', date: _dayStr(4), displayTime: '7:30-4P', code: 'FLUORO', location: 'MPC', type: 'Day', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  { id: 'free-11', employeeId: 'unassigned', date: _dayStr(5), displayTime: '10-6:30P', code: 'US', location: 'Main Hospital', type: 'Day', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  { id: 'free-12', employeeId: 'unassigned', date: _dayStr(6), displayTime: '11-7:30A', code: 'CT', location: 'DTN/VMC', type: 'Night', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  { id: 'free-13', employeeId: 'unassigned', date: _dayStr(7), displayTime: '8:30-5P', code: 'XRAY', location: 'Main Hospital', type: 'Day', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
  // Another pending claim from staff-02 — shows supervisors awaiting-approval claims
  { id: 'free-14', employeeId: 'unassigned', date: _dayStr(2), displayTime: '3-11:30P', code: 'CT', location: 'Main Hospital', type: 'Evening', claimedBy: 'staff-02', coverageKind: 'FULL', approvalStatus: 'APPROVED' },
];

export const MOCK_CALLOUTS: Callout[] = [
  { id: 'co-01', employeeId: 'staff-01', type: 'SICK_CALL', date: _dayStr(0), reportedBy: 'lead-01', reportedAt: _isoAt(0, 6, 15), notes: 'Food poisoning — will return tomorrow.', coveredBy: 'trav-02' },
  { id: 'co-02', employeeId: 'eve-01', type: 'LATE_ARRIVAL', date: _dayStr(0), reportedBy: 'lead-02', reportedAt: _isoAt(0, 15, 5), notes: 'Traffic on I-10, ETA 30min late.' },
  { id: 'co-03', employeeId: 'night-02', type: 'CALLOUT', date: _dayStr(-1), reportedBy: 'lead-01', reportedAt: _isoAt(-1, 22, 30), notes: 'Family emergency.', coveredBy: 'pd-01' },
  { id: 'co-04', employeeId: 'staff-03', type: 'NO_SHOW', date: _dayStr(-2), reportedBy: 'mgr-01', reportedAt: _isoAt(-2, 9, 0), notes: 'Unreachable — HR notified.' },
  { id: 'co-05', employeeId: 'staff-04', type: 'LEFT_EARLY', date: _dayStr(-3), reportedBy: 'lead-01', reportedAt: _isoAt(-3, 14, 30), notes: 'Sick mid-shift, relieved by CI.' },
];

export const MOCK_ONCALL: OnCallAssignment[] = [
  { id: 'oc-01', employeeId: 'trav-03', modality: 'MRI', startDatetime: _isoAt(0, 19, 0), endDatetime: _isoAt(1, 7, 0), status: 'ACTIVATED', activatedAt: _isoAt(0, 21, 15), notes: 'Called in for emergency MRI at 9:15 PM.' },
  { id: 'oc-02', employeeId: 'trav-05', modality: 'CT', startDatetime: _isoAt(0, 19, 0), endDatetime: _isoAt(1, 7, 0), status: 'STANDBY', notes: 'Primary CT on-call for overnight trauma.' },
  { id: 'oc-03', employeeId: 'ci-02', modality: 'CT', startDatetime: _isoAt(1, 7, 0), endDatetime: _isoAt(1, 19, 0), status: 'STANDBY', notes: 'Weekend day coverage.' },
  { id: 'oc-04', employeeId: 'pd-02', modality: 'MRI', startDatetime: _isoAt(-1, 19, 0), endDatetime: _isoAt(0, 7, 0), status: 'RELEASED', activatedAt: _isoAt(-1, 23, 45), notes: 'Completed — stroke protocol scan.' },
  { id: 'oc-05', employeeId: 'trav-02', modality: 'XRAY', startDatetime: _isoAt(2, 19, 0), endDatetime: _isoAt(3, 7, 0), status: 'STANDBY', notes: 'Upcoming weekend night coverage.' },
];

/* ── Bulletin Board ──────────────────────────────────────── */

export const DEFAULT_BULLETIN_CONFIG: BulletinConfig = {
  bulletinEnabled: true,
  staffCanPostSocial: true,
  staffCanProposeOther: true,
  defaultAckCategories: ['SAFETY', 'ANNOUNCEMENT', 'HOSPITAL', 'SOFTWARE'],
  autoArchiveDays: 30,
  maxPinned: 3,
  allowComments: true,
  allowReactions: true,
  moderationMode: 'pre',
  preShiftDigestEnabled: true,
  phiKeywordWarning: true,
};

export const MOCK_BULLETIN_POSTS: BulletinPost[] = [
  // CRITICAL — Hospital-wide security event (top of board, pulsing)
  {
    id: 'bb-01',
    category: 'HOSPITAL',
    title: 'CODE SILVER DRILL — East Tower, 14:00 Today',
    body: 'Hospital-wide active-shooter preparedness drill on the 4th floor East Tower. Radiology will shelter in place for 15 minutes. **Do not evacuate patients from scanner rooms.** Await all-clear from Security (ext. 5555).',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'URGENT',
    priority: 'CRITICAL',
    createdAt: _isoAt(0, 7, 0),
    publishedAt: _isoAt(0, 7, 5),
    effectiveAt: _isoAt(0, 14, 0),
    expiresAt: _isoAt(0, 15, 0),
    pinUntil: _isoAt(0, 15, 30),
    requiresAck: true,
    allowComments: false,
    allowReactions: false,
    acks: [{ userId: 'lead-01', ackedAt: _isoAt(0, 7, 12) }, { userId: 'staff-01', ackedAt: _isoAt(0, 7, 30) }],
  },
  // SOFTWARE — Epic downtime (scheduled)
  {
    id: 'bb-02',
    category: 'SOFTWARE',
    title: 'Epic Hyperspace Upgrade — 02:00–04:00 Sunday',
    body: 'Epic will be fully unavailable during this window. Use **BCA downtime packets** located in the charge tech binder. PACS remains available. Paper requisitions must be reconciled by Tuesday noon.',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'SCHEDULED',
    priority: 'HIGH',
    createdAt: _isoAt(-2, 10, 0),
    publishedAt: _isoAt(-2, 10, 5),
    effectiveAt: _isoAt(3, 2, 0),
    expiresAt: _isoAt(3, 5, 0),
    requiresAck: true,
    allowComments: true,
    allowReactions: true,
    attachments: [{ name: 'Epic Downtime Procedure.pdf', url: '#', type: 'pdf' }],
    acks: [{ userId: 'lead-01', ackedAt: _isoAt(-2, 11, 0) }],
    commentCount: 4,
  },
  // SOFTWARE — PACS intermittent
  {
    id: 'bb-03',
    category: 'SOFTWARE',
    title: 'PACS Slowness — Vendor Investigating',
    body: 'Intermittent PACS image retrieval delays reported since 06:30. Vendor ticket #INC-44812 open. If scan times exceed 10 min, log to biomed and notify charge tech.',
    authorId: 'lead-01',
    authorRole: 'LEAD',
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    priority: 'HIGH',
    createdAt: _isoAt(0, 7, 15),
    publishedAt: _isoAt(0, 7, 16),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
    commentCount: 7,
    reactions: [{ userId: 'staff-01', emoji: '👀' }, { userId: 'staff-02', emoji: '👀' }, { userId: 'eve-01', emoji: '🙏' }],
  },
  // MEETING — deep-linked
  {
    id: 'bb-04',
    category: 'MEETING',
    title: 'Dept Huddle — Friday 07:30 — Protocol Changes',
    body: 'Mandatory 15-min huddle. Reviewing new IV contrast screening checklist and the revised trauma CT protocol.',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'SCHEDULED',
    priority: 'NORMAL',
    createdAt: _isoAt(-1, 15, 0),
    publishedAt: _isoAt(-1, 15, 1),
    effectiveAt: _isoAt(4, 7, 30),
    requiresAck: true,
    allowComments: true,
    allowReactions: true,
    linkedEntityType: 'MEETING',
    linkedEntityId: 'mtg-01',
    acks: [{ userId: 'lead-01', ackedAt: _isoAt(-1, 15, 30) }, { userId: 'staff-01', ackedAt: _isoAt(-1, 16, 0) }],
  },
  // SAFETY
  {
    id: 'bb-05',
    category: 'SAFETY',
    title: 'New Contrast Extravasation Protocol — Effective Now',
    body: 'Revised protocol in place. Elevate, cold compress ≤ 10 min, warm compress after. Document in Epic under "Contrast Event." Paper copy on all CT consoles.',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    priority: 'HIGH',
    createdAt: _isoAt(-3, 8, 0),
    publishedAt: _isoAt(-3, 8, 5),
    requiresAck: true,
    allowComments: true,
    allowReactions: true,
    audience: { modalities: ['CT', 'MRI', 'IR'] },
    attachments: [{ name: 'Extravasation Protocol v4.pdf', url: '#', type: 'pdf' }],
    acks: Array.from({ length: 18 }, (_, i) => ({ userId: `staff-0${(i % 5) + 1}`, ackedAt: _isoAt(-3, 9 + (i % 6), 0) })),
  },
  // EQUIPMENT (auto-generated-style)
  {
    id: 'bb-06',
    category: 'EQUIPMENT',
    title: 'CT-2 Down — Main Hospital, Room 1041',
    body: 'Tube error code E-07 reported at 05:40. Biomed on site. ETA to return: **12:00 today.** Reroute chest/abdomen to CT-1 and ER-CT. Trauma protocols to CT-1 only.',
    authorId: 'SYSTEM',
    authorRole: 'SYSTEM',
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    priority: 'HIGH',
    createdAt: _isoAt(0, 5, 45),
    publishedAt: _isoAt(0, 5, 45),
    effectiveAt: _isoAt(0, 5, 40),
    expiresAt: _isoAt(0, 12, 0),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
    linkedEntityType: 'EQUIPMENT',
    linkedEntityId: 'eq-ct-02',
    audience: { modalities: ['CT'] },
    commentCount: 3,
  },
  // ANNOUNCEMENT
  {
    id: 'bb-07',
    category: 'ANNOUNCEMENT',
    title: 'Joint Commission Survey Window Opens Monday',
    body: 'Survey window opens 04/20. Tracer methodology. Review: hand hygiene, time-outs, contrast safety, fire response codes. Binder at each workstation.',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'SCHEDULED',
    priority: 'HIGH',
    createdAt: _isoAt(-4, 10, 0),
    publishedAt: _isoAt(-4, 10, 0),
    effectiveAt: _isoAt(3, 8, 0),
    pinUntil: _isoAt(10, 17, 0),
    requiresAck: true,
    allowComments: true,
    allowReactions: true,
    acks: Array.from({ length: 11 }, (_, i) => ({ userId: `s-${i}`, ackedAt: _isoAt(-3, 10 + i, 0) })),
  },
  // HOSPITAL — transport / infra
  {
    id: 'bb-08',
    category: 'HOSPITAL',
    title: 'East Elevator Bank Out of Service — 08:00–16:00',
    body: 'Annual certification. Use West bank or freight elevator for portables and transports. Expect 5–10 min delays moving between floors.',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    priority: 'NORMAL',
    createdAt: _isoAt(-1, 14, 0),
    publishedAt: _isoAt(-1, 14, 0),
    effectiveAt: _isoAt(0, 8, 0),
    expiresAt: _isoAt(0, 16, 0),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
  },
  // OPS — coverage signal
  {
    id: 'bb-09',
    category: 'OPS',
    title: 'Heavy MRI Volume Expected Thursday — 3 Open Slots',
    body: 'Oncology follow-up batch + outpatient backlog. 3 giveaway shifts currently in PickX. Consider picking up if available.',
    authorId: 'SYSTEM',
    authorRole: 'SYSTEM',
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    priority: 'NORMAL',
    createdAt: _isoAt(0, 6, 0),
    publishedAt: _isoAt(0, 6, 0),
    effectiveAt: _isoAt(2, 7, 0),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
    audience: { modalities: ['MRI'] },
    reactions: [{ userId: 'staff-02', emoji: '🙏' }],
  },
  // EDUCATION
  {
    id: 'bb-10',
    category: 'EDUCATION',
    title: 'Lunch & Learn Wed 12:00 — New MRI Safety Guidelines',
    body: '1.0 CEU. Pizza provided. RSVP via Meetings page.',
    authorId: 'lead-02',
    authorRole: 'LEAD',
    status: 'PUBLISHED',
    boardStatus: 'SCHEDULED',
    priority: 'LOW',
    createdAt: _isoAt(-2, 11, 0),
    publishedAt: _isoAt(-2, 11, 0),
    effectiveAt: _isoAt(2, 12, 0),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
    linkedEntityType: 'MEETING',
    linkedEntityId: 'mtg-02',
    reactions: [{ userId: 'staff-01', emoji: '🎉' }, { userId: 'staff-03', emoji: '❤️' }],
  },
  // KUDOS
  {
    id: 'bb-11',
    category: 'KUDOS',
    title: 'Shout-out to Night Team — Trauma Save Monday 02:15',
    body: 'Exceptional response on the MVC polytrauma — CT-pan-scan completed in 11 minutes door-to-read. Thank you **Robinson, Martinez, and Kim**.',
    authorId: 'mgr-01',
    authorRole: 'MANAGER',
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    priority: 'LOW',
    createdAt: _isoAt(-1, 9, 0),
    publishedAt: _isoAt(-1, 9, 0),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
    reactions: [{ userId: 'staff-01', emoji: '👍' }, { userId: 'staff-02', emoji: '🎉' }, { userId: 'staff-03', emoji: '❤️' }, { userId: 'lead-01', emoji: '👍' }, { userId: 'eve-01', emoji: '🙏' }],
  },
  // SOCIAL
  {
    id: 'bb-12',
    category: 'SOCIAL',
    title: 'Potluck Friday — Break Room 12:00',
    body: 'Sign-up sheet on break room fridge. Bring a dish, a story, or both.',
    authorId: 'staff-01',
    authorRole: 'EMPLOYEE',
    status: 'PUBLISHED',
    boardStatus: 'SCHEDULED',
    priority: 'LOW',
    createdAt: _isoAt(-1, 12, 0),
    publishedAt: _isoAt(-1, 12, 0),
    effectiveAt: _isoAt(4, 12, 0),
    requiresAck: false,
    allowComments: true,
    allowReactions: true,
    reactions: [{ userId: 'staff-02', emoji: '🎉' }, { userId: 'staff-03', emoji: '❤️' }],
  },
  // SOFTWARE — completed/cleared (shows CLEARED status on board)
  {
    id: 'bb-13',
    category: 'SOFTWARE',
    title: 'RIS Slowness — RESOLVED',
    body: 'Issue resolved 09:42. Vendor confirmed database index rebuild complete. Normal operation restored.',
    authorId: 'SYSTEM',
    authorRole: 'SYSTEM',
    status: 'PUBLISHED',
    boardStatus: 'CLEARED',
    priority: 'LOW',
    createdAt: _isoAt(0, 8, 0),
    publishedAt: _isoAt(0, 8, 0),
    updatedAt: _isoAt(0, 9, 42),
    expiresAt: _isoAt(1, 9, 42),
    requiresAck: false,
    allowComments: false,
    allowReactions: true,
    reactions: [{ userId: 'staff-01', emoji: '🙏' }, { userId: 'lead-01', emoji: '👍' }],
  },
];

/* ── Social Lounge ───────────────────────────────────────── */

export const DEFAULT_SOCIAL_CONFIG: SocialConfig = {
  socialEnabled: true,
  autoPostBirthdays: true,
  autoPostAnniversaries: true,
  autoPostWelcome: true,
  retentionDays: 90,
  quietHoursStart: '20:00',
  quietHoursEnd: '06:00',
  profanityWarning: true,
  phiHardBlock: true,
  allowGifs: true,
  allowImages: true,
  allowPolls: true,
  kudosCrossPostToBulletin: true,
};

export const MOCK_SOCIAL_ROOMS: SocialRoom[] = [
  // Department-wide lobby (feed)
  { id: 'room-lobby-rad', type: 'LOBBY', name: 'Radiology Lobby', departmentId: 'Radiology',
    description: 'Dept-wide social feed. Kudos, potlucks, birthdays, and off-topic.',
    retentionDays: 90, quietHoursStart: '20:00', quietHoursEnd: '06:00',
    createdAt: _isoAt(-60, 8, 0) },

  // Modality lounges (chat)
  { id: 'room-lounge-ct', type: 'LOUNGE', name: 'CT Lounge', modality: 'CT', departmentId: 'Radiology',
    description: 'CT team banter. Protocols-in-the-wild belong in #protocols on BB.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
  { id: 'room-lounge-mri', type: 'LOUNGE', name: 'MRI Lounge', modality: 'MRI', departmentId: 'Radiology',
    description: 'Magnets, music, memes.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
  { id: 'room-lounge-xray', type: 'LOUNGE', name: 'X-Ray Lounge', modality: 'XRAY', departmentId: 'Radiology',
    description: 'Gen-rad crew.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
  { id: 'room-lounge-us', type: 'LOUNGE', name: 'Ultrasound Lounge', modality: 'ULTRASOUND', departmentId: 'Radiology',
    description: 'Sono squad.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
  { id: 'room-lounge-ir', type: 'LOUNGE', name: 'IR Lounge', modality: 'IR', departmentId: 'Radiology',
    description: 'Interventional team.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
  { id: 'room-lounge-transport', type: 'LOUNGE', name: 'Transporter Lounge', modality: 'TRANSPORTER', departmentId: 'Radiology',
    description: 'Patient transport crew.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },

  // Shift crews (chat)
  { id: 'room-crew-night', type: 'CREW', name: 'Night Crew', shiftPattern: 'NIGHT', departmentId: 'Radiology',
    description: 'For everyone working nights. Auto-joined based on shift pattern.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
  { id: 'room-crew-weekend', type: 'CREW', name: 'Weekend Warriors', shiftPattern: 'WEEKEND', departmentId: 'Radiology',
    description: 'Sat/Sun shift family.',
    retentionDays: 90, createdAt: _isoAt(-60, 8, 0) },
];

export const MOCK_SOCIAL_POSTS: SocialPost[] = [
  // ── LOBBY feed: threaded posts ──────────────────────────────
  {
    id: 'sp-01', roomId: 'room-lobby-rad', authorId: 'SYSTEM', kind: 'AUTO',
    body: "🎂 Happy Birthday, ESTRADA! Wishing you a great one.",
    payload: { kind: 'BIRTHDAY', subjectUserId: 'lead-01' },
    createdAt: _isoAt(0, 7, 0),
    reactions: [
      { postId: 'sp-01', userId: 'staff-01', emoji: '🎉', createdAt: _isoAt(0, 7, 5) },
      { postId: 'sp-01', userId: 'staff-02', emoji: '❤️', createdAt: _isoAt(0, 7, 12) },
      { postId: 'sp-01', userId: 'ci-01', emoji: '🎉', createdAt: _isoAt(0, 7, 20) },
    ],
    replyCount: 2,
  },
  {
    id: 'sp-01-r1', roomId: 'room-lobby-rad', parentPostId: 'sp-01',
    authorId: 'staff-01', kind: 'TEXT', body: 'Happy birthday boss! 🎂',
    createdAt: _isoAt(0, 7, 15),
  },
  {
    id: 'sp-01-r2', roomId: 'room-lobby-rad', parentPostId: 'sp-01',
    authorId: 'ci-02', kind: 'TEXT', body: 'Cake in the break room at 10!',
    createdAt: _isoAt(0, 7, 30),
  },

  {
    id: 'sp-02', roomId: 'room-lobby-rad', authorId: 'staff-02', kind: 'KUDOS',
    body: 'Huge shout-out to the night crew for pulling us through the trauma rush last night. 🙌',
    payload: { recipientId: 'night-01', recipientName: 'LEAL', note: 'Handled 12 trauma CTs solo.', crossPostBulletinId: 'bb-11' },
    mentions: ['night-01'],
    createdAt: _isoAt(-1, 9, 15),
    reactions: [
      { postId: 'sp-02', userId: 'lead-01', emoji: '🔥', createdAt: _isoAt(-1, 9, 20) },
      { postId: 'sp-02', userId: 'lead-02', emoji: '💯', createdAt: _isoAt(-1, 9, 25) },
    ],
    replyCount: 0,
  },

  {
    id: 'sp-03', roomId: 'room-lobby-rad', authorId: 'staff-03', kind: 'POLL',
    body: 'What should we do for the Friday potluck?',
    payload: {
      question: 'Pick a theme — multi-select',
      allowMultiple: true,
      closesAt: _isoAt(3, 17, 0),
      options: [
        { id: 'o1', label: 'Taco bar 🌮', voteUserIds: ['staff-01', 'ci-01', 'pd-01'] },
        { id: 'o2', label: 'BBQ cookout 🍖', voteUserIds: ['lead-01', 'staff-04'] },
        { id: 'o3', label: 'International spread 🌍', voteUserIds: ['trav-02', 'trav-04', 'ci-02'] },
        { id: 'o4', label: 'Breakfast-for-dinner 🥞', voteUserIds: ['night-01'] },
      ],
    },
    createdAt: _isoAt(-2, 11, 0),
    replyCount: 3,
  },

  {
    id: 'sp-04', roomId: 'room-lobby-rad', authorId: 'SYSTEM', kind: 'AUTO',
    body: "👋 Welcome to the team, REYES! Glad to have you on the transporter crew.",
    payload: { kind: 'WELCOME', subjectUserId: 'tp-01' },
    createdAt: _isoAt(-3, 8, 0),
    reactions: [
      { postId: 'sp-04', userId: 'lead-01', emoji: '🎉', createdAt: _isoAt(-3, 8, 5) },
      { postId: 'sp-04', userId: 'staff-01', emoji: '👋' as never, createdAt: _isoAt(-3, 8, 10) },
    ],
    replyCount: 1,
  },

  // ── CT LOUNGE: chat stream ──────────────────────────────────
  {
    id: 'sp-ct-1', roomId: 'room-lounge-ct', authorId: 'staff-02', kind: 'TEXT',
    body: 'Who wants a coffee run? Heading to the lobby café.',
    createdAt: _isoAt(0, 9, 5),
  },
  {
    id: 'sp-ct-2', roomId: 'room-lounge-ct', authorId: 'trav-02', kind: 'TEXT',
    body: 'Oat latte please 🙏',
    createdAt: _isoAt(0, 9, 7),
    reactions: [{ postId: 'sp-ct-2', userId: 'staff-02', emoji: '👍', createdAt: _isoAt(0, 9, 8) }],
  },
  {
    id: 'sp-ct-3', roomId: 'room-lounge-ct', authorId: 'ci-02', kind: 'TEXT',
    body: 'Can someone cover my room for 10 min? Bathroom emergency.',
    createdAt: _isoAt(0, 10, 22),
  },
  {
    id: 'sp-ct-4', roomId: 'room-lounge-ct', authorId: 'staff-04', kind: 'TEXT',
    body: "On it. Room 2?",
    createdAt: _isoAt(0, 10, 23),
  },
  {
    id: 'sp-ct-5', roomId: 'room-lounge-ct', authorId: 'ci-02', kind: 'TEXT',
    body: 'Yes, thanks!! 🙌',
    createdAt: _isoAt(0, 10, 24),
    reactions: [{ postId: 'sp-ct-5', userId: 'staff-04', emoji: '🙏', createdAt: _isoAt(0, 10, 25) }],
  },

  // ── MRI LOUNGE ──────────────────────────────────────────────
  {
    id: 'sp-mri-1', roomId: 'room-lounge-mri', authorId: 'staff-03', kind: 'GIF',
    body: 'When the patient asks if the magnet is always on 🧲',
    payload: { url: 'https://media.tenor.com/example-magnet.gif', provider: 'tenor', altText: 'magnet meme' },
    createdAt: _isoAt(0, 8, 30),
    reactions: [
      { postId: 'sp-mri-1', userId: 'trav-03', emoji: '😂', createdAt: _isoAt(0, 8, 31) },
      { postId: 'sp-mri-1', userId: 'pd-02', emoji: '😂', createdAt: _isoAt(0, 8, 35) },
    ],
  },

  // ── TRANSPORTER LOUNGE ──────────────────────────────────────
  {
    id: 'sp-tp-1', roomId: 'room-lounge-transport', authorId: 'tp-01', kind: 'TEXT',
    body: 'Welcome all! New here — who runs the afternoon route on Tues/Thurs?',
    createdAt: _isoAt(-3, 9, 0),
  },
  {
    id: 'sp-tp-2', roomId: 'room-lounge-transport', authorId: 'tp-02', kind: 'TEXT',
    body: 'Welcome! I do — pair up with me this week and I\'ll show you the shortcuts.',
    createdAt: _isoAt(-3, 9, 3),
    reactions: [{ postId: 'sp-tp-2', userId: 'tp-01', emoji: '🙏', createdAt: _isoAt(-3, 9, 4) }],
  },

  // ── NIGHT CREW ──────────────────────────────────────────────
  {
    id: 'sp-nc-1', roomId: 'room-crew-night', authorId: 'night-01', kind: 'TEXT',
    body: 'Coffee is on in the lounge ☕ bring the night energy.',
    createdAt: _isoAt(0, 22, 15),
    reactions: [{ postId: 'sp-nc-1', userId: 'night-02', emoji: '🔥', createdAt: _isoAt(0, 22, 16) }],
  },
  {
    id: 'sp-nc-2', roomId: 'room-crew-night', authorId: 'night-02', kind: 'TEXT',
    body: 'Who is on break at 02:00? Let\'s sync so we\'re not both out.',
    createdAt: _isoAt(0, 23, 40),
  },
];

/* Stable export that pages map modality → label/icon/color uniformly.
   `dot` is a solid hex for the inline avatar indicator; `chipBg`/`chipText`
   are Tailwind classes for the optional tag-style chip. Colors are chosen
   to be distinguishable at a glance even with red-green color blindness.
*/
export const MODALITY_DISPLAY: Record<import('./types').Modality, {
  label: string; icon: string; dot: string; chipBg: string; chipText: string;
}> = {
  XRAY:        { label: 'X-Ray',       icon: 'fa-x-ray',        dot: '#6366f1', chipBg: 'bg-indigo-100',  chipText: 'text-indigo-800'  }, // indigo
  CT:          { label: 'CT',          icon: 'fa-brain',        dot: '#0ea5e9', chipBg: 'bg-sky-100',     chipText: 'text-sky-800'     }, // sky
  MRI:         { label: 'MRI',         icon: 'fa-magnet',       dot: '#a855f7', chipBg: 'bg-purple-100',  chipText: 'text-purple-800'  }, // purple
  ULTRASOUND:  { label: 'Ultrasound',  icon: 'fa-wave-square',  dot: '#14b8a6', chipBg: 'bg-teal-100',    chipText: 'text-teal-800'    }, // teal
  NUC_MED:     { label: 'Nuclear Med', icon: 'fa-atom',         dot: '#eab308', chipBg: 'bg-yellow-100',  chipText: 'text-yellow-800'  }, // yellow
  CATH_LAB:    { label: 'Cath Lab',    icon: 'fa-heart-pulse',  dot: '#e11d48', chipBg: 'bg-rose-100',    chipText: 'text-rose-800'    }, // rose
  IR:          { label: 'IR',          icon: 'fa-syringe',      dot: '#ea580c', chipBg: 'bg-orange-100',  chipText: 'text-orange-800'  }, // orange
  MAMMOGRAPHY: { label: 'Mammography', icon: 'fa-ribbon',       dot: '#ec4899', chipBg: 'bg-pink-100',    chipText: 'text-pink-800'    }, // pink
  DEXA:        { label: 'DEXA',        icon: 'fa-bone',         dot: '#78716c', chipBg: 'bg-stone-200',   chipText: 'text-stone-800'   }, // stone
  FLUORO:      { label: 'Fluoro',      icon: 'fa-bolt',         dot: '#84cc16', chipBg: 'bg-lime-100',    chipText: 'text-lime-800'    }, // lime
  GENERAL:     { label: 'General',     icon: 'fa-hospital',     dot: '#64748b', chipBg: 'bg-slate-200',   chipText: 'text-slate-800'   }, // slate
  TRANSPORTER: { label: 'Transporter', icon: 'fa-dolly',        dot: '#16a34a', chipBg: 'bg-green-100',   chipText: 'text-green-800'   }, // green
};
