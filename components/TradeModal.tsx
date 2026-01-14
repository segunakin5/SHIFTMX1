
import React, { useState, useEffect } from 'react';
import { Shift, Employee } from '../types';

interface TradeModalProps {
  initiatorShift: Shift | null;
  targetShift: Shift | null;
  targetEmployee: Employee | null;
  onConfirm: () => void;
  onCancel: () => void;
  isAnalyzing: boolean;
  analysis?: { status: string; reasoning: string };
}

const TradeModal: React.FC<TradeModalProps> = ({ 
  initiatorShift, 
  targetShift, 
  targetEmployee, 
  onConfirm, 
  onCancel,
  isAnalyzing,
  analysis
}) => {
  const [step, setStep] = useState<'review' | 'confirm'>('review');

  useEffect(() => {
    setStep('review');
  }, [targetShift?.id]);

  if (!initiatorShift || !targetShift || !targetEmployee) return null;

  const getStatusColor = (status?: string) => {
    switch(status) {
      case 'SAFE': return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-100';
      case 'WARNING': return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-100';
      case 'BLOCKED': return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-100';
    }
  };

  const getStatusIcon = (status?: string) => {
    switch(status) {
      case 'SAFE': return 'fa-circle-check';
      case 'WARNING': return 'fa-triangle-exclamation';
      case 'BLOCKED': return 'fa-circle-xmark';
      default: return 'fa-robot';
    }
  };

  const ShiftCard = ({ shift, title, isTarget }: { shift: Shift, title: string, isTarget?: boolean }) => (
    <div className={`flex-1 p-4 rounded-2xl border transition-all ${isTarget ? 'bg-indigo-50/50 border-indigo-100 ring-4 ring-indigo-50/20' : 'bg-slate-50 border-slate-200'}`}>
      <span className={`text-[9px] font-black uppercase tracking-widest mb-2 block ${isTarget ? 'text-indigo-400' : 'text-slate-400'}`}>
        {title}
      </span>
      <div className="space-y-1">
        <p className="font-black text-slate-800 text-sm tracking-tight">{new Date(shift.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}</p>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter ${isTarget ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-white'}`}>
            {shift.displayTime || `${shift.startTime}-${shift.endTime}`}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{shift.type}</span>
        </div>
        <p className="text-[10px] font-bold text-slate-500 mt-2 flex items-center gap-1">
          <i className="fa-solid fa-location-dot text-[8px]"></i> {shift.location}
        </p>
        {shift.code && (
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-tighter bg-white/50 border border-indigo-50 inline-block px-2 py-0.5 rounded mt-1">
            {shift.code}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-8 pb-4 flex justify-between items-start">
          <div>
            <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">
              {step === 'confirm' ? 'Final Authorization' : 'Shift Exchange Review'}
            </h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
              {step === 'confirm' ? 'Send proposal to employee & manager' : 'Audit shift parity and labor compliance'}
            </p>
          </div>
          <button onClick={onCancel} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="p-8 pt-4 space-y-6">
          {step === 'review' ? (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Shift Comparison */}
              <div className="flex items-center gap-4 relative">
                <ShiftCard shift={initiatorShift} title="Offered Shift" />
                <div className="flex-shrink-0 z-10 w-10 h-10 bg-white border border-slate-100 rounded-full flex items-center justify-center text-indigo-500 shadow-xl">
                  <i className="fa-solid fa-right-left"></i>
                </div>
                <ShiftCard shift={targetShift} title={`Request from ${targetEmployee.name}`} isTarget />
              </div>

              {/* AI Analysis Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gemini Audit Report</h4>
                  {isAnalyzing && (
                    <div className="flex items-center gap-2 text-[10px] font-black text-indigo-500 uppercase">
                      <i className="fa-solid fa-circle-notch fa-spin"></i> Processing
                    </div>
                  )}
                </div>

                {!isAnalyzing && analysis ? (
                  <div className={`p-5 rounded-2xl border-2 ring-4 ring-opacity-10 ${getStatusColor(analysis.status)}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-white/50 border border-current flex items-center justify-center text-lg">
                        <i className={`fa-solid ${getStatusIcon(analysis.status)}`}></i>
                      </div>
                      <div>
                        <p className="font-black text-[11px] uppercase tracking-widest">{analysis.status} STATUS</p>
                        <p className="text-[9px] font-bold opacity-70 uppercase tracking-tighter">Automated labor verification complete</p>
                      </div>
                    </div>
                    <p className="text-[11px] font-bold leading-relaxed">{analysis.reasoning}</p>
                  </div>
                ) : (
                  <div className="p-8 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center opacity-50">
                    <i className="fa-solid fa-robot text-3xl mb-3 text-slate-300"></i>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Analysis Pending</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto border border-indigo-100 shadow-inner">
                <i className="fa-solid fa-paper-plane text-3xl"></i>
              </div>
              <div className="text-center space-y-3 px-6">
                <h4 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Submit Exchange Proposal?</h4>
                <p className="text-[11px] text-slate-500 font-bold leading-relaxed uppercase tracking-widest">
                  This will initiate a formal request to <span className="text-indigo-600">{targetEmployee.name}</span>. 
                  Upon their acceptance, ShiftMX will sync the manifest for final manager verification.
                </p>
              </div>
              <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100 flex items-start gap-4 ring-4 ring-amber-50 ring-opacity-30">
                <div className="w-8 h-8 bg-amber-500 text-white rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-amber-200">
                  <i className="fa-solid fa-shield-halved"></i>
                </div>
                <div>
                  <h5 className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Compliance Notice</h5>
                  <p className="text-[10px] text-amber-600 font-bold mt-1 opacity-80 leading-snug">
                    All trades are immutable once fully approved. Ensure you have reviewed your rotation limits and travel time before submitting.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button 
            onClick={step === 'confirm' ? () => setStep('review') : onCancel}
            className="flex-1 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-all active:scale-95"
          >
            {step === 'confirm' ? 'Back to Audit' : 'Discard Proposal'}
          </button>
          
          <button 
            onClick={() => step === 'confirm' ? onConfirm() : setStep('confirm')}
            disabled={isAnalyzing || analysis?.status === 'BLOCKED'}
            className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest text-white shadow-xl transition-all ${
              isAnalyzing || analysis?.status === 'BLOCKED' 
              ? 'bg-slate-300 cursor-not-allowed shadow-none' 
              : 'bg-slate-900 hover:bg-indigo-600 active:scale-95 shadow-slate-900/10'
            }`}
          >
            {isAnalyzing ? 'Processing...' : step === 'confirm' ? 'Confirm & Send' : 'Continue to Send'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TradeModal;
