import { useState, useMemo } from 'react';
import type { ColumnMapping, ImportMode } from '../services/importService';
import { ROSTER_FIELDS, SCHEDULE_FIELDS } from '../services/importService';

interface Props {
  csvHeaders: string[];
  mappings: ColumnMapping[];
  mode: ImportMode;
  onMappingsChange: (mappings: ColumnMapping[]) => void;
}

export default function ColumnMapper({ csvHeaders, mappings, mode, onMappingsChange }: Props) {
  const targetFields = mode === 'roster' ? ROSTER_FIELDS : SCHEDULE_FIELDS;
  const [search, setSearch] = useState('');

  // Which ShiftMX fields are already mapped
  const mappedFields = useMemo(() => new Set(mappings.map((m) => m.shiftMxField)), [mappings]);
  const mappedCsvCols = useMemo(() => new Set(mappings.map((m) => m.csvColumn)), [mappings]);

  const filteredFields = useMemo(() => {
    if (!search) return targetFields;
    const q = search.toLowerCase();
    return targetFields.filter(
      (f) => f.label.toLowerCase().includes(q) || f.key.toLowerCase().includes(q)
    );
  }, [targetFields, search]);

  const handleMap = (shiftMxField: string, csvColumn: string) => {
    const updated = mappings.filter((m) => m.shiftMxField !== shiftMxField);
    if (csvColumn) {
      updated.push({ csvColumn, shiftMxField });
    }
    onMappingsChange(updated);
  };

  const requiredCount = targetFields.filter((f) => f.required).length;
  const mappedRequiredCount = targetFields.filter(
    (f) => f.required && mappedFields.has(f.key)
  ).length;

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          Column Mapping
        </p>
        <p className="text-[10px] font-bold text-slate-500">
          <span className={mappedRequiredCount === requiredCount ? 'text-emerald-600' : 'text-amber-600'}>
            {mappedRequiredCount}/{requiredCount} required
          </span>
          {' · '}
          {mappings.length}/{targetFields.length} total
        </p>
      </div>

      <div className="w-full bg-slate-200 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all ${mappedRequiredCount === requiredCount ? 'bg-emerald-500' : 'bg-amber-500'}`}
          style={{ width: `${(mappings.length / targetFields.length) * 100}%` }}
        />
      </div>

      {/* Search */}
      <div className="relative">
        <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
        <input
          type="text"
          placeholder="Search fields..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
        />
      </div>

      {/* Mapping grid */}
      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
        {filteredFields.map((field) => {
          const currentMapping = mappings.find((m) => m.shiftMxField === field.key);
          return (
            <div
              key={field.key}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                currentMapping
                  ? 'bg-indigo-50 border-indigo-200'
                  : field.required
                    ? 'bg-rose-50/50 border-rose-200'
                    : 'bg-slate-50 border-slate-100'
              }`}
            >
              {/* ShiftMX field label */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] font-black text-slate-700 uppercase tracking-tight truncate">
                    {field.label}
                  </p>
                  {field.required && (
                    <span className="text-[8px] font-black text-rose-500 bg-rose-100 px-1.5 py-0.5 rounded-full">REQ</span>
                  )}
                </div>
              </div>

              {/* Arrow */}
              <i className="fa-solid fa-arrow-left text-slate-300 text-[10px]"></i>

              {/* CSV column selector */}
              <select
                value={currentMapping?.csvColumn || ''}
                onChange={(e) => handleMap(field.key, e.target.value)}
                className={`flex-1 text-xs font-bold p-2 rounded-lg border outline-none focus:ring-2 focus:ring-indigo-500 ${
                  currentMapping
                    ? 'bg-white border-indigo-300 text-indigo-700'
                    : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                <option value="">— skip —</option>
                {csvHeaders.map((h) => (
                  <option
                    key={h}
                    value={h}
                    disabled={mappedCsvCols.has(h) && currentMapping?.csvColumn !== h}
                  >
                    {h}
                    {mappedCsvCols.has(h) && currentMapping?.csvColumn !== h ? ' (used)' : ''}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
