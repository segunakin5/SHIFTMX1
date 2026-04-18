import { useState, useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useDeadlines } from '../hooks/useQueries';
import type { DeadlineCategory, DeadlineStatus } from '../../types';

const DEADLINE_META: Record<DeadlineCategory, { label: string; icon: string; color: string }> = {
  CE_CREDITS: { label: 'CE Credits', icon: 'fa-graduation-cap', color: 'bg-indigo-100 text-indigo-700' },
  RADIATION_BADGE: { label: 'Radiation Badge', icon: 'fa-radiation', color: 'bg-amber-100 text-amber-700' },
  CPR_BLS: { label: 'CPR / BLS', icon: 'fa-heart-pulse', color: 'bg-red-100 text-red-700' },
  LICENSE: { label: 'License', icon: 'fa-id-card', color: 'bg-emerald-100 text-emerald-700' },
  EDUCATION_MODULE: { label: 'Education Module', icon: 'fa-book-open', color: 'bg-sky-100 text-sky-700' },
  COMPETENCY: { label: 'Competency', icon: 'fa-clipboard-check', color: 'bg-cyan-100 text-cyan-700' },
  HEALTH_SCREENING: { label: 'Health Screening', icon: 'fa-stethoscope', color: 'bg-teal-100 text-teal-700' },
  TB_TEST: { label: 'TB Test', icon: 'fa-syringe', color: 'bg-orange-100 text-orange-700' },
  FIT_TEST: { label: 'Fit Test', icon: 'fa-mask-face', color: 'bg-rose-100 text-rose-700' },
  ANNUAL_REVIEW: { label: 'Annual Review', icon: 'fa-calendar-check', color: 'bg-purple-100 text-purple-700' },
  OTHER: { label: 'Other', icon: 'fa-bell', color: 'bg-slate-100 text-slate-500' },
};

const STATUS_BADGE: Record<DeadlineStatus, string> = {
  UPCOMING: 'bg-slate-100 text-slate-600',
  DUE_SOON: 'bg-amber-100 text-amber-700',
  PENDING: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  OVERDUE: 'bg-red-100 text-red-700',
  WAIVED: 'bg-slate-200 text-slate-400',
};

const NOTIF_ICON: Record<string, { icon: string; color: string }> = {
  TRADE_PROPOSAL: { icon: 'fa-shuffle', color: 'bg-indigo-600 text-white' },
  RTO_UPDATE: { icon: 'fa-calendar-day', color: 'bg-rose-600 text-white' },
  SHIFT_ASSIGNED: { icon: 'fa-calendar-plus', color: 'bg-emerald-600 text-white' },
  DEADLINE_REMINDER: { icon: 'fa-clock', color: 'bg-amber-600 text-white' },
  EQUIPMENT_ALERT: { icon: 'fa-wrench', color: 'bg-cyan-600 text-white' },
  MEETING_REMINDER: { icon: 'fa-users', color: 'bg-purple-600 text-white' },
  CALLOUT_ALERT: { icon: 'fa-phone-slash', color: 'bg-red-600 text-white' },
  SCHEDULE_CHANGE: { icon: 'fa-calendar-xmark', color: 'bg-orange-600 text-white' },
};

export default function NotificationsPage() {
  const { notifications, markNotificationAsRead, currentUser, isSupervisor, getEmp } = useAppContext();
  const { data: deadlines = [] } = useDeadlines();
  const [tab, setTab] = useState<'alerts' | 'deadlines'>('alerts');

  const myNotifications = notifications.filter(n => n.recipientId === currentUser.id);
  const unread = myNotifications.filter(n => !n.read).length;

  const myDeadlines = useMemo(() => {
    if (isSupervisor) return deadlines; // supervisors see all
    return deadlines.filter(d => d.employeeId === currentUser.id);
  }, [deadlines, currentUser.id, isSupervisor]);

  const overdueDeadlines = myDeadlines.filter(d => d.status === 'OVERDUE').length;
  const pendingDeadlines = myDeadlines.filter(d => d.status === 'PENDING').length;

  const tabs = [
    { id: 'alerts' as const, label: 'Alerts', count: unread, icon: 'fa-bolt', color: 'bg-indigo-600' },
    { id: 'deadlines' as const, label: 'Deadlines', count: overdueDeadlines || pendingDeadlines, icon: 'fa-clock', color: overdueDeadlines ? 'bg-red-600' : 'bg-amber-600' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Notifications</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Alerts, reminders & compliance deadlines</p>
        </div>
      </div>

      <div className="flex gap-2">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${tab === t.id ? `${t.color} text-white shadow-lg` : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
            <i className={`fa-solid ${t.icon}`}></i> {t.label}
            {t.count > 0 && <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${tab === t.id ? 'bg-white/20' : 'bg-slate-200'}`}>{t.count}</span>}
          </button>
        ))}
      </div>

      {tab === 'alerts' && (
        <div className="space-y-3">
          {myNotifications.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <i className="fa-solid fa-check-circle text-4xl text-emerald-100 mb-4"></i>
              <h3 className="text-lg font-bold text-slate-800">No Alerts</h3>
              <p className="text-slate-400 text-sm mt-1">You are all caught up with your notifications.</p>
            </div>
          ) : (
            myNotifications.map(n => {
              const meta = NOTIF_ICON[n.type] || { icon: 'fa-envelope-open-text', color: 'bg-indigo-600 text-white' };
              return (
                <div key={n.id} onClick={() => markNotificationAsRead(n.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer group flex gap-5 ${n.read ? 'bg-slate-50 border-slate-100 opacity-60' : 'bg-white border-indigo-200 shadow-lg shadow-indigo-100/50'}`}>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${n.read ? 'bg-slate-100 text-slate-400' : meta.color}`}>
                    <i className={`fa-solid ${meta.icon} text-lg`}></i>
                  </div>
                  <div className="flex-1">
                    <p className={`text-[10px] font-black uppercase mb-1 tracking-widest ${n.read ? 'text-slate-400' : 'text-indigo-600'}`}>{n.title}</p>
                    <p className="text-sm text-slate-800 font-bold leading-tight group-hover:text-indigo-600 transition-colors">{n.message}</p>
                    <p className="text-[9px] text-slate-400 mt-3 uppercase font-black tracking-widest flex items-center gap-2">
                      <i className="fa-solid fa-clock opacity-50"></i>
                      {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {!n.read && <div className="w-3 h-3 rounded-full bg-indigo-600 self-center ring-4 ring-indigo-50"></div>}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'deadlines' && (
        <div className="space-y-3">
          {myDeadlines.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-circle-check text-4xl text-emerald-100 mb-4"></i>
              <p className="text-slate-400 text-sm">No tracked deadlines.</p>
            </div>
          ) : myDeadlines.sort((a, b) => {
            const order: Record<DeadlineStatus, number> = { OVERDUE: 0, DUE_SOON: 1, PENDING: 2, UPCOMING: 3, COMPLETED: 4, WAIVED: 5 };
            return (order[a.status] ?? 4) - (order[b.status] ?? 4);
          }).map(d => {
            const meta = DEADLINE_META[d.category];
            const emp = getEmp(d.employeeId);
            const daysUntil = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
            return (
              <div key={d.id} className={`p-5 bg-white rounded-2xl border shadow-sm flex gap-4 items-start ${d.status === 'OVERDUE' ? 'border-l-4 border-l-red-500' : ''}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
                  <i className={`fa-solid ${meta.icon}`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${STATUS_BADGE[d.status]}`}>{d.status}</span>
                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${meta.color}`}>{meta.label}</span>
                    {isSupervisor && emp && <span className="text-xs font-black text-slate-700">{emp.name}</span>}
                  </div>
                  <p className="text-sm font-bold text-slate-800">{d.title}</p>
                  <p className="text-[10px] text-slate-500 font-bold mt-0.5">
                    Due: {d.dueDate}
                    {d.status === 'PENDING' && daysUntil <= 30 && (
                      <span className={`ml-2 ${daysUntil <= 7 ? 'text-red-600' : daysUntil <= 14 ? 'text-amber-600' : 'text-slate-500'}`}>
                        ({daysUntil <= 0 ? 'Due today' : `${daysUntil}d remaining`})
                      </span>
                    )}
                  </p>
                  {d.notes && <p className="text-xs text-slate-500 mt-1">{d.notes}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
