/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — Post-Signup Onboarding Wizard
 *
 * 5-step wizard that guides new managers through initial setup:
 *   1. Team Setup   — department name, timezone, team size
 *   2. Import       — CSV import guidance with link to full import wizard
 *   3. Invite Team  — enter email addresses for team invitations
 *   4. Preferences  — configure trade rules and approval settings
 *   5. Complete     — celebration + launch into the app
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../contexts/AppContext';

const STEP_LABELS = ['Team Setup', 'Import', 'Invite Team', 'Preferences', 'All Set!'];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { swapConfig, setSwapConfig } = useAppContext();
  const [step, setStep] = useState(0);
  const last = STEP_LABELS.length - 1;

  // Step 1 state
  const [department, setDepartment] = useState('');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [teamSize, setTeamSize] = useState('');

  // Step 3 state
  const [emails, setEmails] = useState(['']);

  // Step 4 state — initialized from live config
  const [tradeApproval, setTradeApproval] = useState<'lead' | 'auto'>(
    swapConfig.tradeApprovalMode === 'auto' || swapConfig.tradeApprovalMode === 'hybrid' ? 'auto' : 'lead'
  );
  const [rtoApproval, setRtoApproval] = useState<'manager' | 'lead'>(
    swapConfig.rtoApprovalMode === 'lead_or_manager' ? 'lead' : 'manager'
  );
  const [allowSameDay, setAllowSameDay] = useState(swapConfig.allowSameDayTrades);

  // Persist preferences when leaving step 4 (Preferences)
  const persistPreferences = () => {
    setSwapConfig(prev => ({
      ...prev,
      tradeApprovalMode: tradeApproval === 'auto' ? 'hybrid' : 'manual',
      rtoApprovalMode: rtoApproval === 'lead' ? 'lead_or_manager' : 'manager_only',
      allowSameDayTrades: allowSameDay,
    }));
  };

  const next = () => {
    // Persist preferences when moving past step 4
    if (step === 3) persistPreferences();
    setStep(s => Math.min(s + 1, last));
  };
  const prev = () => setStep(s => Math.max(s - 1, 0));
  const skip = () => next();
  const goToApp = () => navigate('/schedule');

  const addEmailRow = () => setEmails(prev => [...prev, '']);
  const updateEmail = (i: number, val: string) => setEmails(prev => prev.map((e, j) => j === i ? val : e));
  const removeEmail = (i: number) => setEmails(prev => prev.filter((_, j) => j !== i));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <i className="fa-solid fa-calendar-check text-white text-sm" />
            </div>
            <span className="text-lg font-extrabold text-slate-900 tracking-tight">
              Shift<span className="text-indigo-500">MX</span>
            </span>
          </div>
          {step < last && (
            <button onClick={() => navigate('/schedule')} className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
              Skip setup <i className="fa-solid fa-arrow-right ml-1" />
            </button>
          )}
        </div>
      </header>

      {/* Step indicator */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-2">
            {STEP_LABELS.map((label, i) => (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  i < step ? 'bg-indigo-600 text-white' :
                  i === step ? 'bg-indigo-600 text-white ring-4 ring-indigo-100' :
                  'bg-slate-200 text-slate-400'
                }`}>
                  {i < step ? <i className="fa-solid fa-check text-[10px]" /> : i + 1}
                </div>
                {i < last && (
                  <div className={`flex-1 h-0.5 rounded ${i < step ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2">
            {STEP_LABELS.map((label, i) => (
              <span key={label} className={`text-[10px] font-medium flex-1 ${
                i === step ? 'text-indigo-600' : 'text-slate-400'
              } ${i === 0 ? 'text-left' : i === last ? 'text-right' : 'text-center'}`}>
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 flex items-start justify-center py-12 px-4">
        <div className="w-full max-w-lg">
          {/* ─── Step 1: Team Setup ─── */}
          {step === 0 && (
            <div className="animate-in fade-in duration-300">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i className="fa-solid fa-building text-indigo-600 text-2xl" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">Set up your team</h2>
                <p className="text-sm text-slate-500 mt-1">Tell us about your department so we can configure ShiftMX for you.</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div>
                  <label htmlFor="dept" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Department / Team Name</label>
                  <input
                    id="dept"
                    type="text"
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="e.g., Operations, Engineering, Nursing"
                  />
                </div>
                <div>
                  <label htmlFor="tz" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Timezone</label>
                  <select
                    id="tz"
                    value={timezone}
                    onChange={e => setTimezone(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    {['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu', 'Europe/London', 'Europe/Berlin', 'Asia/Tokyo', 'Asia/Singapore', 'Australia/Sydney'].map(tz => (
                      <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="size" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Approximate Team Size</label>
                  <select
                    id="size"
                    value={teamSize}
                    onChange={e => setTeamSize(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Select...</option>
                    <option value="1-10">1–10 people</option>
                    <option value="11-25">11–25 people</option>
                    <option value="26-50">26–50 people</option>
                    <option value="51-100">51–100 people</option>
                    <option value="100+">100+ people</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ─── Step 2: Import ─── */}
          {step === 1 && (
            <div className="animate-in fade-in duration-300">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i className="fa-solid fa-file-import text-emerald-600 text-2xl" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">Import your schedule</h2>
                <p className="text-sm text-slate-500 mt-1">Bring your existing schedule into ShiftMX via CSV. You can also do this later.</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      <i className="fa-solid fa-cloud-arrow-up text-indigo-600 mr-2" />
                      Import from CSV
                    </h3>
                    <p className="text-xs text-slate-500 mb-4">
                      Export your schedule from Kronos, UKG, QGenda, AMiON, or any spreadsheet as a CSV file. Our auto-mapping engine handles the rest.
                    </p>
                    <Link
                      to="/import"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 transition-colors"
                    >
                      <i className="fa-solid fa-upload" /> Open Import Wizard
                    </Link>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      <i className="fa-solid fa-keyboard text-violet-600 mr-2" />
                      Start from scratch
                    </h3>
                    <p className="text-xs text-slate-500">
                      No existing schedule? No problem. You can create shifts manually from the Schedule view after setup.
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Supported Systems</h4>
                    <div className="flex flex-wrap gap-2">
                      {['Kronos / UKG', 'QGenda', 'AMiON', 'API Healthcare', 'Excel / CSV', 'Google Sheets'].map(sys => (
                        <span key={sys} className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">{sys}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── Step 3: Invite Team ─── */}
          {step === 2 && (
            <div className="animate-in fade-in duration-300">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-violet-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i className="fa-solid fa-user-plus text-violet-600 text-2xl" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">Invite your team</h2>
                <p className="text-sm text-slate-500 mt-1">Add your team members by email. They&apos;ll receive an invite to join ShiftMX.</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="space-y-3 mb-4">
                  {emails.map((email, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="email"
                        value={email}
                        onChange={e => updateEmail(i, e.target.value)}
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder={`teammate${i + 1}@company.com`}
                      />
                      {emails.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeEmail(i)}
                          className="w-10 h-10 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-colors"
                        >
                          <i className="fa-solid fa-xmark" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addEmailRow}
                  className="text-sm text-indigo-600 font-semibold hover:text-indigo-500 transition-colors"
                >
                  <i className="fa-solid fa-plus mr-1" /> Add another
                </button>

                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-xs text-amber-700">
                    <i className="fa-solid fa-info-circle mr-1" />
                    Invitations require an email service to be configured. For now, you can add team members manually from the Schedule view.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ─── Step 4: Preferences ─── */}
          {step === 3 && (
            <div className="animate-in fade-in duration-300">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i className="fa-solid fa-sliders text-amber-600 text-2xl" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">Configure your preferences</h2>
                <p className="text-sm text-slate-500 mt-1">Set your trade and approval rules. You can change these anytime in Settings.</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                {/* Trade approval */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Shift Trade Approval</h3>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                      <input type="radio" name="trade" checked={tradeApproval === 'lead'} onChange={() => setTradeApproval('lead')} className="text-indigo-600" />
                      <div>
                        <span className="text-sm font-semibold text-slate-900">Lead approval required</span>
                        <p className="text-xs text-slate-500">Shift trades require a lead or manager to approve before taking effect.</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                      <input type="radio" name="trade" checked={tradeApproval === 'auto'} onChange={() => setTradeApproval('auto')} className="text-indigo-600" />
                      <div>
                        <span className="text-sm font-semibold text-slate-900">Auto-approve if compliant</span>
                        <p className="text-xs text-slate-500">Trades are automatically approved when AI detects no conflicts or coverage issues.</p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* RTO approval */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Time-Off Approval</h3>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                      <input type="radio" name="rto" checked={rtoApproval === 'manager'} onChange={() => setRtoApproval('manager')} className="text-indigo-600" />
                      <div>
                        <span className="text-sm font-semibold text-slate-900">Manager only</span>
                        <p className="text-xs text-slate-500">Only managers can approve time-off requests.</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                      <input type="radio" name="rto" checked={rtoApproval === 'lead'} onChange={() => setRtoApproval('lead')} className="text-indigo-600" />
                      <div>
                        <span className="text-sm font-semibold text-slate-900">Lead or manager</span>
                        <p className="text-xs text-slate-500">Both leads and managers can approve time-off requests.</p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Same-day trades */}
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                  <div>
                    <span className="text-sm font-semibold text-slate-900">Allow same-day trades</span>
                    <p className="text-xs text-slate-500">Let team members trade shifts on the day they occur.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAllowSameDay(!allowSameDay)}
                    className={`relative w-10 h-5 rounded-full transition-colors ${allowSameDay ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${allowSameDay ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </label>
              </div>
            </div>
          )}

          {/* ─── Step 5: Complete ─── */}
          {step === 4 && (
            <div className="animate-in fade-in duration-300 text-center">
              <div className="mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200">
                  <i className="fa-solid fa-check text-white text-3xl" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 mb-2">You&apos;re all set!</h2>
                <p className="text-slate-500">Your ShiftMX workspace is ready. Here&apos;s what you can do next:</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-left space-y-4">
                {[
                  { icon: 'fa-calendar-days', color: 'text-indigo-600 bg-indigo-50', title: 'View your schedule', desc: 'See your team\'s shifts at a glance', link: '/schedule' },
                  { icon: 'fa-chart-line', color: 'text-emerald-600 bg-emerald-50', title: 'Open the dashboard', desc: 'Monitor coverage, analytics, and alerts', link: '/dashboard' },
                  { icon: 'fa-file-import', color: 'text-violet-600 bg-violet-50', title: 'Import a schedule', desc: 'Upload a CSV from your scheduling system', link: '/import' },
                  { icon: 'fa-gear', color: 'text-amber-600 bg-amber-50', title: 'Configure settings', desc: 'Fine-tune trade rules and team preferences', link: '/settings' },
                ].map(item => (
                  <Link
                    key={item.link}
                    to={item.link}
                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors group"
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color}`}>
                      <i className={`fa-solid ${item.icon}`} />
                    </div>
                    <div className="flex-1">
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">{item.title}</span>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                    <i className="fa-solid fa-chevron-right text-slate-300 group-hover:text-indigo-400 transition-colors" />
                  </Link>
                ))}
              </div>

              <button
                onClick={goToApp}
                className="mt-8 px-8 py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-200 text-base"
              >
                Go to My Schedule <i className="fa-solid fa-arrow-right ml-2" />
              </button>
            </div>
          )}

          {/* Navigation buttons */}
          {step < last && (
            <div className="flex items-center justify-between mt-8">
              <button
                onClick={prev}
                disabled={step === 0}
                className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <i className="fa-solid fa-arrow-left mr-1" /> Back
              </button>
              <div className="flex gap-3">
                <button
                  onClick={skip}
                  className="px-5 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
                >
                  Skip
                </button>
                <button
                  onClick={next}
                  className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-200"
                >
                  Continue <i className="fa-solid fa-arrow-right ml-1" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
