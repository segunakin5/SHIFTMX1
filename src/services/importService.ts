/**
 * CSV Import Service
 *
 * Handles parsing, column mapping, validation, and upserting of
 * roster (employees) and schedule (shifts) CSV files into Supabase.
 */
import Papa from 'papaparse';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ImportMode = 'roster' | 'schedule';
export type ImportStatus = 'idle' | 'parsing' | 'mapping' | 'previewing' | 'importing' | 'done' | 'error';

/** A single column mapping: CSV header → ShiftMX field */
export interface ColumnMapping {
  csvColumn: string;
  shiftMxField: string;
}

/** Saved mapping template for a source system */
export interface MappingTemplate {
  sourceSystem: string;
  mode: ImportMode;
  mappings: ColumnMapping[];
  savedAt: string;
}

/** Validation error on a single row */
export interface RowError {
  row: number;
  field: string;
  message: string;
}

/** Import result summary */
export interface ImportResult {
  totalRows: number;
  imported: number;
  skipped: number;
  errors: RowError[];
}

// ── Target Fields ─────────────────────────────────────────────────────────────

export const ROSTER_FIELDS = [
  { key: 'id', label: 'Employee ID', required: true },
  { key: 'name', label: 'Name', required: true },
  { key: 'email', label: 'Email', required: true },
  { key: 'role', label: 'Role (EMPLOYEE/LEAD/MANAGER/CI/TRAVELER/PER_DIEM)', required: false },
  { key: 'group_name', label: 'Group (STAFF/TRAVELER/LEAD/etc.)', required: false },
  { key: 'department', label: 'Department', required: false },
  { key: 'employment_status', label: 'Status (FT/PT/CONTRACT)', required: false },
  { key: 'skills', label: 'Skills (comma-separated)', required: false },
] as const;

export const SCHEDULE_FIELDS = [
  { key: 'external_id', label: 'Shift ID (from source system)', required: true },
  { key: 'employee_id', label: 'Employee ID', required: true },
  { key: 'date', label: 'Date (YYYY-MM-DD)', required: true },
  { key: 'start_time', label: 'Start Time (HH:MM)', required: false },
  { key: 'end_time', label: 'End Time (HH:MM)', required: false },
  { key: 'display_time', label: 'Display Time (e.g. 7:30-4P)', required: false },
  { key: 'code', label: 'Shift Code (VSC, MPC, etc.)', required: false },
  { key: 'type', label: 'Type (Morning/Day/Evening/Night/Special)', required: false },
  { key: 'status', label: 'Status (OFF/VAC/SL/HOLIDAY/etc.)', required: false },
  { key: 'location', label: 'Location', required: false },
  { key: 'department', label: 'Department / Unit', required: false },
  { key: 'pay_code', label: 'Pay Code (REG/OT/HOL)', required: false },
  { key: 'duration_hours', label: 'Duration (hours)', required: false },
  { key: 'notes', label: 'Notes', required: false },
] as const;

// ── CSV Parsing ───────────────────────────────────────────────────────────────

export function parseCSV(file: File): Promise<{ headers: string[]; rows: Record<string, string>[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h: string) => h.trim(),
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          reject(new Error(`CSV parse error: ${results.errors[0].message}`));
          return;
        }
        const headers = results.meta.fields || [];
        resolve({ headers, rows: results.data });
      },
      error: (err: Error) => reject(err),
    });
  });
}

// ── Auto-Mapping ──────────────────────────────────────────────────────────────

/** Attempt to auto-map CSV headers to ShiftMX fields based on name similarity */
export function autoMap(
  csvHeaders: string[],
  mode: ImportMode
): ColumnMapping[] {
  const targetFields = mode === 'roster' ? ROSTER_FIELDS : SCHEDULE_FIELDS;
  const mappings: ColumnMapping[] = [];

  // Normalize for matching
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Common aliases for each field
  const aliases: Record<string, string[]> = {
    // Roster
    id: ['employeeid', 'empid', 'id', 'staffid', 'personnelid', 'workerid'],
    name: ['name', 'fullname', 'employeename', 'empname', 'staffname', 'lastname', 'worker'],
    email: ['email', 'emailaddress', 'mail', 'workemail'],
    role: ['role', 'jobrole', 'position', 'title', 'jobtitle'],
    group_name: ['group', 'groupname', 'team', 'unit', 'crew', 'orglevel'],
    department: ['department', 'dept', 'division', 'orglevel4', 'costcenter'],
    employment_status: ['status', 'employmentstatus', 'empstatus', 'emptype', 'payclass'],
    skills: ['skills', 'certifications', 'qualifications', 'competencies'],
    // Schedule
    external_id: ['shiftid', 'id', 'scheduleentryid', 'timecardid', 'recordid', 'entryid'],
    employee_id: ['employeeid', 'empid', 'staffid', 'workerid', 'personnelid', 'personnelnumber'],
    date: ['date', 'shiftdate', 'workdate', 'scheduledate', 'startdate'],
    start_time: ['starttime', 'start', 'clockin', 'intime', 'begin', 'from'],
    end_time: ['endtime', 'end', 'clockout', 'outtime', 'finish', 'to'],
    display_time: ['displaytime', 'timerange', 'hours', 'shift', 'scheduledshift'],
    code: ['code', 'shiftcode', 'jobcode', 'taskcode', 'assignment', 'activity'],
    type: ['type', 'shifttype', 'category', 'scheduletype'],
    status: ['status', 'absencecode', 'leavetype', 'paycodetype'],
    location: ['location', 'site', 'facility', 'building', 'room', 'workplace'],
    pay_code: ['paycode', 'payrule', 'wagecode', 'earningscode', 'paytype'],
    duration_hours: ['duration', 'hours', 'totalhours', 'scheduledhours', 'workhours'],
    notes: ['notes', 'comments', 'remarks', 'description', 'memo'],
  };

  for (const field of targetFields) {
    const fieldAliases = aliases[field.key] || [normalize(field.key)];
    const matched = csvHeaders.find((h) => {
      const norm = normalize(h);
      return fieldAliases.some((a) => norm === a || norm.includes(a) || a.includes(norm));
    });
    if (matched) {
      mappings.push({ csvColumn: matched, shiftMxField: field.key });
    }
  }

  return mappings;
}

// ── Validation ────────────────────────────────────────────────────────────────

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{1,2}:\d{2}(:\d{2})?$/;
const VALID_ROLES = ['EMPLOYEE', 'MANAGER', 'LEAD', 'CI', 'TRAVELER', 'PER_DIEM'];
const VALID_STATUSES = ['FT', 'PT', 'CONTRACT'];
const VALID_SHIFT_TYPES = ['Morning', 'Day', 'Evening', 'Night', 'Special'];

export function validateRow(
  row: Record<string, string>,
  mappings: ColumnMapping[],
  mode: ImportMode,
  rowIndex: number
): RowError[] {
  const errors: RowError[] = [];
  const get = (field: string) => {
    const m = mappings.find((m) => m.shiftMxField === field);
    return m ? (row[m.csvColumn] || '').trim() : '';
  };

  if (mode === 'roster') {
    if (!get('id')) errors.push({ row: rowIndex, field: 'id', message: 'Employee ID is required' });
    if (!get('name')) errors.push({ row: rowIndex, field: 'name', message: 'Name is required' });
    if (!get('email')) errors.push({ row: rowIndex, field: 'email', message: 'Email is required' });
    const role = get('role');
    if (role && !VALID_ROLES.includes(role.toUpperCase())) {
      errors.push({ row: rowIndex, field: 'role', message: `Invalid role: ${role}` });
    }
    const status = get('employment_status');
    if (status && !VALID_STATUSES.includes(status.toUpperCase())) {
      errors.push({ row: rowIndex, field: 'employment_status', message: `Invalid status: ${status}` });
    }
  } else {
    if (!get('external_id')) errors.push({ row: rowIndex, field: 'external_id', message: 'Shift ID is required for dedup' });
    if (!get('employee_id')) errors.push({ row: rowIndex, field: 'employee_id', message: 'Employee ID is required' });
    const date = get('date');
    if (!date) {
      errors.push({ row: rowIndex, field: 'date', message: 'Date is required' });
    } else if (!DATE_RE.test(date)) {
      errors.push({ row: rowIndex, field: 'date', message: `Invalid date format: ${date} (expected YYYY-MM-DD)` });
    }
    const startTime = get('start_time');
    if (startTime && !TIME_RE.test(startTime)) {
      errors.push({ row: rowIndex, field: 'start_time', message: `Invalid time: ${startTime}` });
    }
    const shiftType = get('type');
    if (shiftType && !VALID_SHIFT_TYPES.includes(shiftType)) {
      errors.push({ row: rowIndex, field: 'type', message: `Invalid type: ${shiftType}` });
    }
  }

  return errors;
}

// ── Transform Row ─────────────────────────────────────────────────────────────

function applyMappings(
  row: Record<string, string>,
  mappings: ColumnMapping[]
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const m of mappings) {
    const val = (row[m.csvColumn] || '').trim();
    if (val) result[m.shiftMxField] = val;
  }
  return result;
}

// ── Import: Roster ────────────────────────────────────────────────────────────

export async function importRoster(
  rows: Record<string, string>[],
  mappings: ColumnMapping[],
  department: string
): Promise<ImportResult> {
  const result: ImportResult = { totalRows: rows.length, imported: 0, skipped: 0, errors: [] };

  // Validate all rows first
  for (let i = 0; i < rows.length; i++) {
    const errs = validateRow(rows[i], mappings, 'roster', i + 1);
    result.errors.push(...errs);
  }

  if (result.errors.length > 0) {
    result.skipped = rows.length;
    return result;
  }

  // Build upsert payload
  const payload = rows.map((row) => {
    const mapped = applyMappings(row, mappings);
    return {
      id: mapped.id,
      name: mapped.name.toUpperCase(),
      email: mapped.email.toLowerCase(),
      role: (mapped.role || 'EMPLOYEE').toUpperCase() as 'EMPLOYEE',
      group_name: mapped.group_name || 'STAFF',
      department: mapped.department || department,
      skills: mapped.skills ? mapped.skills.split(',').map((s) => s.trim()) : ['X-Ray'],
      employment_status: (mapped.employment_status || 'FT').toUpperCase() as 'FT',
      avatar_url: `https://i.pravatar.cc/150?u=${mapped.id}`,
    };
  });

  const { error } = await supabase
    .from('employees')
    .upsert(payload, { onConflict: 'id' });

  if (error) {
    result.errors.push({ row: 0, field: '', message: `Database error: ${error.message}` });
    result.skipped = rows.length;
  } else {
    result.imported = rows.length;
  }

  return result;
}

// ── Import: Schedule ──────────────────────────────────────────────────────────

export async function importSchedule(
  rows: Record<string, string>[],
  mappings: ColumnMapping[],
  sourceSystem: string
): Promise<ImportResult> {
  const result: ImportResult = { totalRows: rows.length, imported: 0, skipped: 0, errors: [] };

  // Validate all rows first
  for (let i = 0; i < rows.length; i++) {
    const errs = validateRow(rows[i], mappings, 'schedule', i + 1);
    result.errors.push(...errs);
  }

  if (result.errors.length > 0) {
    result.skipped = rows.length;
    return result;
  }

  // Build upsert payload — batch in chunks of 500
  const BATCH_SIZE = 500;
  const allMapped = rows.map((row) => {
    const m = applyMappings(row, mappings);
    return {
      id: `${sourceSystem}-${m.external_id}`,
      employee_id: m.employee_id,
      date: m.date,
      start_time: m.start_time || null,
      end_time: m.end_time || null,
      display_time: m.display_time || null,
      code: m.code || null,
      type: m.type || 'Day',
      status: m.status || null,
      location: m.location || 'Main Hospital',
      department: m.department || null,
      pay_code: m.pay_code || null,
      duration_hours: m.duration_hours ? parseFloat(m.duration_hours) : null,
      notes: m.notes || null,
      availability_status: 'NONE' as const,
      source_system: sourceSystem,
      external_id: m.external_id,
      imported_at: new Date().toISOString(),
    };
  });

  for (let i = 0; i < allMapped.length; i += BATCH_SIZE) {
    const batch = allMapped.slice(i, i + BATCH_SIZE);

    const { error } = await supabase
      .from('shifts')
      .upsert(batch, { onConflict: 'id' });

    if (error) {
      result.errors.push({
        row: i + 1,
        field: '',
        message: `Batch ${Math.floor(i / BATCH_SIZE) + 1} failed: ${error.message}`,
      });
      result.skipped += batch.length;
    } else {
      result.imported += batch.length;
    }
  }

  return result;
}

// ── Mapping Templates (localStorage) ─────────────────────────────────────────

const MAPPING_STORAGE_KEY = 'shiftmx_import_mappings';

export function saveMappingTemplate(template: MappingTemplate): void {
  const existing = loadMappingTemplates();
  const key = `${template.sourceSystem}:${template.mode}`;
  const updated = existing.filter((t) => `${t.sourceSystem}:${t.mode}` !== key);
  updated.push({ ...template, savedAt: new Date().toISOString() });
  localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify(updated));
}

export function loadMappingTemplates(): MappingTemplate[] {
  try {
    const raw = localStorage.getItem(MAPPING_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function findMappingTemplate(sourceSystem: string, mode: ImportMode): MappingTemplate | undefined {
  return loadMappingTemplates().find(
    (t) => t.sourceSystem === sourceSystem && t.mode === mode
  );
}
