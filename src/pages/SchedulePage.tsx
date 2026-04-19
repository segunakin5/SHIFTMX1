import { Fragment } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { DAYS } from '../../constants';

const GROUP_STYLES: Record<string, { bar: string; text: string; bg: string; dot: string }> = {
  TRAVELER:   { bar: 'bg-violet-500',  text: 'text-violet-700',  bg: 'bg-violet-50',  dot: 'bg-violet-500' },
  STAFF:      { bar: 'bg-sky-500',     text: 'text-sky-700',     bg: 'bg-sky-50',     dot: 'bg-sky-500' },
  LEAD:       { bar: 'bg-indigo-500',  text: 'text-indigo-700',  bg: 'bg-indigo-50',  dot: 'bg-indigo-500' },
  MANAGEMENT: { bar: 'bg-rose-500',    text: 'text-rose-700',    bg: 'bg-rose-50',    dot: 'bg-rose-500' },
  CI:         { bar: 'bg-teal-500',    text: 'text-teal-700',    bg: 'bg-teal-50',    dot: 'bg-teal-500' },
  EVENING:    { bar: 'bg-amber-500',   text: 'text-amber-700',   bg: 'bg-amber-50',   dot: 'bg-amber-500' },
  NIGHTS:     { bar: 'bg-slate-700',   text: 'text-slate-800',   bg: 'bg-slate-100',  dot: 'bg-slate-700' },
  'PER DIEM': { bar: 'bg-pink-500',    text: 'text-pink-700',    bg: 'bg-pink-50',    dot: 'bg-pink-500' },
  OTHER:      { bar: 'bg-slate-400',   text: 'text-slate-600',   bg: 'bg-slate-50',   dot: 'bg-slate-400' },
};

export default function SchedulePage() {
  const {
    shifts, visibleDates, viewMode,
    groupedEmployees, orderedGroupNames,
    handleRightClick, getShiftCellStyles, getStatusIcon,
    currentUser,
  } = useAppContext();

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white rounded-xl border border-slate-200 shadow-xl relative animate-in fade-in duration-500">
      <div className="overflow-y-auto custom-scrollbar flex-1">
        <table className="w-full border-collapse table-fixed">
          <thead className="sticky top-0 z-20">
            <tr className="bg-slate-50 border-b-2 border-slate-200 h-14">
              <th className={`${viewMode === 'month' ? 'w-28' : 'w-32'} p-2 text-left border-r border-slate-200 bg-slate-50 sticky left-0 z-30 font-black text-slate-500 uppercase tracking-tighter text-[10px] align-middle`}>
                <div className="flex flex-col leading-tight">
                  <span>Personnel</span>
                  <span>Manifest</span>
                </div>
              </th>
              {visibleDates.map(date => (
                <th
                  key={date.toISOString()}
                  className={`p-1 text-center border-r border-slate-200 font-black text-slate-600 uppercase tracking-tighter last:border-r-0 ${viewMode === 'month' ? 'text-[8px]' : 'text-[10px]'}`}
                >
                  <div className="opacity-50">{DAYS[date.getDay()]}</div>
                  <div className={`mt-0.5 ${viewMode === 'month' ? 'text-[10px]' : 'text-xs'}`}>{date.getDate()}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[10px]">
            {orderedGroupNames.map(groupName => {
              const gs = GROUP_STYLES[groupName] || GROUP_STYLES.OTHER;
              return (
              <Fragment key={groupName}>
                <tr className={`${gs.bg} border-y border-slate-200`}>
                  <td colSpan={visibleDates.length + 1} className={`p-0 sticky left-0 z-10 ${gs.bg}`}>
                    <div className="flex items-center gap-2 px-3 py-1.5">
                      <span className={`w-1.5 h-4 rounded-full ${gs.bar}`}></span>
                      <span className={`font-black uppercase tracking-widest text-[9px] ${gs.text}`}>{groupName}</span>
                    </div>
                  </td>
                </tr>
                {groupedEmployees[groupName].map(emp => (
                  <tr key={emp.id} className="h-14 hover:bg-slate-50 transition-colors">
                    <td className="p-2 border-r border-slate-200 sticky left-0 z-10 bg-white hover:bg-slate-50 font-black text-slate-800 border-b border-slate-100 flex items-center gap-2">
                      <div className={`w-1 h-6 rounded-full ${gs.dot} shrink-0`}></div>
                      <span className="truncate uppercase text-[11px] tracking-tight">{emp.name}</span>
                      {emp.id === currentUser.id && <span className="text-[7px] bg-indigo-600 text-white px-1 py-0.5 rounded font-black">YOU</span>}
                    </td>
                    {visibleDates.map(date => {
                      const dateStr = date.toISOString().split('T')[0];
                      const techShift = shifts.find(s => s.employeeId === emp.id && s.date === dateStr);
                      const isMe = emp.id === currentUser.id;
                      return (
                        <td key={dateStr} className="p-0 border-r border-slate-100 align-middle">
                          {techShift ? (
                            <div
                              onContextMenu={(e) => handleRightClick(e, techShift.id)}
                              className={`w-full h-full p-1 flex flex-col justify-center items-center text-center leading-tight transition-all cursor-context-menu select-none border-b border-slate-100 relative group/cell ${getShiftCellStyles(techShift, isMe)}`}
                            >
                              {techShift.status && !isMe && (
                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                                  techShift.status === 'HOLIDAY' ? 'bg-sky-500' :
                                  techShift.status === 'VAC' ? 'bg-teal-500' :
                                  techShift.status === 'SL' ? 'bg-amber-500' :
                                  techShift.status === 'LOA' ? 'bg-rose-500' : 'bg-slate-300'
                                }`}></div>
                              )}
                              {/* Tooltip */}
                              <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-[8px] font-black uppercase tracking-widest rounded shadow-xl opacity-0 group-hover/cell:opacity-100 transition-opacity pointer-events-none z-50 whitespace-nowrap border border-slate-700">
                                {techShift.type} Shift
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
                              </div>
                              {/* Availability badges */}
                              {techShift.availabilityStatus === 'OPEN' && (
                                <div className={`absolute top-0.5 left-0.5 flex items-center gap-1 px-1 bg-emerald-500 text-white rounded-[2px] font-black uppercase tracking-tighter z-10 shadow-sm animate-pulse ${viewMode === 'month' ? 'text-[6px]' : 'text-[7px]'}`}>
                                  <i className="fa-solid fa-right-left"></i> {viewMode === 'month' ? '' : 'OPEN'}
                                </div>
                              )}
                              {techShift.availabilityStatus === 'BUSY' && (
                                <div className={`absolute top-0.5 left-0.5 flex items-center gap-1 px-1 bg-rose-500 text-white rounded-[2px] font-black uppercase tracking-tighter z-10 shadow-sm ${viewMode === 'month' ? 'text-[6px]' : 'text-[7px]'}`}>
                                  <i className="fa-solid fa-lock"></i> {viewMode === 'month' ? '' : 'BUSY'}
                                </div>
                              )}
                              {/* Give-Away gift badge */}
                              {(techShift.coverageKind === 'GIVEAWAY' || techShift.giveAwayBy) && (
                                <div
                                  className={`absolute top-0.5 right-0.5 flex items-center justify-center w-4 h-4 bg-rose-500 text-white rounded-full font-black z-10 shadow-sm ${techShift.approvalStatus === 'PENDING' ? 'animate-pulse ring-2 ring-amber-300' : ''} ${viewMode === 'month' ? 'text-[7px]' : 'text-[9px]'}`}
                                  title={
                                    techShift.approvalStatus === 'PENDING'
                                      ? 'Give-Away pending approval'
                                      : techShift.approvalStatus === 'APPROVED'
                                      ? 'Given away to PickX'
                                      : 'Give-Away'
                                  }
                                >
                                  <i className="fa-solid fa-gift"></i>
                                </div>
                              )}
                              {/* Cell content */}
                              {techShift.status ? (
                                <div className="flex flex-col items-center gap-0.5">
                                  <i className={`fa-solid ${getStatusIcon(techShift.status)} mb-0.5 opacity-80 ${viewMode === 'month' ? 'text-[10px]' : 'text-[12px]'}`}></i>
                                  {viewMode === 'week' && <span className="font-black text-[8px] uppercase tracking-tighter truncate max-w-full">{techShift.notes || techShift.status}</span>}
                                </div>
                              ) : (
                                <>
                                  <span className={`font-black ${viewMode === 'month' ? 'text-[8px]' : 'text-[10px]'}`}>{techShift.displayTime}</span>
                                  {viewMode === 'week' && techShift.code && <span className="font-bold text-[9px] opacity-70 truncate max-w-full">{techShift.code}</span>}
                                </>
                              )}
                            </div>
                          ) : (
                            <div className="h-full bg-slate-50/30 border-b border-slate-100"></div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
