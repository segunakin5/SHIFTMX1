import { useMemo } from 'react';
import type { ColumnMapping, RowError } from '../services/importService';

interface Props {
  rows: Record<string, string>[];
  mappings: ColumnMapping[];
  errors: RowError[];
  maxPreviewRows?: number;
}

export default function ImportPreview({ rows, mappings, errors, maxPreviewRows = 10 }: Props) {
  const previewRows = useMemo(() => rows.slice(0, maxPreviewRows), [rows, maxPreviewRows]);
  const errorRowSet = useMemo(() => new Set(errors.map((e) => e.row)), [errors]);

  if (mappings.length === 0) {
    return (
      <div className="text-center py-8">
        <i className="fa-solid fa-table-columns text-3xl text-slate-300 mb-3"></i>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          Map columns to preview data
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Error summary */}
      {errors.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <i className="fa-solid fa-triangle-exclamation text-rose-500"></i>
            <p className="text-xs font-black text-rose-700 uppercase">
              {errors.length} validation {errors.length === 1 ? 'error' : 'errors'}
            </p>
          </div>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {errors.slice(0, 20).map((err, i) => (
              <p key={i} className="text-[10px] text-rose-600 font-mono">
                Row {err.row}: {err.field} — {err.message}
              </p>
            ))}
            {errors.length > 20 && (
              <p className="text-[10px] text-rose-400 font-bold">
                ...and {errors.length - 20} more
              </p>
            )}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          Preview: {previewRows.length} of {rows.length} rows
        </span>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          {mappings.length} columns mapped
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-[11px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="px-3 py-2 text-left font-black text-slate-500 uppercase tracking-widest text-[9px]">
                #
              </th>
              {mappings.map((m) => (
                <th
                  key={m.shiftMxField}
                  className="px-3 py-2 text-left font-black text-slate-500 uppercase tracking-widest text-[9px]"
                >
                  {m.shiftMxField}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row, i) => (
              <tr
                key={i}
                className={`border-t border-slate-100 ${
                  errorRowSet.has(i + 1) ? 'bg-rose-50' : i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                }`}
              >
                <td className="px-3 py-2 font-mono text-slate-400">{i + 1}</td>
                {mappings.map((m) => (
                  <td key={m.shiftMxField} className="px-3 py-2 font-bold text-slate-700 truncate max-w-[140px]">
                    {row[m.csvColumn] || <span className="text-slate-300">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
