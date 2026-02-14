/**
 * Import Service Tests
 *
 * Tests CSV parsing, auto-mapping, validation, roster/schedule import,
 * and localStorage mapping templates.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  autoMap,
  validateRow,
  ROSTER_FIELDS,
  SCHEDULE_FIELDS,
  saveMappingTemplate,
  loadMappingTemplates,
  findMappingTemplate,
  type ColumnMapping,
  type MappingTemplate,
} from '../services/importService';

/* ── LocalStorage Stub ──────────────────────────────────────────── */

const store: Record<string, string> = {};

const localStorageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, val: string) => { store[key] = val; }),
  removeItem: vi.fn((key: string) => { delete store[key]; }),
  clear: vi.fn(() => { Object.keys(store).forEach(k => delete store[k]); }),
  length: 0,
  key: vi.fn(() => null),
};

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });
  localStorageMock.clear();
  vi.clearAllMocks();
});

/* ══════════════════════════════════════════════════════════════════
 *  Field Definitions
 * ══════════════════════════════════════════════════════════════════ */

describe('ROSTER_FIELDS', () => {
  it('has id, name, email as required', () => {
    const required = ROSTER_FIELDS.filter(f => f.required);
    const keys = required.map(f => f.key);
    expect(keys).toContain('id');
    expect(keys).toContain('name');
    expect(keys).toContain('email');
  });

  it('contains all expected fields', () => {
    expect(ROSTER_FIELDS.length).toBeGreaterThanOrEqual(6);
  });
});

describe('SCHEDULE_FIELDS', () => {
  it('has external_id, employee_id, date as required', () => {
    const required = SCHEDULE_FIELDS.filter(f => f.required);
    const keys = required.map(f => f.key);
    expect(keys).toContain('external_id');
    expect(keys).toContain('employee_id');
    expect(keys).toContain('date');
  });

  it('contains all expected fields', () => {
    expect(SCHEDULE_FIELDS.length).toBeGreaterThanOrEqual(10);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Auto-Mapping
 * ══════════════════════════════════════════════════════════════════ */

describe('autoMap', () => {
  it('maps standard roster headers correctly', () => {
    const headers = ['Employee ID', 'Full Name', 'Email Address', 'Role', 'Department'];
    const result = autoMap(headers, 'roster');

    expect(result.find(m => m.shiftMxField === 'id')).toBeDefined();
    expect(result.find(m => m.shiftMxField === 'name')).toBeDefined();
    expect(result.find(m => m.shiftMxField === 'email')).toBeDefined();
  });

  it('maps schedule headers correctly', () => {
    const headers = ['Shift ID', 'Emp ID', 'Date', 'Start Time', 'End Time', 'Location'];
    const result = autoMap(headers, 'schedule');

    expect(result.find(m => m.shiftMxField === 'external_id')).toBeDefined();
    expect(result.find(m => m.shiftMxField === 'employee_id')).toBeDefined();
    expect(result.find(m => m.shiftMxField === 'date')).toBeDefined();
  });

  it('handles Kronos-style aliases', () => {
    const headers = ['Personnel ID', 'Worker', 'Work Email', 'Pay Class', 'Org Level 4'];
    const result = autoMap(headers, 'roster');

    // personnelid maps to id
    expect(result.find(m => m.shiftMxField === 'id')).toBeDefined();
    // workemail maps to email
    expect(result.find(m => m.shiftMxField === 'email')).toBeDefined();
  });

  it('returns empty array for completely unrecognized headers', () => {
    const headers = ['X-ZULU-1', 'FOOBAR', 'BAZZLE'];
    const result = autoMap(headers, 'roster');

    // Should not map any
    expect(result.length).toBe(0);
  });

  it('handles mixed case and special characters in headers', () => {
    const headers = ['  Employee_ID  ', 'FULL-NAME', 'email-address'];
    const result = autoMap(headers, 'roster');

    // Should still find matches after normalization
    expect(result.length).toBeGreaterThan(0);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Roster Validation
 * ══════════════════════════════════════════════════════════════════ */

describe('validateRow (roster)', () => {
  const rosterMappings: ColumnMapping[] = [
    { csvColumn: 'id', shiftMxField: 'id' },
    { csvColumn: 'name', shiftMxField: 'name' },
    { csvColumn: 'email', shiftMxField: 'email' },
    { csvColumn: 'role', shiftMxField: 'role' },
    { csvColumn: 'status', shiftMxField: 'employment_status' },
  ];

  it('passes valid roster row', () => {
    const row = { id: 'EMP-001', name: 'Jane Doe', email: 'jane@test.com', role: 'EMPLOYEE', status: 'FT' };
    const errors = validateRow(row, rosterMappings, 'roster', 1);
    expect(errors).toHaveLength(0);
  });

  it('requires id, name, email', () => {
    const row = { id: '', name: '', email: '', role: '', status: '' };
    const errors = validateRow(row, rosterMappings, 'roster', 1);
    expect(errors.length).toBe(3);
    expect(errors.map(e => e.field)).toContain('id');
    expect(errors.map(e => e.field)).toContain('name');
    expect(errors.map(e => e.field)).toContain('email');
  });

  it('rejects invalid role', () => {
    const row = { id: 'EMP-001', name: 'Jane', email: 'jane@test.com', role: 'INVALID', status: '' };
    const errors = validateRow(row, rosterMappings, 'roster', 1);
    expect(errors.length).toBe(1);
    expect(errors[0].field).toBe('role');
  });

  it('accepts all valid roles', () => {
    for (const role of ['EMPLOYEE', 'MANAGER', 'LEAD', 'CI', 'TRAVELER', 'PER_DIEM']) {
      const row = { id: 'EMP-001', name: 'Test', email: 't@t.com', role, status: '' };
      const errors = validateRow(row, rosterMappings, 'roster', 1);
      const roleErrors = errors.filter(e => e.field === 'role');
      expect(roleErrors).toHaveLength(0);
    }
  });

  it('rejects invalid employment status', () => {
    const row = { id: 'EMP-001', name: 'Test', email: 't@t.com', role: '', status: 'BADSTATUS' };
    const errors = validateRow(row, rosterMappings, 'roster', 1);
    expect(errors.length).toBe(1);
    expect(errors[0].field).toBe('employment_status');
  });

  it('accepts all valid employment statuses', () => {
    for (const s of ['FT', 'PT', 'CONTRACT']) {
      const row = { id: 'EMP-001', name: 'Test', email: 't@t.com', role: '', status: s };
      const errors = validateRow(row, rosterMappings, 'roster', 1);
      expect(errors).toHaveLength(0);
    }
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Schedule Validation
 * ══════════════════════════════════════════════════════════════════ */

describe('validateRow (schedule)', () => {
  const scheduleMappings: ColumnMapping[] = [
    { csvColumn: 'shiftId', shiftMxField: 'external_id' },
    { csvColumn: 'empId', shiftMxField: 'employee_id' },
    { csvColumn: 'date', shiftMxField: 'date' },
    { csvColumn: 'start', shiftMxField: 'start_time' },
    { csvColumn: 'type', shiftMxField: 'type' },
  ];

  it('passes valid schedule row', () => {
    const row = { shiftId: 'S001', empId: 'EMP-001', date: '2025-01-15', start: '07:00', type: 'Day' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 1);
    expect(errors).toHaveLength(0);
  });

  it('requires external_id, employee_id, date', () => {
    const row = { shiftId: '', empId: '', date: '', start: '', type: '' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 1);
    expect(errors.length).toBe(3);
    expect(errors.map(e => e.field)).toContain('external_id');
    expect(errors.map(e => e.field)).toContain('employee_id');
    expect(errors.map(e => e.field)).toContain('date');
  });

  it('rejects invalid date format', () => {
    const row = { shiftId: 'S001', empId: 'EMP-001', date: '01/15/2025', start: '', type: '' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 1);
    expect(errors.length).toBe(1);
    expect(errors[0].field).toBe('date');
    expect(errors[0].message).toContain('YYYY-MM-DD');
  });

  it('rejects invalid time format', () => {
    const row = { shiftId: 'S001', empId: 'EMP-001', date: '2025-01-15', start: '7AM', type: '' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 1);
    expect(errors.length).toBe(1);
    expect(errors[0].field).toBe('start_time');
  });

  it('accepts HH:MM:SS time format', () => {
    const row = { shiftId: 'S001', empId: 'EMP-001', date: '2025-01-15', start: '07:00:00', type: '' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 1);
    expect(errors).toHaveLength(0);
  });

  it('rejects invalid shift type', () => {
    const row = { shiftId: 'S001', empId: 'EMP-001', date: '2025-01-15', start: '07:00', type: 'BADTYPE' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 1);
    expect(errors.length).toBe(1);
    expect(errors[0].field).toBe('type');
  });

  it('accepts all valid shift types', () => {
    for (const type of ['Morning', 'Day', 'Evening', 'Night', 'Special']) {
      const row = { shiftId: 'S001', empId: 'E01', date: '2025-01-15', start: '07:00', type };
      const errors = validateRow(row, scheduleMappings, 'schedule', 1);
      const typeErrors = errors.filter(e => e.field === 'type');
      expect(typeErrors).toHaveLength(0);
    }
  });

  it('row index is carried through to errors', () => {
    const row = { shiftId: '', empId: '', date: '', start: '', type: '' };
    const errors = validateRow(row, scheduleMappings, 'schedule', 42);
    errors.forEach(e => expect(e.row).toBe(42));
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Mapping Templates (localStorage)
 * ══════════════════════════════════════════════════════════════════ */

describe('mapping templates', () => {
  const template: MappingTemplate = {
    sourceSystem: 'Kronos',
    mode: 'roster',
    mappings: [
      { csvColumn: 'Personnel ID', shiftMxField: 'id' },
      { csvColumn: 'Worker', shiftMxField: 'name' },
    ],
    savedAt: '2025-01-01T00:00:00Z',
  };

  it('saves and loads a template', () => {
    saveMappingTemplate(template);
    const loaded = loadMappingTemplates();
    expect(loaded.length).toBe(1);
    expect(loaded[0].sourceSystem).toBe('Kronos');
  });

  it('overwrites existing template for same source+mode', () => {
    saveMappingTemplate(template);
    const updated = { ...template, mappings: [{ csvColumn: 'EmpID', shiftMxField: 'id' }] };
    saveMappingTemplate(updated);
    const loaded = loadMappingTemplates();
    expect(loaded.length).toBe(1);
    expect(loaded[0].mappings[0].csvColumn).toBe('EmpID');
  });

  it('keeps separate templates for different modes', () => {
    saveMappingTemplate(template);
    saveMappingTemplate({ ...template, mode: 'schedule' });
    const loaded = loadMappingTemplates();
    expect(loaded.length).toBe(2);
  });

  it('findMappingTemplate returns correct template', () => {
    saveMappingTemplate(template);
    const found = findMappingTemplate('Kronos', 'roster');
    expect(found).toBeDefined();
    expect(found?.sourceSystem).toBe('Kronos');
  });

  it('findMappingTemplate returns undefined for unknown', () => {
    const found = findMappingTemplate('UnknownSystem', 'roster');
    expect(found).toBeUndefined();
  });

  it('handles corrupted localStorage gracefully', () => {
    localStorageMock.getItem.mockReturnValueOnce('not-json!!!');
    const loaded = loadMappingTemplates();
    expect(loaded).toEqual([]);
  });
});
