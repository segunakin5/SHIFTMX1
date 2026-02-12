import { useAppContext } from '../contexts/AppContext';
import { CURRENT_USER_ID } from '../../constants';

export default function PickXPage() {
  const { freeShifts, handleInitiatePickShift } = useAppContext();

  const availableShifts = freeShifts.filter(s => !s.claimedBy);
  const myPendingClaims = freeShifts.filter(s => s.claimedBy === CURRENT_USER_ID);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Pick Free Shift (PickX)</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Available extra hours and overtime opportunities</p>
        </div>
        <div className="px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 text-[10px] font-black uppercase tracking-widest">
          {availableShifts.length} Shifts Available
        </div>
      </div>

      {/* Pending Claims */}
      {myPendingClaims.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-2">
            <i className="fa-solid fa-clock"></i> Your Pending Claims ({myPendingClaims.length})
          </h4>
          {myPendingClaims.map(shift => (
            <div key={shift.id} className="bg-amber-50 p-4 rounded-2xl border border-amber-200 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-black text-amber-800 tracking-tight">{shift.date}</p>
                <p className="text-[10px] font-bold text-amber-600">{shift.displayTime} <span className="opacity-30 mx-1">|</span> {shift.code} <span className="opacity-30 mx-1">|</span> {shift.location}</p>
              </div>
              <span className="px-3 py-1 bg-amber-200 text-amber-700 text-[8px] font-black rounded-full uppercase tracking-tighter">Awaiting Approval</span>
            </div>
          ))}
        </div>
      )}

      {/* Available Shifts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {availableShifts.length === 0 ? (
          <div className="md:col-span-2 p-20 text-center bg-white rounded-2xl border border-slate-200 shadow-sm">
            <i className="fa-solid fa-ghost text-4xl text-slate-100 mb-4"></i>
            <p className="text-slate-400 text-sm font-medium">No open shifts currently available for pickup.</p>
          </div>
        ) : (
          availableShifts.map(shift => (
            <div key={shift.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all border-l-4 border-l-emerald-500 group">
              <div className="flex justify-between items-start mb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-[8px] font-black rounded uppercase tracking-tighter">Available</span>
                    <span className="text-[10px] font-black text-slate-400 uppercase">{shift.location}</span>
                  </div>
                  <p className="text-lg font-black text-slate-800 tracking-tight">{shift.date}</p>
                  <p className="text-sm font-bold text-slate-500">{shift.displayTime} <span className="opacity-30 mx-1">|</span> {shift.code}</p>
                </div>
                <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300 group-hover:text-emerald-500 group-hover:bg-emerald-50 transition-colors">
                  <i className="fa-solid fa-plus-circle text-2xl"></i>
                </div>
              </div>
              <button
                onClick={() => handleInitiatePickShift(shift.id)}
                className="w-full py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-lg shadow-slate-900/10 active:scale-95"
              >
                Claim Shift
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
