import { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { NotificationPreferences, FeaturePreferences } from '../../types';
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadPreferences,
  savePreferences,
} from '../../services/notificationService';
import { FEATURE_PREF_META } from '../services/preferencesService';

const TIMING_OPTIONS: { value: NotificationPreferences['reminderTiming']; label: string; desc: string }[] = [
  { value: 'evening_before', label: 'Evening Before', desc: 'Get a reminder at 8 PM the night before your shift' },
  { value: '2h_before', label: '2 Hours Before', desc: 'Notified 2 hours prior to shift start' },
  { value: '1h_before', label: '1 Hour Before', desc: 'Notified 1 hour prior to shift start' },
  { value: '30m_before', label: '30 Minutes Before', desc: 'Last-minute reminder before your shift' },
];

function Toggle({ enabled, onChange, disabled }: { enabled: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!enabled)}
      className={`w-12 h-6 rounded-full transition-all relative ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${enabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
      aria-pressed={enabled}
    >
      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${enabled ? 'left-7' : 'left-1'}`} />
    </button>
  );
}

export default function EmployeeSettingsPage() {
  const { currentUser, featurePrefs, setFeaturePref } = useAppContext();
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPrefs(loadPreferences());
  }, []);

  const update = useCallback((patch: Partial<NotificationPreferences>) => {
    setPrefs(prev => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ─── Header card ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-indigo-700 to-indigo-600 text-white flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center text-2xl shadow-lg">
            <i className="fa-solid fa-bell" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-black uppercase tracking-tighter">Notification Settings</h3>
            <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-widest mt-0.5">
              Configure shift reminders & alert preferences for {currentUser.name}
            </p>
          </div>
          {saved && (
            <div className="bg-emerald-500 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest animate-in fade-in zoom-in duration-300 flex items-center gap-1.5">
              <i className="fa-solid fa-check" /> Saved
            </div>
          )}
        </div>

        <div className="p-8 space-y-10">

          {/* ─── §1 Daily Shift Reminders ─── */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-clock text-amber-600 text-lg" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Daily Shift Reminders</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Never miss a shift with automated reminders</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Master toggle */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Enable Shift Reminders</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Receive a notification before each upcoming shift</p>
                </div>
                <Toggle enabled={prefs.dailyShiftReminder} onChange={v => update({ dailyShiftReminder: v })} />
              </div>

              {/* Timing selector */}
              {prefs.dailyShiftReminder && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Reminder Timing</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {TIMING_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => update({ reminderTiming: opt.value })}
                        className={`text-left p-4 rounded-xl border-2 transition-all ${
                          prefs.reminderTiming === opt.value
                            ? 'border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-100'
                            : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 uppercase">{opt.label}</span>
                          {prefs.reminderTiming === opt.value && (
                            <span className="w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center">
                              <i className="fa-solid fa-check text-white text-[10px]" />
                            </span>
                          )}
                        </div>
                        <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* ─── §2 Alert Categories ─── */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-layer-group text-blue-600 text-lg" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Alert Categories</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Choose which events trigger notifications</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-500 text-white rounded-lg flex items-center justify-center text-sm">
                    <i className="fa-solid fa-right-left" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800 uppercase">Trade Notifications</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">Swap proposals, acceptances, and approvals</p>
                  </div>
                </div>
                <Toggle enabled={prefs.tradeNotifications} onChange={v => update({ tradeNotifications: v })} />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-rose-500 text-white rounded-lg flex items-center justify-center text-sm">
                    <i className="fa-solid fa-calendar-day" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800 uppercase">Time-Off Updates</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">RTO request approvals and denials</p>
                  </div>
                </div>
                <Toggle enabled={prefs.rtoNotifications} onChange={v => update({ rtoNotifications: v })} />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-emerald-500 text-white rounded-lg flex items-center justify-center text-sm">
                    <i className="fa-solid fa-plus-circle" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800 uppercase">Shift Claim Alerts</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">Free-shift claim status notifications</p>
                  </div>
                </div>
                <Toggle enabled={prefs.shiftClaimNotifications} onChange={v => update({ shiftClaimNotifications: v })} />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-indigo-500 text-white rounded-lg flex items-center justify-center text-sm">
                    <i className="fa-solid fa-arrows-rotate" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800 uppercase">Schedule Changes</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">Alerts when your schedule is modified by a supervisor</p>
                  </div>
                </div>
                <Toggle enabled={prefs.scheduleChangeAlerts} onChange={v => update({ scheduleChangeAlerts: v })} />
              </div>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* ─── §3 Quiet Hours ─── */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-moon text-violet-600 text-lg" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Quiet Hours</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Suppress non-critical alerts during off hours</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Enable Quiet Hours</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Pause shift reminders during specified window</p>
                </div>
                <Toggle enabled={prefs.quietHoursEnabled} onChange={v => update({ quietHoursEnabled: v })} />
              </div>

              {prefs.quietHoursEnabled && (
                <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Start Time</label>
                    <input
                      type="time"
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={prefs.quietHoursStart}
                      onChange={e => update({ quietHoursStart: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">End Time</label>
                    <input
                      type="time"
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={prefs.quietHoursEnd}
                      onChange={e => update({ quietHoursEnd: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* ─── §4 Reset ─── */}
          <section className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black text-slate-800 uppercase">Reset to Defaults</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase">Restore all notification settings to factory defaults</p>
            </div>
            <button
              onClick={() => {
                savePreferences(DEFAULT_NOTIFICATION_PREFS);
                setPrefs(DEFAULT_NOTIFICATION_PREFS);
                setSaved(true);
                setTimeout(() => setSaved(false), 2000);
              }}
              className="px-5 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-colors border border-slate-200"
            >
              <i className="fa-solid fa-rotate-left mr-1.5" /> Reset
            </button>
          </section>

        </div>
      </div>

      {/* ─── Feature Preferences (opt-out panel) ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-teal-700 to-teal-600 text-white flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center text-2xl shadow-lg">
            <i className="fa-solid fa-sliders" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-black uppercase tracking-tighter">Feature Preferences</h3>
            <p className="text-[10px] text-teal-100 font-bold uppercase tracking-widest mt-0.5">
              Opt out of non-essential services. Required services (Schedule, Bulletin Board, Trades, RTO, Alerts) remain on.
            </p>
          </div>
        </div>

        <div className="p-8 space-y-3">
          {(Object.keys(FEATURE_PREF_META) as (keyof FeaturePreferences)[]).map(key => {
            const meta = FEATURE_PREF_META[key];
            return (
              <div key={key} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-teal-500 text-white rounded-lg flex items-center justify-center text-sm">
                    <i className={`fa-solid ${meta.icon}`} />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800 uppercase">{meta.label}</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">{meta.description}</p>
                  </div>
                </div>
                <Toggle
                  enabled={featurePrefs[key]}
                  onChange={v => setFeaturePref(key, v)}
                />
              </div>
            );
          })}

          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3">
            <i className="fa-solid fa-shield-halved text-amber-600 text-lg mt-0.5" />
            <div>
              <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">Why some toggles are missing</p>
              <p className="text-[10px] text-amber-700 font-bold leading-relaxed mt-1">
                Schedule, Bulletin Board, Exchanges, Request Time Off, and Alerts are operationally required and cannot be disabled. Bulletin Board is how leadership reaches your whole department with mandatory communications.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Info card ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6">
          <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100 flex gap-5">
            <div className="w-12 h-12 bg-indigo-500 text-white rounded-xl flex items-center justify-center text-xl shrink-0 shadow-lg shadow-indigo-200">
              <i className="fa-solid fa-circle-info" />
            </div>
            <div>
              <h5 className="text-xs font-black text-indigo-800 uppercase tracking-widest mb-1">How Reminders Work</h5>
              <p className="text-[10px] text-indigo-700 font-bold leading-relaxed opacity-80">
                Shift reminders are generated as in-app notifications based on your selected timing. 
                They appear in your Alerts inbox and are checked automatically while the app is open. 
                Quiet hours will suppress shift reminders but not critical manager actions or trade updates that require your response.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
