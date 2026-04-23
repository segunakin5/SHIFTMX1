import { useRef, useEffect, useState, useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import ContextMenu from '../../components/ContextMenu';
import TradeModal from '../../components/TradeModal';
import NoteModal from '../../components/NoteModal';
import PickConfirmModal from '../../components/PickConfirmModal';
import ShiftAssignModal from '../../components/ShiftAssignModal';
import GiveAwayModal from '../../components/GiveAwayModal';
import LoadingSpinner from './LoadingSpinner';

export default function AppLayout() {
  const ctx = useAppContext();
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  /* ─── layout-only state ─── */
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
        setIsExportDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /* ─── derived from route ─── */
  const activeTab = location.pathname.split('/').filter(Boolean).pop() || 'schedule';
  const isScheduleOrDashboard = activeTab === 'schedule' || activeTab === 'dashboard';

  /* ─── navigation items (filtered by user feature preferences) ─── */
  const navItems = useMemo(() => {
    const prefs = ctx.featurePrefs;
    const items: Array<{ id: string; icon: string; label: string; color: string }> = [
      { id: 'dashboard', icon: 'fa-chart-line', label: 'Dashboard', color: 'bg-indigo-600' },
      { id: 'schedule', icon: 'fa-table-cells', label: 'Schedule', color: 'bg-indigo-600' },
      { id: 'rto', icon: 'fa-calendar-day', label: 'Request Time Off', color: 'bg-rose-600' },
    ];
    if (prefs.pickXAnnouncements) {
      items.push({ id: 'pickx', icon: 'fa-plus-circle', label: 'PickX Command', color: 'bg-emerald-600' });
    }
    items.push(
      { id: 'trades', icon: 'fa-right-left', label: 'Exchanges', color: 'bg-amber-600' },
      { id: 'equipment', icon: 'fa-x-ray', label: 'Equipment', color: 'bg-cyan-700' },
      { id: 'bulletin', icon: 'fa-bullhorn', label: 'Bulletin Board', color: 'bg-amber-600' }, // required
      { id: 'resources', icon: 'fa-book-open', label: 'Resources', color: 'bg-sky-700' },
    );
    if (prefs.socialLoungeEnabled) {
      items.push({ id: 'lounge', icon: 'fa-mug-hot', label: 'Social Lounge', color: 'bg-teal-600' });
    }
    if (prefs.meetingInvitesEnabled) {
      items.push({ id: 'meetings', icon: 'fa-users', label: 'Meetings', color: 'bg-purple-600' });
    }
    items.push(
      { id: 'timelog', icon: 'fa-clipboard-list', label: 'Time Log', color: 'bg-orange-600' },
      { id: 'notifications', icon: 'fa-bolt', label: 'Alerts', color: 'bg-indigo-600' },
      { id: 'my-settings', icon: 'fa-bell', label: 'My Settings', color: 'bg-violet-600' },
    );
    if (ctx.isSupervisor) {
      items.push(
        { id: 'school', icon: 'fa-user-graduate', label: 'Clinical Education', color: 'bg-teal-600' },
        { id: 'import', icon: 'fa-file-import', label: 'Import', color: 'bg-cyan-700' },
        { id: 'settings', icon: 'fa-gears', label: 'Governance', color: 'bg-slate-700' },
      );
    }
    return items;
  }, [ctx.isSupervisor, ctx.featurePrefs]);

  /* ─── context-menu support ─── */
  const activeShift = useMemo(
    () => ctx.contextMenu.shiftId ? ctx.shifts.find(s => s.id === ctx.contextMenu.shiftId) ?? null : null,
    [ctx.contextMenu.shiftId, ctx.shifts],
  );

  /* ─── loading guard (below all hooks) ─── */
  if (ctx.isDataLoading) {
    return <LoadingSpinner fullscreen message="Loading shift data…" />;
  }

  const getShiftIcon = (type: string) => {
    switch (type) {
      case 'Morning': return 'fa-sun';
      case 'Day': return 'fa-cloud-sun';
      case 'Evening': return 'fa-cloud-moon';
      case 'Night': return 'fa-moon';
      default: return 'fa-calendar-day';
    }
  };

  const getContextMenuOptions = () => {
    if (!ctx.contextMenu.shiftId) return [];
    const shift = ctx.shifts.find(s => s.id === ctx.contextMenu.shiftId);
    if (!shift) return [];
    const isMe = shift.employeeId === ctx.currentUser.id;
    const baseOptions = [
      { label: 'Export to Calendar', icon: 'fa-calendar-plus', onClick: () => ctx.handleExportSingleShift(shift.id) },
      { label: 'View Personnel Details', icon: 'fa-id-card', onClick: () => { /* TODO */ } },
    ];
    if (isMe) {
      const giveAwayEligible = ctx.swapConfig.allowGiveAways
        && shift.status !== 'OFF' && shift.status !== 'VAC' && shift.status !== 'SL'
        && shift.coverageKind !== 'GIVEAWAY';
      const selfOptions = [
        { label: shift.availabilityStatus === 'OPEN' ? 'Remove Availability' : 'Mark Open for Trade', icon: 'fa-right-left', onClick: () => ctx.handleSetAvailability(shift.id, shift.availabilityStatus === 'OPEN' ? 'NONE' : 'OPEN') },
        { label: shift.availabilityStatus === 'BUSY' ? 'Make Tradable' : 'Mark as Unavailable', icon: 'fa-lock', onClick: () => ctx.handleSetAvailability(shift.id, shift.availabilityStatus === 'BUSY' ? 'NONE' : 'BUSY') },
      ];
      if (giveAwayEligible) {
        selfOptions.push({ label: 'Give Away Shift', icon: 'fa-gift', onClick: () => ctx.handleInitiateGiveAway(shift.id) });
      }
      selfOptions.push(
        { label: 'Assign Status / Note', icon: 'fa-edit', onClick: () => ctx.setEditingNotesShiftId(ctx.contextMenu.shiftId) },
        ...baseOptions,
      );
      return selfOptions;
    }
    const opts = [
      { label: 'Initiate Exchange', icon: 'fa-right-left', onClick: () => ctx.initiateTrade(ctx.contextMenu.shiftId!) },
      ...baseOptions,
    ];
    if (ctx.isSupervisor) {
      const supervisorGiveAwayEligible = ctx.swapConfig.allowGiveAways
        && shift.status !== 'OFF' && shift.status !== 'VAC' && shift.status !== 'SL'
        && shift.coverageKind !== 'GIVEAWAY'
        && shift.employeeId !== 'unassigned';
      if (supervisorGiveAwayEligible) {
        opts.push({ label: 'Give Away Shift', icon: 'fa-gift', onClick: () => ctx.handleInitiateGiveAway(shift.id) });
      }
      opts.push({ label: 'Reassign Slot', icon: 'fa-user-pen', onClick: () => ctx.setAssigningShiftId(ctx.contextMenu.shiftId) });
    }
    return opts;
  };

  const unreadCount = ctx.notifications.filter(n => !n.read && n.recipientId === ctx.currentUser.id).length;

  /* ─── export wrappers (close dropdown after export) ─── */
  const onExportPersonal = () => { ctx.handleExportPersonal(); setIsExportDropdownOpen(false); };
  const onExportCSV = () => { ctx.handleExportFullCSV(); setIsExportDropdownOpen(false); };

  /* ─── render ─── */
  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* ── Sidebar ── */}
      <aside className={`bg-slate-900 flex flex-col transition-all duration-300 ease-in-out border-r border-slate-800 shrink-0 ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}>
        <button onClick={() => navigate('/dashboard')} className="p-6 flex items-center gap-4 border-b border-slate-800 w-full hover:bg-slate-800/50 transition-colors cursor-pointer">
          <img src="/shiftmx.jpeg" alt="ShiftMX" className="h-12 w-12 rounded-xl object-cover shrink-0 ring-2 ring-indigo-500/40 shadow-lg shadow-indigo-500/20 transition-all duration-300 hover:shadow-[0_0_20px_rgba(99,102,241,0.5)] hover:ring-indigo-400/70 hover:scale-105" />
          {!isSidebarCollapsed && (
            <div className="animate-in fade-in duration-500 text-left">
              <h1 className="text-lg font-black text-white tracking-tighter uppercase leading-none">ShiftMX <span className="text-indigo-400">Pro</span></h1>
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Management Suite</p>
            </div>
          )}
        </button>

        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map(nav => (
            <button
              key={nav.id}
              onClick={() => navigate(`/${nav.id}`)}
              className={`w-full group flex items-center gap-4 px-4 py-3 rounded-xl transition-all relative ${
                activeTab === nav.id
                  ? `${nav.color} text-white shadow-lg shadow-black/30`
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
              }`}
            >
              <i className={`fa-solid ${nav.icon} text-lg w-6 shrink-0`}></i>
              {!isSidebarCollapsed && (
                <div className="flex flex-col items-start leading-none animate-in fade-in duration-300">
                  <span className="text-[10px] font-black uppercase tracking-widest">{nav.label}</span>
                  {nav.id === 'notifications' && (
                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase">{unreadCount} Active Alerts</span>
                  )}
                </div>
              )}
              {nav.id === 'notifications' && unreadCount > 0 && (
                <span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border-2 border-slate-900"></span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-4">
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="w-full flex items-center gap-4 px-4 py-2 text-slate-600 hover:text-slate-300 transition-colors"
          >
            <i className={`fa-solid ${isSidebarCollapsed ? 'fa-angles-right' : 'fa-angles-left'} w-6`}></i>
            {!isSidebarCollapsed && <span className="text-[10px] font-black uppercase tracking-widest">Collapse View</span>}
          </button>
          <div className={`bg-slate-800/50 rounded-xl p-3 flex items-center gap-3 ${isSidebarCollapsed ? 'justify-center' : ''}`}>
            <img src={ctx.currentUser.avatar} className="w-10 h-10 rounded-lg border-2 border-indigo-500 shadow-sm" alt="" />
            {!isSidebarCollapsed && (
              <div className="animate-in fade-in duration-300 truncate">
                <p className="text-[10px] font-black text-white uppercase truncate">{ctx.currentUser.name}</p>
                <p className="text-[8px] font-bold text-indigo-400 uppercase">{ctx.currentUser.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={async () => {
              await signOut();
              navigate('/login');
            }}
            className={`w-full flex items-center gap-4 px-4 py-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors ${isSidebarCollapsed ? 'justify-center' : ''}`}
          >
            <i className="fa-solid fa-right-from-bracket w-6 text-center" />
            {!isSidebarCollapsed && <span className="text-[10px] font-black uppercase tracking-widest">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* ── Header ── */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-8">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Department Live
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tighter uppercase">{activeTab} Monitor</h2>
            </div>
            {isScheduleOrDashboard && (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg shadow-sm overflow-hidden p-0.5">
                  <button onClick={() => ctx.navigateDate('prev')} className="px-3 py-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all">
                    <i className="fa-solid fa-chevron-left text-[10px]"></i>
                  </button>
                  <div className="px-6 text-[10px] font-black text-slate-700 uppercase tracking-widest min-w-[240px] text-center">{ctx.getRangeLabel()}</div>
                  <button onClick={() => ctx.navigateDate('next')} className="px-3 py-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all">
                    <i className="fa-solid fa-chevron-right text-[10px]"></i>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            {isScheduleOrDashboard && (
              <>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                  <button onClick={() => ctx.setViewMode('week')} className={`px-4 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${ctx.viewMode === 'week' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-400'}`}>Week</button>
                  <button onClick={() => ctx.setViewMode('month')} className={`px-4 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${ctx.viewMode === 'month' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-400'}`}>Month</button>
                </div>
                <div className="w-px h-8 bg-slate-200 mx-2"></div>
                <div className="relative">
                  <i className="fa-solid fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                  <input
                    type="text"
                    placeholder="SEARCH PERSONNEL..."
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest focus:ring-1 focus:ring-indigo-500 w-48 transition-all shadow-inner"
                    value={ctx.searchTerm}
                    onChange={(e) => ctx.setSearchTerm(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="relative" ref={exportDropdownRef}>
              <button
                onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
                className="px-5 py-2 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 shadow-lg shadow-slate-900/20 transition-all flex items-center gap-2"
              >
                <i className="fa-solid fa-cloud-arrow-down"></i> Export
              </button>
              {isExportDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-2xl py-2 z-[70] animate-in fade-in slide-in-from-top-2 duration-200">
                  <p className="px-4 py-2 text-[8px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">Data Extraction</p>
                  <button onClick={onExportPersonal} className="w-full text-left px-4 py-3 text-[10px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-3"><i className="fa-solid fa-calendar-check text-indigo-500"></i> Personal Schedule (.ics)</button>
                  <button onClick={onExportCSV} className="w-full text-left px-4 py-3 text-[10px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-3"><i className="fa-solid fa-table text-emerald-500"></i> Full Manifest (.csv)</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="flex-1 p-8 overflow-y-auto custom-scrollbar">
          <Outlet />
        </main>
      </div>

      {/* ── Modals ── */}
      <NoteModal
        shift={ctx.shifts.find(s => s.id === ctx.editingNotesShiftId) || null}
        onSave={ctx.handleSaveNotes}
        onCancel={() => ctx.setEditingNotesShiftId(null)}
      />
      <PickConfirmModal
        shift={ctx.freeShifts.find(s => s.id === ctx.confirmingPickShiftId) || null}
        onConfirm={ctx.finalizePickShift}
        onCancel={() => ctx.setConfirmingPickShiftId(null)}
      />
      <GiveAwayModal
        shift={ctx.shifts.find(s => s.id === ctx.givingAwayShiftId) || null}
        requireReason={ctx.swapConfig.requireReasonForGiveAway}
        onConfirm={ctx.confirmGiveAway}
        onCancel={() => ctx.setGivingAwayShiftId(null)}
      />
      <ShiftAssignModal
        shift={ctx.shifts.find(s => s.id === ctx.assigningShiftId) || null}
        employees={ctx.employees}
        onAssign={ctx.handleAssignPersonnel}
        onCancel={() => ctx.setAssigningShiftId(null)}
      />
      <TradeModal
        initiatorShift={ctx.shifts.find(s => s.id === ctx.proposingTrade.initiatorShiftId) || null}
        targetShift={ctx.shifts.find(s => s.id === ctx.proposingTrade.targetShiftId) || null}
        targetEmployee={ctx.proposingTrade.targetShiftId ? ctx.employees.find(e => e.id === ctx.shifts.find(s => s.id === ctx.proposingTrade.targetShiftId)?.employeeId) || null : null}
        onConfirm={ctx.confirmTrade}
        onCancel={() => { ctx.setProposingTrade({ targetShiftId: null, initiatorShiftId: null }); ctx.setTradeAnalysis(undefined); }}
        isAnalyzing={ctx.isAnalyzing}
        analysis={ctx.tradeAnalysis}
      />
      <ContextMenu
        x={ctx.contextMenu.x}
        y={ctx.contextMenu.y}
        visible={ctx.contextMenu.visible}
        onClose={() => ctx.setContextMenu(prev => ({ ...prev, visible: false }))}
        options={getContextMenuOptions()}
        header={activeShift ? { title: `${activeShift.type} Shift`, subtitle: `${activeShift.date} • ${activeShift.displayTime || activeShift.status || ''}`, icon: getShiftIcon(activeShift.type) } : undefined}
      />
    </div>
  );
}
