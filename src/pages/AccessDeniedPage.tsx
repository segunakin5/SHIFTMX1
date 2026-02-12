import { useNavigate } from 'react-router-dom';

export default function AccessDeniedPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[60vh] flex items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-6 max-w-md">
        <div className="w-24 h-24 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto border border-rose-100 shadow-inner">
          <i className="fa-solid fa-shield-halved text-5xl"></i>
        </div>
        <div className="space-y-2">
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">403</h2>
          <h3 className="text-xl font-black text-slate-700 uppercase tracking-tight">Access Denied</h3>
          <p className="text-sm text-slate-500 font-medium leading-relaxed">
            You do not have the required permissions to access this section.
            This area is restricted to authorized supervisory personnel only.
          </p>
        </div>
        <button
          onClick={() => navigate('/schedule')}
          className="px-8 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 shadow-lg shadow-slate-900/10 transition-all active:scale-95"
        >
          Return to Schedule
        </button>
      </div>
    </div>
  );
}
