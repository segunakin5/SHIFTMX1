import { useState, useCallback, useMemo } from 'react';
import FileUploader from '../components/FileUploader';
import ColumnMapper from '../components/ColumnMapper';
import ImportPreview from '../components/ImportPreview';
import {
  parseCSV,
  autoMap,
  validateRow,
  importRoster,
  importSchedule,
  saveMappingTemplate,
  findMappingTemplate,
  ROSTER_FIELDS,
  SCHEDULE_FIELDS,
  type ImportMode,
  type ImportStatus,
  type ColumnMapping,
  type RowError,
  type ImportResult,
} from '../services/importService';

type Step = 'upload' | 'map' | 'preview' | 'result';

const SOURCE_SYSTEMS = [
  { value: 'kronos', label: 'Kronos / UKG' },
  { value: 'qgenda', label: 'QGenda' },
  { value: 'amion', label: 'AMiON' },
  { value: 'api', label: 'API Healthcare' },
  { value: 'csv', label: 'Generic CSV' },
  { value: 'other', label: 'Other' },
];

export default function ImportPage() {
  // ─── State ──────────────────────────────────────────────────────────────────
  const [mode, setMode] = useState<ImportMode>('schedule');
  const [step, setStep] = useState<Step>('upload');
  const [status, setStatus] = useState<ImportStatus>('idle');
  const [sourceSystem, setSourceSystem] = useState('csv');
  const [department, setDepartment] = useState('Radiology');

  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [errors, setErrors] = useState<RowError[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);

  // ─── Target fields for current mode ─────────────────────────────────────────
  const targetFields = mode === 'roster' ? ROSTER_FIELDS : SCHEDULE_FIELDS;
  const requiredFields = useMemo(
    () => targetFields.filter((f) => f.required).map((f) => f.key),
    [targetFields]
  );
  const allRequiredMapped = useMemo(
    () => requiredFields.every((f) => mappings.some((m) => m.shiftMxField === f)),
    [requiredFields, mappings]
  );

  // ─── File upload handler ────────────────────────────────────────────────────
  const handleFileSelected = useCallback(async (file: File) => {
    setStatus('parsing');
    try {
      const { headers, rows } = await parseCSV(file);
      setCsvHeaders(headers);
      setCsvRows(rows);

      // Check for saved template
      const saved = findMappingTemplate(sourceSystem, mode);
      if (saved) {
        // Filter to only mappings where the CSV header still exists
        const validMappings = saved.mappings.filter((m) => headers.includes(m.csvColumn));
        setMappings(validMappings);
      } else {
        // Auto-map based on header names
        setMappings(autoMap(headers, mode));
      }

      setErrors([]);
      setResult(null);
      setStep('map');
      setStatus('mapping');
    } catch (err) {
      setStatus('error');
      setErrors([{ row: 0, field: '', message: err instanceof Error ? err.message : 'Failed to parse CSV' }]);
    }
  }, [sourceSystem, mode]);

  // ─── Validate and preview ───────────────────────────────────────────────────
  const handlePreview = useCallback(() => {
    const allErrors: RowError[] = [];
    for (let i = 0; i < csvRows.length; i++) {
      allErrors.push(...validateRow(csvRows[i], mappings, mode, i + 1));
    }
    setErrors(allErrors);
    setStep('preview');
    setStatus('previewing');
  }, [csvRows, mappings, mode]);

  // ─── Execute import ─────────────────────────────────────────────────────────
  const handleImport = useCallback(async () => {
    setStatus('importing');
    try {
      let importResult: ImportResult;
      if (mode === 'roster') {
        importResult = await importRoster(csvRows, mappings, department);
      } else {
        importResult = await importSchedule(csvRows, mappings, sourceSystem);
      }

      // Save the mapping template for next time
      saveMappingTemplate({
        sourceSystem,
        mode,
        mappings,
        savedAt: new Date().toISOString(),
      });

      setResult(importResult);
      setStep('result');
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setErrors([{ row: 0, field: '', message: err instanceof Error ? err.message : 'Import failed' }]);
    }
  }, [csvRows, mappings, mode, sourceSystem, department]);

  // ─── Reset ──────────────────────────────────────────────────────────────────
  const handleReset = () => {
    setStep('upload');
    setStatus('idle');
    setCsvHeaders([]);
    setCsvRows([]);
    setMappings([]);
    setErrors([]);
    setResult(null);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg">
            <i className="fa-solid fa-file-import"></i>
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Data Import</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              Import roster and schedule data from external systems
            </p>
          </div>
        </div>

        {/* Tabs: Roster vs Schedule */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => { setMode('roster'); handleReset(); }}
            className={`flex-1 py-3 text-xs font-black uppercase tracking-widest transition-colors ${
              mode === 'roster'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <i className="fa-solid fa-users mr-2"></i>
            Import Roster
          </button>
          <button
            onClick={() => { setMode('schedule'); handleReset(); }}
            className={`flex-1 py-3 text-xs font-black uppercase tracking-widest transition-colors ${
              mode === 'schedule'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <i className="fa-solid fa-calendar-days mr-2"></i>
            Import Schedule
          </button>
        </div>

        {/* Step indicator */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-100">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest">
            {(['upload', 'map', 'preview', 'result'] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                {i > 0 && <i className="fa-solid fa-chevron-right text-slate-300 text-[7px]"></i>}
                <span className={step === s ? 'text-indigo-600' : 'text-slate-400'}>
                  {['Upload', 'Map Columns', 'Preview', 'Import'][i]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Source system + department selectors */}
          {step === 'upload' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                  Source System
                </label>
                <select
                  value={sourceSystem}
                  onChange={(e) => setSourceSystem(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  {SOURCE_SYSTEMS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <p className="text-[9px] text-slate-400 mt-1 font-bold">
                  Saved mappings will be reused for repeat imports from the same system
                </p>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="e.g. Radiology"
                />
              </div>
            </div>
          )}

          {/* Step: Upload */}
          {step === 'upload' && (
            <FileUploader
              onFileSelected={handleFileSelected}
              label={mode === 'roster' ? 'Upload Employee Roster' : 'Upload Schedule'}
              description={
                mode === 'roster'
                  ? 'CSV with employee IDs, names, emails, roles'
                  : 'CSV exported from Kronos, QGenda, or manual schedule'
              }
            />
          )}

          {/* Step: Map */}
          {step === 'map' && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-500">
                  {csvRows.length} rows loaded from CSV · {csvHeaders.length} columns detected
                </p>
                <button
                  onClick={handleReset}
                  className="text-[10px] font-black text-slate-400 hover:text-slate-600 uppercase tracking-widest"
                >
                  <i className="fa-solid fa-arrow-rotate-left mr-1"></i> Start Over
                </button>
              </div>

              <ColumnMapper
                csvHeaders={csvHeaders}
                mappings={mappings}
                mode={mode}
                onMappingsChange={setMappings}
              />

              <div className="flex justify-end">
                <button
                  onClick={handlePreview}
                  disabled={!allRequiredMapped}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                    allRequiredMapped
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Preview Import <i className="fa-solid fa-arrow-right ml-2"></i>
                </button>
              </div>
            </>
          )}

          {/* Step: Preview */}
          {step === 'preview' && (
            <>
              <ImportPreview
                rows={csvRows}
                mappings={mappings}
                errors={errors}
              />

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setStep('map')}
                  className="text-[10px] font-black text-slate-400 hover:text-slate-600 uppercase tracking-widest"
                >
                  <i className="fa-solid fa-arrow-left mr-1"></i> Back to Mapping
                </button>
                <button
                  onClick={handleImport}
                  disabled={errors.length > 0 || status === 'importing'}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                    errors.length > 0 || status === 'importing'
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg'
                  }`}
                >
                  {status === 'importing' ? (
                    <><i className="fa-solid fa-spinner fa-spin mr-2"></i>Importing...</>
                  ) : (
                    <>Import {csvRows.length} Rows <i className="fa-solid fa-check ml-2"></i></>
                  )}
                </button>
              </div>
            </>
          )}

          {/* Step: Result */}
          {step === 'result' && result && (
            <div className="space-y-4">
              {/* Success banner */}
              <div className={`p-6 rounded-2xl border ${
                result.errors.length > 0
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-emerald-50 border-emerald-200'
              }`}>
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                    result.errors.length > 0
                      ? 'bg-amber-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}>
                    <i className={`fa-solid ${result.errors.length > 0 ? 'fa-exclamation' : 'fa-check'}`}></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-800 uppercase tracking-tight">
                      Import {result.errors.length > 0 ? 'Completed with Errors' : 'Successful'}
                    </p>
                    <p className="text-[10px] text-slate-500 font-bold">
                      {result.imported} imported · {result.skipped} skipped · {result.totalRows} total
                    </p>
                  </div>
                </div>

                {result.errors.length > 0 && (
                  <div className="mt-3 space-y-1 max-h-32 overflow-y-auto">
                    {result.errors.map((err, i) => (
                      <p key={i} className="text-[10px] text-amber-700 font-mono">
                        Row {err.row}: {err.message}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved mapping notice */}
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center gap-3">
                <i className="fa-solid fa-bookmark text-indigo-500"></i>
                <p className="text-[10px] font-bold text-indigo-600">
                  Column mapping saved for <span className="font-black uppercase">{sourceSystem}</span>.
                  Next import from this system will auto-map columns.
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleReset}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 shadow-lg"
                >
                  Import Another File <i className="fa-solid fa-plus ml-2"></i>
                </button>
              </div>
            </div>
          )}

          {/* Global error banner */}
          {status === 'error' && step === 'upload' && errors.length > 0 && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-circle-xmark text-rose-500"></i>
                <p className="text-xs font-black text-rose-700 uppercase">
                  {errors[0].message}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Help card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-lg text-slate-400 shrink-0">
            <i className="fa-solid fa-circle-info"></i>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-700 uppercase tracking-tight">
              {mode === 'roster' ? 'Roster Import Guide' : 'Schedule Import Guide'}
            </p>
            {mode === 'roster' ? (
              <ul className="text-[10px] text-slate-500 font-bold space-y-1 list-disc list-inside">
                <li>Required: Employee ID, Name, Email</li>
                <li>Roles: EMPLOYEE, LEAD, MANAGER, CI, TRAVELER, PER_DIEM</li>
                <li>Employment status: FT, PT, CONTRACT</li>
                <li>Existing employees are updated (matched by ID)</li>
              </ul>
            ) : (
              <ul className="text-[10px] text-slate-500 font-bold space-y-1 list-disc list-inside">
                <li>Required: Shift ID (from source), Employee ID, Date (YYYY-MM-DD)</li>
                <li>Dates should be ISO format: 2026-05-18</li>
                <li>Times: HH:MM (24h) or display format like &quot;7:30-4P&quot;</li>
                <li>Re-importing: shifts are upserted by source + ID (no duplicates)</li>
                <li>Employee IDs must already exist in the roster</li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
